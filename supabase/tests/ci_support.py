"""Shared, Docker-local I/O for the disposable CI database tests."""

import ipaddress
import json
import os
import subprocess


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def runner_project(kind):
    expected = {"GITHUB_ACTIONS": "true", "RUNNER_ENVIRONMENT": "github-hosted",
                "RUNNER_OS": "Linux", "GITHUB_EVENT_NAME": "workflow_dispatch"}
    require(all(os.environ.get(key) == value for key, value in expected.items()),
            "Tests require a manually dispatched GitHub-hosted Linux runner")
    run, attempt = (os.environ.get(key, "") for key in ("GITHUB_RUN_ID", "GITHUB_RUN_ATTEMPT"))
    require(run.isascii() and run.isdecimal() and attempt.isascii() and attempt.isdecimal(),
            "Invalid runner IDs")
    prefix = {"sql": "lumina-ci", "api": "lumina-api"}[kind]
    project = f"{prefix}-{run}-{attempt}"
    require(os.environ.get("CI_PROJECT") == project, "Unexpected disposable project")
    return project


def docker_command(*args):
    return ["docker", "--host", "unix:///var/run/docker.sock", *args]


def docker_json(category, name):
    result = subprocess.run(docker_command(category, "inspect", name), capture_output=True, text=True, timeout=10)
    require(result.returncode == 0, f"Cannot inspect disposable {category}")
    return json.loads(result.stdout)[0]


def checked_container(project, service, bridge=None):
    name = f"supabase_{service}_{project}"
    item = docker_json("container", name)
    require(item["Name"] == f"/{name}" and item["State"]["Running"], "Unexpected or stopped container")
    mode = item["HostConfig"]["NetworkMode"]
    require(mode != "host" and not mode.startswith("container:"), "Unsafe Docker network mode")
    networks = item["NetworkSettings"]["Networks"] or {}
    require(set(networks) == ({bridge["Name"]} if bridge else set()), "Unexpected container networks")
    if not bridge:
        return item["Id"], None

    endpoint = networks[bridge["Name"]]
    address = ipaddress.IPv4Address(endpoint["IPAddress"])
    require(endpoint["NetworkID"] == bridge["Id"] and item["Id"] in (bridge["Containers"] or {})
            and any(address in ipaddress.ip_network(subnet["Subnet"])
                    for subnet in bridge["IPAM"]["Config"] if ":" not in subnet["Subnet"]),
            "Container is outside the dedicated CI bridge")
    health = item["State"].get("Health")
    require(health is None or health["Status"] == "healthy", "Disposable service is not healthy")

    ports = {port: bindings for port, bindings in (item["NetworkSettings"]["Ports"] or {}).items() if bindings}
    expected = {"db": ("5432/tcp", "54322"), "kong": ("8000/tcp", "54321")}.get(service)
    loopback_ports = {expected[0]: [{"HostIp": "127.0.0.1", "HostPort": expected[1]}]} if expected else {}
    require(ports == loopback_ports, "Unexpected published ports on disposable service")
    return item["Id"], None


def checked_api_bridge(project):
    name = f"{project}-bridge"
    bridge = docker_json("network", name)
    require(bridge["Name"] == name and bridge["Driver"] == "bridge" and bridge["Internal"] is False
            and (bridge["Options"] or {}).get("com.docker.network.bridge.host_binding_ipv4") == "127.0.0.1",
            "Unexpected disposable bridge settings")
    return bridge


def checked_api_database(project):
    bridge = checked_api_bridge(project)
    services = ("db", "auth", "rest", "kong")
    containers = {service: checked_container(project, service, bridge)[0] for service in services}
    require(set(bridge["Containers"] or {}) == set(containers.values()), "Unexpected services on CI bridge")
    return containers["db"]


def psql_command(container, stop=True):
    return docker_command(
        "exec", "-i", "--user", "postgres", container, "sh", "-c",
        'exec env -i PATH=/usr/local/bin:/usr/bin:/bin PGPASSWORD="$POSTGRES_PASSWORD" '
        'psql -X -qAt --no-password --host=/var/run/postgresql --port=5432 '
        '--username=postgres --dbname=postgres "$@"',
        "ci-psql", f"--set=ON_ERROR_STOP={int(stop)}",
    )


def psql(container, sql):
    result = subprocess.run(psql_command(container), input=sql, text=True,
                            capture_output=True, timeout=20)
    require(result.returncode == 0, "Fixture or database assertion failed")
    return result.stdout.strip()
