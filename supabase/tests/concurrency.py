"""Deterministic multi-session regressions on the network-detached SQL job database."""

from contextlib import ExitStack
import json
from queue import Empty, Queue
import subprocess
from threading import Thread
from time import monotonic, sleep
from uuid import uuid4

from ci_support import checked_container, psql, psql_command, require, runner_project


class Session:
    def __init__(self, container, name):
        self.name = name
        self.sequence = 0
        self.pending = None
        self.output = Queue()
        self.process = subprocess.Popen(psql_command(container, stop=False), stdin=subprocess.PIPE,
                                        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                        bufsize=1, text=True)
        self.reader = Thread(target=self.read, daemon=True)
        self.reader.start()

    def read(self):
        for line in self.process.stdout:
            self.output.put(line.rstrip("\n"))
        self.output.put(None)

    def __enter__(self):
        try:
            self.run("SET statement_timeout = '15s'")
            self.run("SET lock_timeout = '10s'")
            self.run("SET idle_in_transaction_session_timeout = '25s'")
            self.pid = int(self.run("SELECT pg_backend_pid()"))
            return self
        except Exception:
            self.__exit__()
            raise

    def __exit__(self, *_):
        try:
            self.process.stdin.write("\\q\n")
            self.process.stdin.close()
            self.process.wait(timeout=2)
        except (BrokenPipeError, subprocess.TimeoutExpired):
            self.process.kill()
            self.process.wait(timeout=2)
        finally:
            self.process.stdout.close()
            self.reader.join(timeout=2)

    def send(self, sql):
        require(self.pending is None, f"{self.name} already has an outstanding statement")
        self.sequence += 1
        self.pending = f"__lumina_{self.sequence}__ "
        self.process.stdin.write(f"{sql.rstrip(';')};\n\\echo {self.pending}:SQLSTATE\n")
        self.process.stdin.flush()

    def receive(self, expected="00000", timeout=15):
        deadline = monotonic() + timeout
        rows = []
        while monotonic() < deadline:
            try:
                line = self.output.get(timeout=max(0, deadline - monotonic()))
            except Empty:
                break
            require(line is not None, f"{self.name} psql disconnected")
            if line.startswith(self.pending):
                state = line[len(self.pending):]
                self.pending = None
                require(state == expected, f"{self.name}: expected SQLSTATE {expected}, got {state}")
                return "\n".join(rows).strip()
            rows.append(line)
        raise RuntimeError(f"{self.name}: statement did not report SQLSTATE within {timeout}s")

    def run(self, sql, expected="00000", timeout=15):
        self.send(sql)
        return self.receive(expected, timeout)


def wait_for_block(observer, blocked, blocker):
    deadline = monotonic() + 8
    while monotonic() < deadline:
        result = observer.run(f"SELECT {blocker.pid} = ANY(pg_blocking_pids({blocked.pid}))", timeout=3)
        if result == "t":
            return
        sleep(0.04)  # Poll the PostgreSQL lock graph, never release on elapsed time alone.
    raise RuntimeError(f"{blocked.name} did not wait on {blocker.name}")


def claims(user):
    return (
        f"SELECT set_config('request.jwt.claim.sub', '{user}', true), "
        f"set_config('request.jwt.claims', '{{\"sub\":\"{user}\",\"role\":\"authenticated\"}}', true)"
    )


def use(session, user, isolation="READ COMMITTED"):
    session.run(f"BEGIN ISOLATION LEVEL {isolation}")
    session.run("SET LOCAL ROLE authenticated")
    session.run(claims(user))


class Fixtures:
    def __init__(self, container):
        self.container = container
        self.admin, self.student, self.subject, self.topic = (str(uuid4()) for _ in range(4))
        psql(container, f"""
          INSERT INTO auth.users(id) VALUES ('{self.admin}'), ('{self.student}');
          INSERT INTO public.user_roles (user_id, role_name) VALUES ('{self.admin}', 'admin');
          INSERT INTO public.profiles (id, display_name) VALUES ('{self.student}', 'Concurrency student');
          INSERT INTO public.subjects (id, name, slug) VALUES ('{self.subject}', 'CI subject', 'ci-concurrency');
          INSERT INTO public.topics (id, subject_id, name, slug)
          VALUES ('{self.topic}', '{self.subject}', 'CI topic', 'ci-concurrency');
        """)
        self.question, self.correct, self.wrong = self.make_question(publish=True)

    def make_question(self, publish=False):
        question, correct, wrong = (str(uuid4()) for _ in range(3))
        approval = f"UPDATE public.questions SET status='published' WHERE id='{question}';" if publish else ""
        psql(self.container, f"""
          BEGIN;
          SET LOCAL ROLE authenticated;
          {claims(self.admin)};
          INSERT INTO public.questions (id, topic_id, study_mode, learning_level, prompt, purpose, status)
            VALUES ('{question}', '{self.topic}', 'enem', 'basic', 'Synthetic question', 'diagnostic', 'in_review');
          INSERT INTO public.question_options (id, question_id, body, position) VALUES
            ('{correct}', '{question}', 'Fictional option 1', 1), ('{wrong}', '{question}', 'Fictional option 2', 2);
          INSERT INTO public.question_answer_keys VALUES ('{question}', '{correct}', 'Synthetic explanation');
          {approval}
          COMMIT;
        """)
        return question, correct, wrong

    def diagnostic(self):
        return psql(self.container, f"""
          SET ROLE service_role;
          SELECT public.start_diagnostic('{self.student}', 'enem', ARRAY['{self.question}']::uuid[]);
        """)

    def answer(self, diagnostic, wrong=False):
        option = self.wrong if wrong else self.correct
        return f"SELECT public.submit_diagnostic_answer('{diagnostic}', '{self.question}', '{option}')"

    def check(self, observer, diagnostic, status, selection=None, scored=False):
        state = observer.run(f"""
          SELECT json_build_array(d.status, a.selected_option_id, r.question_count, r.correct_count,
                                  d.completed_at IS NOT NULL)
          FROM public.diagnostics d
          LEFT JOIN private.diagnostic_answers a ON a.diagnostic_id = d.id
          LEFT JOIN private.diagnostic_results r ON r.diagnostic_id = d.id
          WHERE d.id = '{diagnostic}'
        """)
        wanted = [status, selection, 1 if scored else None, 1 if scored else None, scored]
        require(json.loads(state) == wanted, "Unexpected persisted diagnostic state")


def complete(diagnostic):
    return f"SELECT public.complete_diagnostic('{diagnostic}')"


def submission_before_completion(a, b, observer, fixture, rollback):
    diagnostic = fixture.diagnostic()
    use(a, fixture.student)
    a.run(fixture.answer(diagnostic))
    use(b, fixture.student)
    b.send(complete(diagnostic))
    wait_for_block(observer, b, a)
    a.run("ROLLBACK" if rollback else "COMMIT")
    b.receive("23514" if rollback else "00000")
    b.run("ROLLBACK" if rollback else "COMMIT")
    fixture.check(observer, diagnostic, "in_progress" if rollback else "completed",
                  None if rollback else fixture.correct, not rollback)


def completion_before_submission(a, b, observer, fixture):
    diagnostic = fixture.diagnostic()
    use(a, fixture.student)
    a.run(fixture.answer(diagnostic))
    a.run("COMMIT")
    use(a, fixture.student)
    a.run(complete(diagnostic))
    use(b, fixture.student)
    b.send(fixture.answer(diagnostic, wrong=True))
    wait_for_block(observer, b, a)
    a.run("COMMIT")
    b.receive("42501")
    b.run("ROLLBACK")
    fixture.check(observer, diagnostic, "completed", fixture.correct, True)


def duplicate_submission(a, b, observer, fixture):
    diagnostic = fixture.diagnostic()
    use(a, fixture.student)
    a.run(fixture.answer(diagnostic))
    use(b, fixture.student)
    b.send(fixture.answer(diagnostic, wrong=True))
    wait_for_block(observer, b, a)
    a.run("COMMIT")
    b.receive("23505")
    b.run("ROLLBACK")
    fixture.check(observer, diagnostic, "in_progress", fixture.correct)


def stale_snapshot(a, b, observer, fixture):
    diagnostic = fixture.diagnostic()
    use(b, fixture.student, "REPEATABLE READ")
    require(b.run(f"SELECT status FROM public.diagnostics WHERE id = '{diagnostic}'") == "in_progress",
            "Stale transaction did not see the open diagnostic")
    use(a, fixture.student)
    a.run(fixture.answer(diagnostic))
    a.run("COMMIT")
    b.run(complete(diagnostic), "40001")
    b.run("ROLLBACK")
    use(b, fixture.student)
    b.run(complete(diagnostic))
    b.run("COMMIT")
    fixture.check(observer, diagnostic, "completed", fixture.correct, True)


def editorial_state(a, b, observer, fixture):
    question, _, _ = fixture.make_question()
    publish = f"UPDATE public.questions SET status='published' WHERE id='{question}'"
    remove = f"DELETE FROM public.question_answer_keys WHERE question_id='{question}'"
    use(a, fixture.admin)
    a.run(remove)
    use(b, fixture.admin)
    b.send(publish)
    wait_for_block(observer, b, a)
    a.run("COMMIT")
    b.receive("23514")
    b.run("ROLLBACK")
    require(observer.run(f"""
        SELECT status='in_review' AND NOT EXISTS
          (SELECT 1 FROM public.question_answer_keys WHERE question_id='{question}')
        FROM public.questions WHERE id='{question}'
    """) == "t", "Publication survived a concurrent key deletion")

    question, _, wrong = fixture.make_question()
    publish = f"UPDATE public.questions SET status='published' WHERE id='{question}'"
    edit = f"UPDATE public.question_options SET body='Concurrent edit' WHERE id='{wrong}'"
    use(a, fixture.admin)
    a.run(publish)
    use(b, fixture.admin)
    b.run(edit, "55P03", timeout=4)
    b.run("ROLLBACK")
    a.run("COMMIT")
    use(b, fixture.admin)
    b.run(edit, "23514")
    b.run("ROLLBACK")
    require(observer.run(f"""
        SELECT q.status='published' AND o.body='Fictional option 2'
        FROM public.questions q JOIN public.question_options o ON o.question_id=q.id AND o.id='{wrong}'
        WHERE q.id='{question}' AND EXISTS
          (SELECT 1 FROM public.question_answer_keys WHERE question_id=q.id)
    """) == "t", "Published question or option changed unexpectedly")


def parent_child_delete(a, b, observer, fixture):
    question, _, wrong = fixture.make_question()
    use(a, fixture.admin)
    a.run(f"UPDATE public.questions SET status='draft' WHERE id='{question}'")
    a.run(f"SELECT id FROM public.questions WHERE id='{question}' FOR UPDATE")
    use(b, fixture.admin)
    b.run(f"UPDATE public.question_options SET body='Concurrent edit' WHERE id='{wrong}'",
          "55P03", timeout=4)
    b.run("ROLLBACK")
    a.run(f"DELETE FROM public.questions WHERE id='{question}'")
    a.run("COMMIT")
    require(observer.run(f"""
        SELECT NOT EXISTS (SELECT 1 FROM public.questions WHERE id='{question}')
          AND NOT EXISTS (SELECT 1 FROM public.question_options WHERE question_id='{question}')
          AND NOT EXISTS (SELECT 1 FROM public.question_answer_keys WHERE question_id='{question}')
    """) == "t", "Parent or dependent records survived deletion")


def session_and_removal(a, b, observer, fixture):
    plan, item = (str(uuid4()) for _ in range(2))
    use(a, fixture.student)
    a.run(f"""
        INSERT INTO public.study_plans (id, student_id, study_mode, title, start_date)
        VALUES ('{plan}', '{fixture.student}', 'enem', 'Synthetic plan', current_date)
    """)
    a.run(f"""
        INSERT INTO public.study_plan_items
          (id, plan_id, student_id, subject_id, topic_id, scheduled_at, estimated_minutes)
        VALUES ('{item}', '{plan}', '{fixture.student}', '{fixture.subject}', '{fixture.topic}', now(), 10)
    """)
    a.run("COMMIT")
    use(a, fixture.student)
    session = a.run(f"SELECT public.start_study_session(p_plan_item_id => '{item}')")
    started = a.run(f"SELECT started_at FROM public.study_sessions WHERE id='{session}'")
    use(b, fixture.student)
    b.send(f"DELETE FROM public.study_plan_items WHERE id='{item}'")
    wait_for_block(observer, b, a)
    a.run("COMMIT")
    b.receive()
    b.run("COMMIT")
    state = observer.run(f"""
        SELECT json_build_array(student_id, topic_id, started_at::text, ended_at, plan_item_id)
        FROM public.study_sessions WHERE id='{session}'
    """)
    require(json.loads(state) == [fixture.student, fixture.topic, started, None, None],
            "Session history did not survive removal of its plan item")
    require(observer.run(f"SELECT NOT EXISTS (SELECT 1 FROM public.study_plan_items WHERE id='{item}')") == "t",
            "Plan item survived deletion")


def main():
    container, _ = checked_container(runner_project("sql"), "db")
    fixture = Fixtures(container)
    scenarios = [
        ("1a submission then completion", lambda *args: submission_before_completion(*args, rollback=False)),
        ("1b rollback then rejected completion", lambda *args: submission_before_completion(*args, rollback=True)),
        ("2 completion then rejected answer", completion_before_submission),
        ("3 duplicate submission", duplicate_submission),
        ("4 repeatable-read snapshot", stale_snapshot),
        ("5 concurrent editorial changes", editorial_state),
        ("6 parent-child deletion lock order", parent_child_delete),
        ("7 study-session history", session_and_removal),
    ]
    for label, scenario in scenarios:
        with ExitStack() as stack:
            sessions = [stack.enter_context(Session(container, f"{label} / {name}"))
                        for name in ("A", "B", "observer")]
            scenario(*sessions, fixture)
            print(f"OK: {label}", flush=True)


if __name__ == "__main__":
    main()
