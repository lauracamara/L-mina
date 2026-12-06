"""Security integration tests against Auth and PostgREST on a disposable Supabase bridge."""

from base64 import urlsafe_b64encode
import hashlib
import hmac
from http.client import HTTPConnection
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
from time import monotonic, sleep, time
from urllib.parse import urlencode
from uuid import UUID, uuid4

from ci_support import checked_api_database, psql, psql_command, require, runner_project


MIGRATIONS = (
    "20261205195500_profiles_and_roles.sql",
    "20261205195600_curriculum_and_contents.sql",
    "20261205195700_questions_diagnostics_and_attempts.sql",
    "20261205195800_learning_paths_and_study_plans.sql",
    "20261205195900_essays_and_reviews.sql",
    "20261206195500_practice_sets.sql",
    "20261206200000_catalog_writing_assistant.sql",
)


def api_key(secret, role):
    require(role in ("anon", "service_role"), "Unexpected test API role")

    def encode(value):
        return urlsafe_b64encode(value).rstrip(b"=")

    now = int(time())
    header = encode(b'{"alg":"HS256","typ":"JWT"}')
    payload = encode(json.dumps({"iss": "supabase", "role": role, "iat": now,
                                 "exp": now + 1200}).encode())
    unsigned = header + b"." + payload
    signature = encode(hmac.new(secret.encode(), unsigned, hashlib.sha256).digest())
    return (unsigned + b"." + signature).decode()


def config_file():
    directory = Path(os.environ["CI_DIRECTORY"])
    temporary_root = Path(os.environ["RUNNER_TEMP"]).resolve()
    require(directory.is_dir() and directory.resolve().parent == temporary_root
            and directory.name.startswith("lumina-api."), "Unsafe API workspace")
    return directory / "supabase" / "config.jsonc"


def prepare():
    project = runner_project("api")
    secret = secrets.token_hex(32)
    config = {
        "project_id": project,
        "api": {"enabled": True, "port": 54321, "schemas": ["public"]},
        "db": {"port": 54322, "major_version": 17, "seed": {"enabled": False}},
        "auth": {"enabled": True, "site_url": "http://127.0.0.1:54321",
                 "jwt_secret": secret, "anon_key": api_key(secret, "anon"),
                 "service_role_key": api_key(secret, "service_role"),
                 "email": {"enable_confirmations": False}},
        "analytics": {"enabled": False},
        "realtime": {"enabled": False},
        "storage": {"enabled": False},
    }
    with config_file().open("x", encoding="utf-8") as stream:
        json.dump(config, stream)


class ApiResponseError(RuntimeError):
    def __init__(self, actor, method, path, status, code):
        self.status = status
        self.code = code if isinstance(code, str) and re.fullmatch(r"(?:PGRST\d{3}|[0-9A-Z]{5})", code) else "-"
        super().__init__(f"{actor} {method} {path}: unexpected HTTP {status} / {self.code}")


class Api:
    def __init__(self, auth):
        self.keys = {"anon": auth["anon_key"], "service": auth["service_role_key"]}
        self.session_tokens = {}

    def call(self, method, path, actor="anon", payload=None, query=None,
             statuses=(200,), errors=(), schema=None):
        require(path.startswith(("/auth/v1/", "/rest/v1/")) and ".." not in path and "?" not in path,
                "API path escaped the fixed local gateway")
        request_headers = {"apikey": self.keys["service" if actor == "service" else "anon"],
                           "Content-Type": "application/json", "Prefer": "return=representation"}
        bearer = self.keys["service"] if actor == "service" else self.session_tokens.get(actor)
        if bearer:
            request_headers["Authorization"] = f"Bearer {bearer}"
        if schema is not None:
            require(schema == "private" and method == "GET", "Unexpected schema probe")
            request_headers["Accept-Profile"] = schema
        uri = path if query is None else f"{path}?{urlencode(query)}"
        connection = HTTPConnection("127.0.0.1", 54321, timeout=8)
        try:
            connection.request(method, uri, body=None if payload is None else json.dumps(payload),
                               headers=request_headers)
            response = connection.getresponse()
            raw = response.read(1024 * 1024)
            status = response.status
        finally:
            connection.close()

        try:
            data = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            raise RuntimeError(f"{actor} {method} {path}: non-JSON response (HTTP {status})") from None
        code = data.get("code") if isinstance(data, dict) else None
        if status not in statuses or (errors and code not in errors):
            raise ApiResponseError(actor, method, path, status, code)
        return data

    def rest(self, method, route, actor="anon", **options):
        return self.call(method, f"/rest/v1/{route}", actor, **options)

    def rpc(self, route, actor, values, **options):
        return self.rest("POST", f"rpc/{route}", actor, payload=values, **options)

    def user(self, actor):
        return self.call("GET", "/auth/v1/user", actor)

    def new_identity(self, actor):
        credentials = {"email": f"lumina-ci-{actor}-{uuid4().hex}@example.com",
                       "password": secrets.token_urlsafe(28)}
        created = self.call("POST", "/auth/v1/admin/users", "service",
                            payload={**credentials, "email_confirm": True}, statuses=(200, 201))
        user_id = str(UUID(created["id"]))
        session = self.call("POST", "/auth/v1/token", payload=credentials, query={"grant_type": "password"})
        require(session["user"]["id"] == user_id and session["user"]["role"] == "authenticated",
                "Auth session identity or role differs from the synthetic user")
        self.session_tokens[actor] = session["access_token"]
        verified = self.user(actor)
        require(verified["id"] == user_id and verified["role"] == "authenticated",
                "Auth did not recognize the issued session")
        return user_id


def matching_id(value, select=None):
    query = {"id": f"eq.{value}"}
    if select is not None:
        query["select"] = select
    return query


def setup_event(phase, status, **fields):
    print(json.dumps({"event": "api_setup", "phase": phase, "status": status, **fields}), flush=True)


def migrate():
    db = checked_api_database(runner_project("api"))
    version = psql(db, "SHOW server_version_num")
    require(re.fullmatch(r"17[0-9]{4}", version), "Wrong PostgreSQL version")
    require(psql(db, "SELECT to_regclass('auth.users') IS NOT NULL "
                "AND to_regclass('public.profiles') IS NULL") == "t", "Database is not fresh")
    setup_event("database_ready", "ready", server_version_num=int(version))

    directory = Path(os.environ["GITHUB_WORKSPACE"]) / "supabase" / "migrations"
    files = sorted(directory.glob("*.sql"))
    require(tuple(path.name for path in files) == MIGRATIONS
            and all(path.is_file() and not path.is_symlink() for path in files), "Unexpected migration files")
    for migration in files:
        setup_event("migration_apply", "running", migration=migration.name)
        with migration.open("rb") as source:
            result = subprocess.run([*psql_command(db), "--single-transaction", "--file=-"],
                                    stdin=source, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                    timeout=30)
        if result.returncode:
            setup_event("migration_apply", "failed", migration=migration.name, exit_code=result.returncode)
            raise RuntimeError("Application migration failed")
    psql(db, "NOTIFY pgrst, 'reload schema'")
    setup_event("schema_reload", "requested")


def wait_for_schema(api):
    deadline = monotonic() + 25
    while True:
        try:
            rows = api.rest("GET", "profiles", "a", query={"select": "id", "limit": 1})
            require(rows == [], "Unexpected profiles before fixtures")
            setup_event("schema_reload", "ready")
            return
        except ApiResponseError as error:
            if (error.status, error.code) not in {(404, "PGRST205"), (503, "PGRST002")}:
                raise
            require(monotonic() < deadline, "PostgREST did not load the application schema")
            sleep(0.5)


def identities_and_profiles(api, container):
    api.call("GET", "/auth/v1/user", statuses=(401, 403))
    a = api.new_identity("a")
    wait_for_schema(api)
    b = api.new_identity("b")
    admin = api.new_identity("admin")
    require(len({a, b, admin}) == 3, "Fictitious identities must be distinct")
    psql(container, f"INSERT INTO public.user_roles (user_id, role_name) VALUES ('{admin}', 'admin');")

    forged = "2000-01-01T00:00:00Z"
    api.rest("POST", "profiles", "a", payload={"id": a, "display_name": "Forged date", "created_at": forged},
             statuses=(403,), errors=("42501",))
    timestamps = {}
    for actor, user_id in (("a", a), ("b", b)):
        profile = api.rest("POST", "profiles", actor,
                           payload={"id": user_id, "display_name": f"CI student {actor}"}, statuses=(201,))
        require(len(profile) == 1 and profile[0]["created_at"], "Profile creation returned no server timestamp")
        timestamps[actor] = profile[0]["created_at"]
        visible = api.rest("GET", "profiles", actor, query={"select": "id,display_name"})
        require(visible == [{"id": user_id, "display_name": f"CI student {actor}"}], "Profile isolation failed")

    original = {"id": a, "display_name": "CI student a", "created_at": timestamps["a"]}
    api.rest("PATCH", "profiles", "a", query=matching_id(a),
             payload={"display_name": "Rejected edit", "created_at": forged}, statuses=(403,), errors=("42501",))
    require(api.rest("GET", "profiles", "a", query=matching_id(a)) == [original],
            "Rejected timestamp update changed the profile")
    updated = api.rest("PATCH", "profiles", "a", query=matching_id(a), payload={"display_name": "CI student a edited"})
    require(updated == [{**original, "display_name": "CI student a edited"}],
            "Allowed profile edit did not preserve the timestamp")

    api.rest("GET", "profiles", statuses=(401, 403), errors=("42501",))
    api.rest("POST", "profiles", "a", payload={"id": admin, "display_name": "Fictional wrong owner"},
             statuses=(403,), errors=("42501",))
    api.rest("POST", "user_roles", "a", payload={"user_id": a, "role_name": "admin"},
             statuses=(403,), errors=("42501",))
    changed = api.rest("PATCH", "profiles", "a", query=matching_id(b), payload={"display_name": "Forbidden change"})
    require(changed == [], "Cross-student update affected a profile")
    require(api.rest("GET", "profiles", "b")[0]["display_name"] == "CI student b", "Profile was modified")
    require(psql(container, f"SELECT count(*) FROM public.user_roles WHERE user_id='{a}'") == "0",
            "Student obtained a privileged role")
    print("OK: Auth sessions, anonymous denial, profile isolation and role escalation denial", flush=True)
    print("OK: server-controlled profile creation time and allowed owner edits", flush=True)
    return a


def create(api, table, fields):
    return api.rest("POST", table, "admin", query={"select": "id"}, payload=fields, statuses=(201,))[0]["id"]


def publish(api, table, item):
    kind = {"contents": "content", "questions": "question"}[table]
    audit_args = {"p_kind": kind, "p_item_id": item}
    admin = api.user("admin")["id"]
    require(api.rpc("get_catalog_audit", "admin", audit_args) == [{"created_by": admin, "reviewed_by": None}],
            "Unpublished item must identify its author without reporting a reviewer")
    for status in ("in_review", "published"):
        data = api.rest("PATCH", table, "admin", payload={"status": status},
                        query=matching_id(item, "status,published_at"))
        require(len(data) == 1 and data[0]["status"] == status, "Unexpected editorial transition")
    audit = api.rpc("get_catalog_audit", "admin", audit_args)
    require(data[0]["published_at"] and audit == [{"created_by": admin, "reviewed_by": admin}],
            "Published item does not identify its authenticated reviewer")


def check_catalog_privacy(api, table, kind, item, expected):
    audit_args = {"p_kind": kind, "p_item_id": item}
    for actor in ("a", "b"):
        require(api.rest("GET", table, actor, query=matching_id(item, ",".join(expected))) == [expected],
                "Published catalog fields unavailable to student")
        api.rest("GET", table, actor, query=matching_id(item, "created_by,reviewed_by"),
                 statuses=(403,), errors=("42501",))
        api.rest("GET", table, actor, query={**matching_id(item, "id"), "created_by": "not.is.null"},
                 statuses=(403,), errors=("42501",))
        api.rpc("get_catalog_audit", actor, audit_args, statuses=(403,), errors=("42501",))
    api.rest("GET", table, "admin", query=matching_id(item, "created_by,reviewed_by"),
             statuses=(403,), errors=("42501",))
    for actor, statuses in (("anon", (401, 403, 404)), ("service", (403, 404))):
        api.rpc("get_catalog_audit", actor, audit_args, statuses=statuses, errors=("42501", "PGRST202"))


def catalog(api):
    subject = create(api, "subjects", {"name": "Synthetic subject", "slug": "api-ci-subject"})
    topic = create(api, "topics", {"subject_id": subject, "name": "Synthetic topic", "slug": "api-ci-topic"})
    fields = {"topic_id": topic, "study_mode": "enem", "learning_level": "basic"}
    content = create(api, "contents", {**fields, "content_kind": "lesson", "title": "Synthetic lesson",
                                       "slug": "api-ci-lesson", "body": "Fictional content"})
    api.rest("POST", "contents", "a", query={"select": "id"},
             payload={**fields, "content_kind": "lesson", "title": "Forbidden content",
                      "slug": "api-ci-forbidden", "body": "Fictional content"},
             statuses=(403,), errors=("42501",))
    require(api.rest("GET", "contents", "a", query=matching_id(content, "id")) == [], "Draft leaked")
    api.rest("PATCH", "contents", "admin", query=matching_id(content, "id"), payload={"status": "published"},
             statuses=(400,), errors=("23514",))
    publish(api, "contents", content)
    check_catalog_privacy(api, "contents", "content", content,
                          {"id": content, "title": "Synthetic lesson", "body": "Fictional content"})
    api.rest("PATCH", "contents", "admin", query=matching_id(content, "id"), payload={"body": "Forbidden edit"},
             statuses=(400,), errors=("23514",))

    fixtures = []
    for purpose in ("practice", "diagnostic"):
        question = create(api, "questions", {**fields, "prompt": f"Synthetic {purpose}", "purpose": purpose})
        first = create(api, "question_options", {"question_id": question, "position": 1, "body": "Option A"})
        second = create(api, "question_options", {"question_id": question, "position": 2, "body": "Option B"})
        question_id = matching_id(question, "id")
        api.rest("PATCH", "questions", "admin", query=question_id, payload={"status": "in_review"})
        api.rest("PATCH", "questions", "admin", query=question_id, payload={"status": "published"},
                 statuses=(400,), errors=("23514",))
        api.rest("POST", "question_answer_keys", "admin",
                 payload={"question_id": question, "correct_option_id": first, "explanation": "Synthetic key"},
                 statuses=(201,))
        publish(api, "questions", question)
        if purpose == "practice":
            check_catalog_privacy(api, "questions", "question", question,
                                  {"id": question, "prompt": "Synthetic practice", "purpose": "practice"})
        api.rest("DELETE", "question_options", "admin", query=matching_id(first),
                 statuses=(400,), errors=("23514",))
        fixtures.append((question, first, second))
    print("OK: administrative catalog, review and publication rules", flush=True)
    print("OK: editorial metadata limited to the authorized catalog audit RPC", flush=True)
    return fixtures


def assessments(api, container, student, fixtures):
    practice, reserved = fixtures
    qid, correct, wrong = reserved
    for actor, statuses in (("a", (403, 404)), ("anon", (401, 403, 404))):
        api.rpc("start_diagnostic", actor, {"p_student_id": student, "p_study_mode": "enem",
                "p_question_ids": [qid]}, statuses=statuses, errors=("42501", "PGRST202"))
    require(psql(container, "SELECT count(*) FROM public.diagnostics;") == "0", "Denied assignment persisted")
    for actor in ("a", "b"):
        require(api.rest("GET", "questions", actor, query=matching_id(qid, "id")) == [], "Reserved question leaked")
        require(api.rest("GET", "question_options", actor, query={"question_id": f"eq.{qid}"}) == [],
                "Reserved alternatives leaked")
        require(api.rest("GET", "question_answer_keys", actor) == [], "Answer keys leaked")
    require(len(api.rest("GET", "question_answer_keys", "admin")) == 2, "Admin key access is broken")

    practice_id, practice_correct, practice_wrong = practice
    api.rest("POST", "question_attempts", "a", payload={"student_id": student, "question_id": practice_id,
             "selected_option_id": practice_correct, "is_correct": True}, statuses=(403,), errors=("42501",))
    for option, expected in ((practice_correct, True), (practice_wrong, False)):
        graded = api.rpc("submit_question_answer", "a", {"p_question_id": practice_id,
                         "p_selected_option_id": option})
        require(len(graded) == 1 and graded[0]["is_correct"] is expected
                and graded[0]["explanation"] == "Synthetic key", "Practice feedback is incorrect")
    api.rpc("submit_question_answer", "a", {"p_question_id": qid, "p_selected_option_id": correct},
            statuses=(400,), errors=("22023",))

    diagnostic = str(UUID(api.rpc("start_diagnostic", "service", {
        "p_student_id": student, "p_study_mode": "enem", "p_question_ids": [qid]})))
    identity = {"p_diagnostic_id": diagnostic}
    answer = {**identity, "p_question_id": qid, "p_selected_option_id": correct}
    require(api.rest("GET", "diagnostics", "a", query=matching_id(diagnostic))[0]["student_id"] == student,
            "Assigned diagnostic has the wrong owner")
    require(api.rest("GET", "diagnostics", "b", query=matching_id(diagnostic)) == [], "Other student sees diagnosis")
    require(api.rest("GET", "question_attempts", "b") == [], "Other student sees practice attempts")
    require(api.rpc("get_diagnostic_questions", "b", identity) == [], "Other student sees assigned items")
    api.rpc("submit_diagnostic_answer", "b", answer, statuses=(403,), errors=("42501",))
    api.rpc("complete_diagnostic", "b", identity, statuses=(403,), errors=("42501",))
    api.rpc("complete_diagnostic", "a", identity, statuses=(400,), errors=("23514",))
    api.rest("PATCH", "diagnostics", "a", query=matching_id(diagnostic), payload={"status": "completed"},
             statuses=(403,), errors=("42501",))
    api.rest("GET", "diagnostics", "service", statuses=(403,), errors=("42501",))

    before = api.rpc("get_diagnostic_questions", "a", identity)
    allowed = {"question_position", "question_id", "prompt", "option_id",
               "option_position", "option_body", "selected_option_id"}
    require(len(before) == 2 and {row["option_id"] for row in before} == {correct, wrong}
            and all(set(row) == allowed and row["question_id"] == qid and row["selected_option_id"] is None
                    for row in before), "Diagnostic exposes unexpected or graded fields")
    for context in ("anon", "a", "b", "admin", "service"):
        for table in ("diagnostic_questions", "diagnostic_answers", "diagnostic_results"):
            api.rest("GET", table, context, schema="private",
                     statuses=(406,), errors=("PGRST106",))
    require(api.rpc("submit_diagnostic_answer", "a", answer, statuses=(200, 204)) is None,
            "Diagnostic submission returned unexpected data")
    api.rpc("submit_diagnostic_answer", "a", {**answer, "p_selected_option_id": wrong},
            statuses=(409,), errors=("23505",))
    receipt = api.rpc("get_diagnostic_questions", "a", identity)
    require(len(receipt) == 2 and all(set(row) == allowed and row["selected_option_id"] == correct
                                     for row in receipt), "Receipt contains an unexpected field or response")
    attempts = api.rest("GET", "question_attempts", "a")
    require(len(attempts) == 2 and all(row["question_id"] == practice_id for row in attempts),
            "Diagnostic submissions leaked into public practice history")
    require(api.rpc("complete_diagnostic", "a", identity, statuses=(200, 204)) is None,
            "Completion returned a private result")
    require(api.rpc("get_diagnostic_questions", "a", identity) == [], "Closed questions still exposed")
    api.rpc("submit_diagnostic_answer", "a", answer, statuses=(403,), errors=("42501",))
    result = api.rest("GET", "diagnostics", "a", query=matching_id(diagnostic))
    require(len(result) == 1 and set(result[0]) == {"id", "student_id", "study_mode", "status", "started_at", "completed_at"}
            and result[0]["status"] == "completed" and result[0]["completed_at"], "Public diagnostic summary is incorrect")
    proof = psql(container, f"""
      SELECT json_build_array(d.status, r.question_count, r.correct_count, a.selected_option_id,
        (SELECT count(*) FROM private.diagnostic_answers WHERE diagnostic_id = d.id))
      FROM public.diagnostics d
      JOIN private.diagnostic_results r ON r.diagnostic_id = d.id
      JOIN private.diagnostic_answers a ON a.diagnostic_id = d.id
      WHERE d.id = '{diagnostic}';
    """)
    require(json.loads(proof) == ["completed", 1, 1, correct, 1], "Unexpected persisted diagnostic result")
    print("OK: role boundaries, RPC authorization, reserved keys, private data and persisted results", flush=True)


def practice_sets(api, fixtures):
    practice, reserved = fixtures
    practice_id, correct, _ = practice
    reserved_id, reserved_correct, _ = reserved
    first = {"question_id": practice_id, "option_id": correct}
    run_id = str(uuid4())
    payload = {"p_id": run_id, "p_study_mode": "enem", "p_answers": [first]}
    expected = [{"question_count": 1, "correct_count": 1}]
    require(api.rpc("complete_practice_set", "a", payload) == expected, "Practice set scoring failed")
    require(api.rpc("complete_practice_set", "a", payload) == expected, "Practice set retry failed")
    api.rpc("complete_practice_set", "a", {**payload, "p_id": str(uuid4()), "p_answers": [
        first, {"question_id": reserved_id, "option_id": reserved_correct},
    ]}, statuses=(400,), errors=("22023",))
    query = {"select": "id,question_count,correct_count", "id": f"eq.{run_id}"}
    require(api.rest("GET", "practice_sets", "a", query=query) == [{"id": run_id, **expected[0]}],
            "Unexpected practice set history")
    require(api.rest("GET", "practice_sets", "b", query=query) == [], "Practice set leaked to another account")
    api.rest("GET", "practice_sets", "a", query={"select": "submitted_answers"}, statuses=(403,), errors=("42501",))
    print("OK: practice set submission, retry, reserved-question boundary and private history", flush=True)


def integrated_resources(api, student, fixtures):
    practice, _ = fixtures
    result = api.rest("GET", "questions", "admin", query=matching_id(practice[0], "topic_id"))
    topic = result[0]["topic_id"]
    notice = create(api, "exam_notices", {"title": "Synthetic notice", "institution": "Synthetic institution",
                    "board": "Synthetic board", "position": "Synthetic role", "summary": "Fictional notice"})
    api.rest("POST", "exam_notice_topics", "admin", payload={"notice_id": notice, "topic_id": topic}, statuses=(201,))
    require(api.rest("GET", "exam_notices", "a", query=matching_id(notice, "id")) == [], "Draft notice leaked")
    api.rest("PATCH", "exam_notices", "admin", query=matching_id(notice, "id"), payload={"status": "published"},
             statuses=(400,), errors=("23514",))
    for status in ("in_review", "published"):
        require(api.rest("PATCH", "exam_notices", "admin", query=matching_id(notice, "status"),
                         payload={"status": status}) == [{"status": status}], "Notice transition failed")
    require(api.rest("GET", "exam_notice_topics", "a", query={"notice_id": f"eq.{notice}", "select": "topic_id"})
            == [{"topic_id": topic}], "Published notice association missing")
    theme = create(api, "essay_themes", {"study_mode": "enem", "title": "Synthetic theme", "guidance": "Fictional guidance"})
    require(api.rest("GET", "essay_themes", "a", query=matching_id(theme, "id")) == [], "Draft theme leaked")
    for status in ("in_review", "published"):
        require(api.rest("PATCH", "essay_themes", "admin", query=matching_id(theme, "status"),
                         payload={"status": status}) == [{"status": status}], "Theme transition failed")
    require(api.rest("GET", "essay_themes", "a", query=matching_id(theme, "id")) == [{"id": theme}],
            "Published essay theme missing")
    essay = api.rest("POST", "essays", "a", query={"select": "id"}, payload={"student_id": student, "title": "Synthetic essay"},
                     statuses=(201,))[0]["id"]
    version = api.rest("POST", "essay_versions", "a", query={"select": "id"},
                       payload={"essay_id": essay, "version_number": 1, "body": "Fictional version"}, statuses=(201,))[0]["id"]
    api.rest("POST", "essay_submissions", "a", payload={"version_id": version}, statuses=(201,))
    require(api.rest("GET", "essay_submissions", "b", query={"select": "version_id"}) == [], "Essay submission leaked")
    api.rpc("assign_initial_diagnostic", "a", {"p_student": student, "p_mode": "enem", "p_questions": []},
            statuses=(403,), errors=("42501",))
    quota = {"p_student": student, "p_account_limit": 1, "p_global_limit": 2}
    require(api.rpc("reserve_assistant_request", "service", quota) is True, "First quota reservation failed")
    require(api.rpc("reserve_assistant_request", "service", quota) is False, "Quota limit exceeded")
    print("OK: notice and theme publishing, essay isolation, diagnosis assignment and assistant quota", flush=True)


def run():
    project = runner_project("api")
    cfg = json.loads(config_file().read_text(encoding="utf-8"))
    require(cfg["project_id"] == project, "Unexpected API config project")
    db = checked_api_database(project)
    require(psql(db, "SELECT current_setting('server_version_num')::int / 10000") == "17", "Wrong PostgreSQL version")
    api = Api(cfg["auth"])
    student = identities_and_profiles(api, db)
    fixtures = catalog(api)
    assessments(api, db, student, fixtures)
    practice_sets(api, fixtures)
    integrated_resources(api, student, fixtures)


if __name__ == "__main__":
    try:
        modes = {"prepare": prepare, "migrate": migrate, "run": run}
        require(len(sys.argv) == 2 and sys.argv[1] in modes, "Invalid API test mode")
        modes[sys.argv[1]]()
    except RuntimeError as error:
        print(f"API regression failed: {error}", file=sys.stderr)
        sys.exit(1)
    except Exception as error:
        # Never serialize exceptions, which can retain response bodies or credentials.
        print(f"API regression failed: {type(error).__name__}", file=sys.stderr)
        sys.exit(1)
