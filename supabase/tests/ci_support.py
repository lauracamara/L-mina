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


def checked_container(project, service, network=None):
    name = f"supabase_{service}_{project}"
    item = docker_json("container", name)
    require(item["Name"] == f"/{name}" and item["State"]["Running"], "Unexpected or stopped container")
    mode = item["HostConfig"]["NetworkMode"]
    require(mode != "host" and not mode.startswith("container:"), "Unsafe Docker network mode")
    networks = item["NetworkSettings"]["Networks"] or {}
    require(set(networks) == ({network} if network else set()), "Unexpected container networks")
    if not network:
        return item["Id"], None
    bridge = docker_json("network", network)
    address = ipaddress.IPv4Address(networks[network]["IPAddress"])
    require(bridge["Internal"] and bridge["Driver"] == "bridge"
            and networks[network]["NetworkID"] == bridge["Id"]
            and item["Id"] in bridge["Containers"]
            and any(address in ipaddress.ip_network(subnet["Subnet"])
                    for subnet in bridge["IPAM"]["Config"] if ":" not in subnet["Subnet"]),
            "Container is outside the internal CI bridge")
    return item["Id"], str(address)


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
