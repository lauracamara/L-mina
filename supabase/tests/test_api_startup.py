"""Offline checks that startup diagnostics never publish raw CLI or Docker output."""

from io import BytesIO
import json
import os
from pathlib import Path
from subprocess import CompletedProcess
import unittest
from unittest.mock import MagicMock, mock_open, patch

import api_startup


PROJECT = "lumina-api-100-1"
NETWORK = "a" * 64
CANARY = "sensitive-placeholder-not-for-logs"


class DiagnosticsTests(unittest.TestCase):
    def test_known_health_and_migration_messages_only_emit_allowlisted_labels(self):
        report = api_startup.classify(
            "\x1b[32mStarting database...\x1b[0m\n"
            "Applying migration sample.sql...\n"
            f"error applying migration SQLSTATE 42501: password={CANARY}\n"
            "Starting containers...\nWaiting for health checks...\n"
            f"supabase_auth_{PROJECT} container is not ready: unhealthy {CANARY}\n"
            f"Authorization: Bearer {CANARY}\n",
            PROJECT,
        )
        self.assertEqual(report["phase"], "health_check")
        self.assertEqual(report["phases_seen"], [
            "cli_start", "database_start", "migration_apply", "service_start", "health_check",
        ])
        self.assertEqual(report["services_in_errors"], ["auth"])
        self.assertEqual(report["categories"], ["database_sql", "health_check"])
        self.assertEqual(report["sqlstates"], ["42501"])
        self.assertNotIn(CANARY, json.dumps(report))
        self.assertNotIn("sample.sql", json.dumps(report))

    def test_unknown_text_and_sqlstate_are_omitted(self):
        report = api_startup.classify(f"{CANARY}\nSQLSTATE XXXXX: {CANARY}", PROJECT)
        self.assertEqual(report["phase"], "cli_start")
        self.assertEqual(report["sqlstates"], [])
        self.assertNotIn(CANARY, json.dumps(report))

    def test_docker_snapshot_accepts_only_expected_containers_and_fields(self):
        stdout = (
            f"/supabase_db_{PROJECT}\trunning\t0\tfalse\thealthy\n"
            f"/supabase_auth_{PROJECT}\texited\t137\ttrue\tunhealthy\n"
            f"/supabase_rest_{PROJECT}\trunning\t0\tfalse\t{CANARY}\n"
            f"/supabase_kong_{PROJECT}\trunning\t{CANARY}\tfalse\thealthy\n"
            f"/unrelated\trunning\t0\tfalse\thealthy\n{CANARY}"
        )
        with patch.object(api_startup.subprocess, "run", return_value=CompletedProcess([], 1, stdout, CANARY)) as run:
            states, status = api_startup.container_snapshot(PROJECT)
        self.assertEqual(status, 1)
        self.assertEqual(set(states), {"postgresql", "auth"})
        self.assertEqual(states["auth"], {"state": "exited", "exit_code": 137,
                                         "oom_killed": True, "health": "unhealthy"})
        self.assertNotIn(CANARY, json.dumps(states))
        args = run.call_args.args[0]
        self.assertIn("--format", args)
        self.assertNotIn(".State.Health.Log", args[args.index("--format") + 1])
        self.assertNotIn(".Config.Env", args[args.index("--format") + 1])

    def test_log_sampling_keeps_start_and_end(self):
        text = b"Starting database\n" + b"x" * (1024 * 1024) + b"\nhealth check failed"
        path = MagicMock()
        path.open.return_value = BytesIO(text)
        sample, truncated = api_startup.read_log(path)
        self.assertTrue(truncated)
        self.assertTrue(sample.startswith("Starting database"))
        self.assertTrue(sample.endswith("health check failed"))
        self.assertLess(len(sample), len(text))

    def simulate_start(self, exit_code, snapshots, text, times=None):
        cli = MagicMock()
        cli.__enter__.return_value = cli
        cli.poll.side_effect = [None, exit_code]
        cli.wait.return_value = exit_code
        cli.returncode = exit_code
        config = Path("ci-api-fake/supabase/config.jsonc")
        clock = patch.object(api_startup, "monotonic", side_effect=times) if times else \
            patch.object(api_startup, "monotonic", return_value=0)
        bridge = {"Id": NETWORK, "Name": f"{PROJECT}-bridge", "Containers": {}}
        with (patch.object(api_startup, "runner_project", return_value=PROJECT),
              patch.object(api_startup, "checked_api_bridge", return_value=bridge),
              patch.object(api_startup, "config_file", return_value=config),
              patch.object(Path, "open", mock_open()),
              patch.object(api_startup, "read_log", return_value=(text, False)),
              patch.object(api_startup, "container_snapshot", side_effect=snapshots),
              patch.object(api_startup, "emit") as emit,
              patch.object(api_startup.subprocess, "Popen", return_value=cli) as launch,
              patch.dict(os.environ, {"HOME": "fake-home", "SUPABASE_ACCESS_TOKEN": CANARY}), clock):
            result = api_startup.start(NETWORK)
        report = emit.call_args.args[0]
        self.assertNotIn(CANARY, json.dumps(report))
        self.assertNotIn("SUPABASE_ACCESS_TOKEN", launch.call_args.kwargs["env"])
        command = launch.call_args.args[0]
        self.assertEqual(command[command.index("--network-id") + 1], bridge["Name"])
        self.assertNotIn("--ignore-health-check", command)
        return result, report

    def test_postgres_failure_keeps_safe_categories(self):
        stopped = {"state": "running", "health": "unhealthy", "exit_code": 0, "oom_killed": False}
        result, report = self.simulate_start(
            1, [({"postgresql": stopped}, 1), ({}, 1)],
            f'Starting database\npassword authentication failed for user "postgres": {CANARY}\n'
            "database system is starting up\nAPI rate limit exceeded",
        )
        self.assertEqual(result, 1)
        self.assertEqual(report["categories"], ["credentials", "postgresql_authentication",
                                                "postgresql_readiness", "postgresql_unhealthy"])

    def test_cli_exit_survives_cleanup_and_last_snapshot_is_preserved(self):
        stopped = {"state": "exited", "health": "unhealthy", "exit_code": 2, "oom_killed": False}
        result, report = self.simulate_start(
            7, [({"auth": stopped}, 1), ({}, 1)],
            f"Starting containers\nsupabase_auth_{PROJECT} health check failed\n{CANARY}",
        )
        self.assertEqual(result, 7)
        self.assertEqual(report["cli_exit_code"], 7)
        self.assertEqual(report["step_exit_code"], 7)
        self.assertEqual(report["affected_services"], ["auth"])
        auth = report["containers"]["auth"]
        self.assertIsNone(auth["after_cli"])
        self.assertEqual(auth["first_unhealthy_or_stopped"], stopped)
        self.assertEqual(auth["last_seen_while_cli_running"], stopped)

    def test_success_and_timeout_report_distinct_results(self):
        result, report = self.simulate_start(0, [({}, 1), ({}, 1)], "")
        self.assertEqual(result, 0)
        self.assertEqual(report["status"], "ready")
        self.assertEqual(report["phase"], "ready")
        result, report = self.simulate_start(-15, [({}, 1)], "", times=[0, 0, 601])
        self.assertEqual(result, 124)
        self.assertEqual(report["cli_exit_code"], -15)
        self.assertEqual(report["categories"], ["startup_deadline"])


if __name__ == "__main__":
    unittest.main()
