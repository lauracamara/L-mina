"""Start the disposable Supabase API and emit allowlisted startup diagnostics."""

import json
import os
import re
import subprocess
import sys
from time import monotonic

from api_security import config_file
from ci_support import checked_api_bridge, docker_command, require, runner_project


SERVICES = {"db": "postgresql", "auth": "auth", "rest": "postgrest", "kong": "kong"}
STATES = {"created", "running", "paused", "restarting", "removing", "exited", "dead"}
HEALTH_STATES = {"none", "starting", "healthy", "unhealthy"}
STATE_FORMAT = (
    r'{{printf "%s\t%s\t%d\t%t\t" .Name .State.Status .State.ExitCode .State.OOMKilled}}'
    "{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}"
)
PHASES = (
    (r"(?:pulling|downloading) (?:docker )?imag", "image_pull"),
    (r"starting (?:the )?(?:local )?(?:postgres(?:ql)?|database)", "database_start"),
    (r"(?:initiali[sz]ing|bootstrapping) (?:the )?(?:database|schema)", "schema_bootstrap"),
    (r"applying migration ", "migration_apply"),
    (r"starting (?:the )?(?:service )?containers", "service_start"),
    (r"(?:running|waiting for|checking) (?:container )?health checks?", "health_check"),
    (r"started supabase local development setup", "ready"),
)
CATEGORIES = (
    (r"unknown flag|unknown shorthand flag|invalid argument .* for .*flag", "cli_arguments"),
    (r"(?:invalid|failed to (?:load|parse)|error (?:parsing|decoding)).{0,80}(?:config|jsonc)|"
     r"(?:config|jsonc).{0,80}(?:unknown field|missing required field|invalid type)", "configuration"),
    (r"pull access denied|manifest unknown|failed to pull|(?:docker|registry|image|pull).{0,80}"
     r"(?:toomanyrequests|rate limit)|toomanyrequests:.{0,80}pull", "image_pull"),
    (r"(?:no such network|network .{0,120} not found|failed to (?:create|attach|set up).{0,80}network)",
     "docker_network"),
    (r"address already in use|port is already allocated|failed to bind|bind for ", "port_binding"),
    (r"connection refused|could not connect|network is unreachable|no route to host|i/o timeout|"
     r"temporary failure in name resolution|no such host", "connectivity"),
    (r"password authentication failed|invalid jwt|invalid signature|jwt secret.{0,60}(?:invalid|too short)",
     "credentials"),
    (r"password authentication failed for user [\"']?postgres\b|\bsqlstate[\s:=]+28p01\b",
     "postgresql_authentication"),
    (r"(?:postgres(?:ql)?|database system).{0,60}"
     r"(?:is starting up|not yet accepting connections|not ready|health check.{0,20}(?:failed|timed out))",
     "postgresql_readiness"),
    (r"failed to (?:apply|run).{0,60}migration|error applying migration|\bsqlstate\s*[:= ]", "database_sql"),
    (r"unhealthy|health\s*check.{0,60}(?:failed|timed out)|container.{0,80}not ready", "health_check"),
    (r"no space left on device|out of memory|oomkilled", "runner_resources"),
    (r"cannot connect to the docker daemon|permission denied while trying to connect to the docker",
     "docker_access"),
)
SQLSTATES = {"08001", "08006", "22P02", "23503", "23505", "23514", "28000", "28P01",
             "3D000", "3F000", "42501", "42601", "42703", "42883", "42P01", "42P07",
             "55P03", "57014", "57P01"}


def classify(text, project, completed=False):
    """Map sensitive CLI text to finite labels. Never emit a string from that text."""
    phases = ["cli_start"]
    categories, affected, sqlstates = set(), set(), set()
    ansi = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
    for line in ansi.sub("", text).lower().splitlines():
        for pattern, label in PHASES:
            if re.search(pattern, line) and phases[-1] != label:
                phases.append(label)
        faults = {label for pattern, label in CATEGORIES if re.search(pattern, line)}
        categories.update(faults)
        if faults or re.search(r"\b(?:error|failed|unhealthy|exited)\b", line):
            for slug, label in SERVICES.items():
                if re.search(rf"\bsupabase_{slug}_{re.escape(project)}\b", line):
                    affected.add(label)
        for code in re.findall(r"\bsqlstate[\s:=]+([a-z0-9]{5})\b", line):
            if code.upper() in SQLSTATES:
                sqlstates.add(code.upper())
    if completed and phases[-1] != "ready":
        phases.append("ready")
    return {"phase": phases[-1], "phases_seen": list(dict.fromkeys(phases)),
            "categories": sorted(categories), "services_in_errors": sorted(affected),
            "sqlstates": sorted(sqlstates)}


def container_snapshot(project):
    names = {f"/supabase_{slug}_{project}": label for slug, label in SERVICES.items()}
    try:
        result = subprocess.run(
            docker_command("container", "inspect", "--format", STATE_FORMAT, *(name[1:] for name in names)),
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=3,
        )
    except (OSError, subprocess.TimeoutExpired):
        return {}, "unavailable"
    states = {}
    for line in result.stdout.splitlines():
        fields = line.split("\t")
        if len(fields) != 5:
            continue
        name, state, code, oom, health = fields
        if (name not in names or state not in STATES or health not in HEALTH_STATES
                or not re.fullmatch(r"[0-9]{1,3}", code) or oom not in {"true", "false"}):
            continue
        states[names[name]] = {"state": state, "health": health, "exit_code": int(code),
                               "oom_killed": oom == "true"}
    return states, result.returncode


def read_log(path):
    """Bound inspection while retaining early phases and the final error."""
    with path.open("rb") as stream:
        size = stream.seek(0, os.SEEK_END)
        stream.seek(0)
        limit = 256 * 1024
        if size <= limit * 2:
            return stream.read().decode("utf-8", "replace"), False
        start = stream.read(limit)
        stream.seek(-limit, os.SEEK_END)
        return (start + b"\n" + stream.read(limit)).decode("utf-8", "replace"), True


def emit(report):
    print(json.dumps(report, ensure_ascii=True, sort_keys=True), flush=True)


def start(network_id):
    project = runner_project("api")
    require(re.fullmatch(r"[a-f0-9]{64}", network_id), "Invalid dedicated network ID")
    bridge = checked_api_bridge(project)
    require(bridge["Id"] == network_id and not bridge["Containers"], "Bridge differs from the fresh CI network")
    directory = config_file().parent.parent.resolve()
    log = directory / "start.log"
    env = {
        "PATH": os.environ["PATH"], "HOME": os.environ["HOME"], "CI": "true",
        "SUPABASE_TELEMETRY_DISABLED": "1", "SUPABASE_HOME": str(directory / "cli-home"),
        "SUPABASE_SERVICES_HOSTNAME": "127.0.0.1",
        "DOCKER_HOST": "unix:///var/run/docker.sock", "DOCKER_CONFIG": str(directory / "docker"),
    }
    command = [
        str(directory / "bin" / "supabase"), "--workdir", str(directory),
        "--network-id", bridge["Name"], "start", "--exclude",
        "realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor",
    ]
    emit({"event": "api_startup", "phase": "cli_start", "status": "running"})
    last_seen, last_elapsed, first_problem = {}, {}, {}
    deadline, began = monotonic() + 600, monotonic()
    timed_out = False
    with log.open("xb") as output:
        with subprocess.Popen(command, cwd=directory, env=env, stdout=output,
                              stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL) as cli:
            while cli.poll() is None:
                if monotonic() >= deadline:
                    timed_out = True
                    cli.terminate()
                    try:
                        cli.wait(timeout=8)
                    except subprocess.TimeoutExpired:
                        cli.kill()
                        cli.wait()
                    break
                states, _ = container_snapshot(project)
                for service, state in states.items():
                    last_seen[service] = state
                    last_elapsed[service] = int(monotonic() - began)
                    if state["health"] == "unhealthy" or state["oom_killed"] or state["state"] in {"exited", "dead"}:
                        first_problem.setdefault(service, state)
                try:
                    cli.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    continue
            raw_exit = cli.returncode

    latest, inspect_status = container_snapshot(project)
    text, truncated = read_log(log)
    facts = classify(text, project, completed=raw_exit == 0 and not timed_out)
    result_code = 124 if timed_out else (128 - raw_exit if raw_exit < 0 else raw_exit)
    problems = set(facts["services_in_errors"]) | set(first_problem)
    for service, state in latest.items():
        if state["health"] == "unhealthy" or state["oom_killed"] or state["state"] in {"exited", "dead"}:
            problems.add(service)
    if timed_out:
        facts["categories"].append("startup_deadline")
    postgres_states = (first_problem.get("postgresql"), latest.get("postgresql"))
    if result_code and any(state and state["health"] == "unhealthy" for state in postgres_states):
        facts["categories"].append("postgresql_unhealthy")
    if result_code and not facts["categories"]:
        facts["categories"] = ["unclassified"]
    containers = {}
    for service in SERVICES.values():
        containers[service] = {
            "after_cli": latest.get(service),
            "last_seen_while_cli_running": last_seen.get(service),
            "last_seen_seconds": last_elapsed.get(service),
            "first_unhealthy_or_stopped": first_problem.get(service),
        }
    emit({"event": "api_startup_result", "status": "failed" if result_code else "ready",
          "cli_exit_code": raw_exit, "step_exit_code": result_code, "log_sampled": truncated,
          "docker_inspect_status": inspect_status, "affected_services": sorted(problems),
          **facts, "containers": containers})
    return result_code


if __name__ == "__main__":
    try:
        require(len(sys.argv) == 2, "Expected network ID")
        sys.exit(start(sys.argv[1]))
    except (RuntimeError, OSError, subprocess.TimeoutExpired):
        # External errors may include CLI output, paths, environment or credentials.
        emit({"event": "api_startup_result", "status": "failed", "phase": "startup_wrapper",
              "categories": ["wrapper_or_preflight_error"], "step_exit_code": 1})
        sys.exit(1)
