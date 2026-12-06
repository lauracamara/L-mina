"""Offline checks for the disposable API's bridge and schema preparation."""

import json
import os
from pathlib import Path
from subprocess import CompletedProcess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import MagicMock, call, patch

import api_security
import ci_support


PROJECT = "lumina-api-100-1"
NETWORK = f"{PROJECT}-bridge"


class NetworkTests(unittest.TestCase):
    def setUp(self):
        self.bridge = {"Name": NETWORK, "Id": "bridge-id", "Driver": "bridge", "Internal": False,
                       "Options": {"com.docker.network.bridge.host_binding_ipv4": "127.0.0.1"},
                       "IPAM": {"Config": [{"Subnet": "172.30.0.0/24"}]}, "Containers": {}}
        self.containers = {}
        for index, service in enumerate(("db", "auth", "rest", "kong"), start=2):
            name = f"supabase_{service}_{PROJECT}"
            self.bridge["Containers"][service] = {"Name": name}
            self.containers[name] = {"Name": f"/{name}", "Id": service,
                                     "State": {"Running": True, "Health": {"Status": "healthy"}},
                                     "HostConfig": {"NetworkMode": NETWORK},
                                     "NetworkSettings": {"Networks": {NETWORK: {"NetworkID": "bridge-id",
                                                                                 "IPAddress": f"172.30.0.{index}"}},
                                                         "Ports": {}}}
        for service, port, host_port in (("db", "5432/tcp", "54322"), ("kong", "8000/tcp", "54321")):
            self.service(service)["Ports"][port] = [{"HostIp": "127.0.0.1", "HostPort": host_port}]
        inspector = patch.object(ci_support, "docker_json", side_effect=self.inspect)
        inspector.start()
        self.addCleanup(inspector.stop)

    def service(self, service):
        return self.containers[f"supabase_{service}_{PROJECT}"]["NetworkSettings"]

    def inspect(self, category, name):
        if category == "network" and name == NETWORK:
            return self.bridge
        return self.containers[name]

    def test_accepts_only_expected_loopback_ports(self):
        self.service("auth")["Ports"]["9999/tcp"] = None  # Exposed internally, unpublished.
        self.assertEqual(ci_support.checked_api_database(PROJECT), "db")

    def test_rejects_public_ipv6_or_wrong_port(self):
        binding = self.service("kong")["Ports"]["8000/tcp"][0]
        for address, port in (("0.0.0.0", "54321"), ("::", "54321"), ("127.0.0.1", "54322")):
            with self.subTest(address=address, port=port):
                binding.update(HostIp=address, HostPort=port)
                with self.assertRaisesRegex(RuntimeError, "published ports"):
                    ci_support.checked_api_database(PROJECT)

    def test_rejects_wrong_bridge_and_additional_network(self):
        self.bridge["Internal"] = True
        with self.assertRaisesRegex(RuntimeError, "bridge settings"):
            ci_support.checked_api_database(PROJECT)
        self.bridge["Internal"] = False
        self.service("rest")["Networks"]["another-net"] = {}
        with self.assertRaisesRegex(RuntimeError, "container networks"):
            ci_support.checked_api_database(PROJECT)

    def test_rejects_unknown_peer_and_unhealthy_database(self):
        self.bridge["Containers"]["foreign"] = {}
        with self.assertRaisesRegex(RuntimeError, "Unexpected services"):
            ci_support.checked_api_database(PROJECT)
        del self.bridge["Containers"]["foreign"]
        self.containers[f"supabase_db_{PROJECT}"]["State"]["Health"]["Status"] = "unhealthy"
        with self.assertRaisesRegex(RuntimeError, "not healthy"):
            ci_support.checked_api_database(PROJECT)


class SchemaTests(unittest.TestCase):
    def test_configuration_uses_cli_local_db_defaults_and_ephemeral_auth(self):
        with TemporaryDirectory() as temporary, patch.object(api_security, "runner_project", return_value=PROJECT):
            config_path = Path(temporary) / "config.jsonc"
            with patch.object(api_security, "config_file", return_value=config_path):
                api_security.prepare()
            config = json.loads(config_path.read_text(encoding="utf-8"))
        self.assertEqual(config["db"], {"port": 54322, "major_version": 17, "seed": {"enabled": False}})
        self.assertTrue(config["auth"]["enabled"])
        self.assertNotEqual(config["auth"]["anon_key"], config["auth"]["service_role_key"])
        self.assertFalse(config["realtime"]["enabled"])
        self.assertFalse(config["storage"]["enabled"])

    def test_schema_probe_retries_only_expected_cache_errors(self):
        api = MagicMock()
        api.rest.side_effect = [api_security.ApiResponseError("a", "GET", "/rest/v1/profiles", 404, "PGRST205"), []]
        with patch.object(api_security, "sleep") as pause, patch.object(api_security, "setup_event") as event:
            api_security.wait_for_schema(api)
        pause.assert_called_once_with(0.5)
        event.assert_called_once_with("schema_reload", "ready")
        api.rest.side_effect = api_security.ApiResponseError("a", "GET", "/rest/v1/profiles", 403, "42501")
        with patch.object(api_security, "sleep") as pause, self.assertRaises(api_security.ApiResponseError):
            api_security.wait_for_schema(api)
        pause.assert_not_called()

    def test_schema_probe_stops_at_deadline(self):
        api = MagicMock()
        api.rest.side_effect = api_security.ApiResponseError("a", "GET", "/rest/v1/profiles", 503, "PGRST002")
        with (patch.object(api_security, "monotonic", side_effect=[10, 35]),
              patch.object(api_security, "sleep") as pause,
              self.assertRaisesRegex(RuntimeError, "did not load")):
            api_security.wait_for_schema(api)
        pause.assert_not_called()

    def simulate_migrations(self, fail_on=None):
        applied = []

        def execute(command, *, stdin, stdout, stderr, timeout):
            self.assertEqual(command[-2:], ["--single-transaction", "--file=-"])
            self.assertEqual(stdout, api_security.subprocess.DEVNULL)
            self.assertEqual(stderr, api_security.subprocess.DEVNULL)
            self.assertEqual(timeout, 30)
            applied.append(stdin.read().decode("ascii"))
            return CompletedProcess(command, 3 if len(applied) == fail_on else 0)

        with TemporaryDirectory() as temporary:
            directory = Path(temporary) / "supabase" / "migrations"
            directory.mkdir(parents=True)
            for name in reversed(api_security.MIGRATIONS):
                (directory / name).write_text(name, encoding="ascii")
            with (patch.dict(os.environ, {"GITHUB_WORKSPACE": temporary}),
                  patch.object(api_security, "runner_project", return_value=PROJECT),
                  patch.object(api_security, "checked_api_database", return_value="db"),
                  patch.object(api_security, "psql", side_effect=["170012", "t", ""]) as psql,
                  patch.object(api_security, "setup_event") as event,
                  patch.object(api_security.subprocess, "run", side_effect=execute)):
                if fail_on:
                    with self.assertRaisesRegex(RuntimeError, "Application migration failed"):
                        api_security.migrate()
                else:
                    api_security.migrate()
        return applied, psql.call_args_list, event.call_args_list

    def test_applies_in_order_then_notifies_postgrest(self):
        applied, queries, events = self.simulate_migrations()
        self.assertEqual(applied, list(api_security.MIGRATIONS))
        self.assertEqual(queries[-1], call("db", "NOTIFY pgrst, 'reload schema'"))
        self.assertEqual(events[-1], call("schema_reload", "requested"))

    def test_migration_failure_stops_before_reload(self):
        applied, queries, events = self.simulate_migrations(fail_on=2)
        self.assertEqual(applied, list(api_security.MIGRATIONS[:2]))
        self.assertEqual(len(queries), 2)
        self.assertEqual(events[-1], call("migration_apply", "failed", migration=applied[-1], exit_code=3))


if __name__ == "__main__":
    unittest.main()
