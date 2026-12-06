\set ON_ERROR_STOP on
-- Run as postgres only on a disposable Supabase database with the five migrations applied.
BEGIN;

CREATE FUNCTION private.diagnostic_test_check(p_condition boolean, p_case text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF p_condition IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Failed: %', p_case;
  END IF;
END;
$$;

CREATE FUNCTION private.diagnostic_test_error(p_sql text, p_expected_state text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  BEGIN
    EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE = p_expected_state THEN
      RETURN;
    END IF;
    RAISE;
  END;

  RAISE EXCEPTION 'Expected SQLSTATE % but the statement succeeded: %', p_expected_state, p_sql;
END;
$$;

REVOKE ALL ON FUNCTION private.diagnostic_test_check(boolean, text),
  private.diagnostic_test_error(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.diagnostic_test_check(boolean, text),
  private.diagnostic_test_error(text, text) TO authenticated, service_role;
GRANT USAGE ON SCHEMA private TO service_role; -- Rolled back with the test helpers.

INSERT INTO auth.users (id) VALUES
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000003');
INSERT INTO public.profiles (id, display_name) VALUES ('10000000-0000-4000-8000-000000000003', 'Student B');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
SELECT private.diagnostic_test_error($sql$
  INSERT INTO public.profiles (id, display_name, created_at)
  VALUES (auth.uid(), 'Forged date', '2000-01-01 00:00:00+00')
$sql$, '42501');
INSERT INTO public.profiles (id, display_name) VALUES (auth.uid(), 'Student A');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.profiles SET display_name = 'Rejected edit', created_at = '2000-01-01 00:00:00+00'
  WHERE id = auth.uid()
$sql$, '42501');
SELECT private.diagnostic_test_check(
  (SELECT display_name = 'Student A' AND created_at = transaction_timestamp()
   FROM public.profiles WHERE id = auth.uid()),
  'a denied profile edit leaves the name and server timestamp intact');
UPDATE public.profiles SET display_name = 'Student A edited' WHERE id = auth.uid();
SELECT private.diagnostic_test_check(
  (SELECT display_name = 'Student A edited' AND created_at = transaction_timestamp()
   FROM public.profiles WHERE id = auth.uid()),
  'the owner can edit the profile name while keeping the original server timestamp');
RESET ROLE;

INSERT INTO public.user_roles (user_id, role_name)
VALUES ('10000000-0000-4000-8000-000000000001', 'admin');
INSERT INTO public.subjects (id, name, slug)
VALUES ('20000000-0000-4000-8000-000000000001', 'Test subject', 'diagnostic-test-subject');
INSERT INTO public.topics (id, subject_id, name, slug)
VALUES ('20000000-0000-4000-8000-000000000002',
        '20000000-0000-4000-8000-000000000001', 'Test topic', 'diagnostic-test-topic');

-- Use the real application admin privileges and RLS for editorial operations.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

INSERT INTO public.questions (id, topic_id, study_mode, learning_level, prompt, purpose)
VALUES
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002',
    'enem', 'basic', 'Practice', 'practice'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002',
    'enem', 'basic', 'Reserved A', 'diagnostic'),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002',
    'enem', 'basic', 'Reserved B', 'diagnostic'),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002',
    'concursos', 'basic', 'Other modality', 'diagnostic');

SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET status = 'published'
  WHERE id = '30000000-0000-4000-8000-000000000001'
$sql$, '23514');

UPDATE public.questions SET status = 'in_review'
WHERE topic_id = '20000000-0000-4000-8000-000000000002';
SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET status = 'published'
  WHERE id = '30000000-0000-4000-8000-000000000001'
$sql$, '23514');

INSERT INTO public.question_options (id, question_id, position, body)
VALUES
  ('40000000-0000-4000-8000-000000000011', '30000000-0000-4000-8000-000000000001', 1, 'P1'),
  ('40000000-0000-4000-8000-000000000012', '30000000-0000-4000-8000-000000000001', 2, 'P2'),
  ('40000000-0000-4000-8000-000000000021', '30000000-0000-4000-8000-000000000002', 1, 'A1'),
  ('40000000-0000-4000-8000-000000000022', '30000000-0000-4000-8000-000000000002', 2, 'A2'),
  ('40000000-0000-4000-8000-000000000031', '30000000-0000-4000-8000-000000000003', 1, 'B1'),
  ('40000000-0000-4000-8000-000000000032', '30000000-0000-4000-8000-000000000003', 2, 'B2'),
  ('40000000-0000-4000-8000-000000000041', '30000000-0000-4000-8000-000000000004', 1, 'C1'),
  ('40000000-0000-4000-8000-000000000042', '30000000-0000-4000-8000-000000000004', 2, 'C2');

SELECT private.diagnostic_test_error($sql$
  INSERT INTO public.question_answer_keys VALUES
    ('30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000021', 'Wrong parent')
$sql$, '23503');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET status = 'published'
  WHERE id = '30000000-0000-4000-8000-000000000001'
$sql$, '23514');

INSERT INTO public.question_answer_keys VALUES
  ('30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000011', ''),
  ('30000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000021', 'Reserved explanation A'),
  ('30000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000031', 'Reserved explanation B'),
  ('30000000-0000-4000-8000-000000000004', '40000000-0000-4000-8000-000000000041', 'Reserved explanation C');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET status = 'published'
  WHERE id = '30000000-0000-4000-8000-000000000001'
$sql$, '23514');
UPDATE public.question_answer_keys SET explanation = 'Practice explanation'
WHERE question_id = '30000000-0000-4000-8000-000000000001';
SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET status = 'published', prompt = 'Changed during approval'
  WHERE id = '30000000-0000-4000-8000-000000000001'
$sql$, '23514');

INSERT INTO public.questions (id, topic_id, study_mode, learning_level, prompt)
VALUES ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000002',
  'enem', 'basic', 'Unused draft');
INSERT INTO public.question_options (id, question_id, position, body)
VALUES ('40000000-0000-4000-8000-000000000051', '30000000-0000-4000-8000-000000000005', 1, 'Option');
INSERT INTO public.question_answer_keys VALUES
  ('30000000-0000-4000-8000-000000000005', '40000000-0000-4000-8000-000000000051', 'Draft key');
DELETE FROM public.questions WHERE id = '30000000-0000-4000-8000-000000000005';
SELECT private.diagnostic_test_check(
  NOT EXISTS (SELECT 1 FROM public.question_options WHERE id = '40000000-0000-4000-8000-000000000051')
  AND NOT EXISTS (SELECT 1 FROM public.question_answer_keys WHERE question_id = '30000000-0000-4000-8000-000000000005'),
  'removing an unused draft cascades through options and the key');

DELETE FROM public.question_options WHERE id = '40000000-0000-4000-8000-000000000012';
SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET status = 'published'
  WHERE id = '30000000-0000-4000-8000-000000000001'
$sql$, '23514');
INSERT INTO public.question_options (id, question_id, position, body)
VALUES ('40000000-0000-4000-8000-000000000012', '30000000-0000-4000-8000-000000000001', 2, 'P2');
UPDATE public.questions SET status = 'published'
WHERE topic_id = '20000000-0000-4000-8000-000000000002';

SELECT private.diagnostic_test_check(
  (SELECT count(*) = 4 AND bool_and(
     audit.created_by IS NOT DISTINCT FROM auth.uid()
     AND audit.reviewed_by IS NOT DISTINCT FROM auth.uid() AND q.published_at IS NOT NULL)
   FROM public.questions AS q CROSS JOIN LATERAL public.get_catalog_audit('question', q.id) AS audit
   WHERE q.topic_id = '20000000-0000-4000-8000-000000000002'),
  'publication logs the reviewing administrator');
SELECT private.diagnostic_test_error($sql$
  DELETE FROM public.question_options WHERE id = '40000000-0000-4000-8000-000000000011'
$sql$, '23514');
SELECT private.diagnostic_test_error($sql$
  DELETE FROM public.question_answer_keys WHERE question_id = '30000000-0000-4000-8000-000000000002'
$sql$, '23514');

SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET purpose = 'practice'
  WHERE id = '30000000-0000-4000-8000-000000000002'
$sql$, '42501');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET reviewed_by = NULL
  WHERE id = '30000000-0000-4000-8000-000000000002'
$sql$, '42501');

RESET ROLE;
SET LOCAL ROLE service_role;
SELECT private.diagnostic_test_error($sql$
  SELECT public.start_diagnostic('10000000-0000-4000-8000-000000000002', 'enem', ARRAY[]::uuid[])
$sql$, '22023');
SELECT private.diagnostic_test_error($sql$
  SELECT public.start_diagnostic('10000000-0000-4000-8000-000000000002', 'enem',
    ARRAY['30000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002']::uuid[])
$sql$, '22023');
SELECT private.diagnostic_test_error($sql$
  SELECT public.start_diagnostic('10000000-0000-4000-8000-000000000002', 'enem',
    ARRAY['30000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000004']::uuid[])
$sql$, '22023');
SELECT private.diagnostic_test_error($sql$
  SELECT public.start_diagnostic('10000000-0000-4000-8000-000000000002', 'enem',
    ARRAY['30000000-0000-4000-8000-000000000001']::uuid[])
$sql$, '22023');

RESET ROLE;
SELECT private.diagnostic_test_check(
  (SELECT sealed_at IS NULL FROM public.questions WHERE id = '30000000-0000-4000-8000-000000000002'),
  'failed mixed-modality assignment rolls back an earlier seal');

SET LOCAL ROLE service_role;
SELECT set_config('lumina_test.diagnostic', public.start_diagnostic(
  '10000000-0000-4000-8000-000000000002', 'enem',
  ARRAY['30000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002']::uuid[]
)::text, true);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

SELECT private.diagnostic_test_error($sql$
  INSERT INTO public.diagnostics (student_id, study_mode) VALUES (auth.uid(), 'enem')
$sql$, '42501');
SELECT private.diagnostic_test_error($sql$
  SELECT public.start_diagnostic(auth.uid(), 'enem', ARRAY['30000000-0000-4000-8000-000000000002']::uuid[])
$sql$, '42501');
SELECT private.diagnostic_test_error('UPDATE public.diagnostics SET status = ''completed''', '42501');
SELECT private.diagnostic_test_error($sql$
  INSERT INTO public.question_attempts (student_id, question_id, selected_option_id, is_correct)
  VALUES (auth.uid(), '30000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000021', true)
$sql$, '42501');
SELECT private.diagnostic_test_error('SELECT * FROM private.diagnostic_questions', '42501');
SELECT private.diagnostic_test_error('SELECT * FROM private.diagnostic_answers', '42501');
SELECT private.diagnostic_test_error('SELECT * FROM private.diagnostic_results', '42501');
SELECT private.diagnostic_test_error('SELECT created_by FROM public.questions', '42501');
SELECT private.diagnostic_test_error('SELECT id FROM public.questions ORDER BY reviewed_by', '42501');
SELECT private.diagnostic_test_error('SELECT * FROM public.questions', '42501');
SELECT private.diagnostic_test_error($sql$
  SELECT * FROM public.get_catalog_audit('question', '30000000-0000-4000-8000-000000000001')
$sql$, '42501');

SELECT private.diagnostic_test_check(
  (SELECT count(*) = 1 FROM public.questions WHERE topic_id = '20000000-0000-4000-8000-000000000002')
  AND (SELECT count(*) = 0 FROM public.question_answer_keys)
  AND (SELECT count(*) = 0 FROM public.question_options WHERE question_id = '30000000-0000-4000-8000-000000000002'),
  'direct reads expose practice catalog only');
SELECT private.diagnostic_test_check(
  (SELECT count(*) = 4
      AND count(*) FILTER (WHERE question_position = 1 AND prompt = 'Reserved B') = 2
      AND bool_and(selected_option_id IS NULL)
   FROM public.get_diagnostic_questions(current_setting('lumina_test.diagnostic')::uuid)),
  'owner sees ordered assigned prompts, options and an empty receipt');
SELECT private.diagnostic_test_error($sql$
  SELECT * FROM public.submit_question_answer(
    '30000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000021')
$sql$, '22023');
SELECT private.diagnostic_test_check(
  (SELECT is_correct AND explanation = 'Practice explanation' FROM public.submit_question_answer(
    '30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000011')),
  'practice correct feedback is immediate');
SELECT private.diagnostic_test_check(
  (SELECT NOT is_correct AND explanation = 'Practice explanation' FROM public.submit_question_answer(
    '30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000012')),
  'practice incorrect feedback is immediate');

SELECT private.diagnostic_test_error($sql$
  SELECT public.complete_diagnostic(current_setting('lumina_test.diagnostic')::uuid)
$sql$, '23514');
SELECT private.diagnostic_test_error($sql$
  SELECT public.submit_diagnostic_answer(current_setting('lumina_test.diagnostic')::uuid,
    '30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000011')
$sql$, '22023');
SELECT private.diagnostic_test_error($sql$
  SELECT public.submit_diagnostic_answer(current_setting('lumina_test.diagnostic')::uuid,
    '30000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000031')
$sql$, '22023');

SELECT public.submit_diagnostic_answer(current_setting('lumina_test.diagnostic')::uuid,
  '30000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000021');
SELECT private.diagnostic_test_error($sql$
  SELECT public.submit_diagnostic_answer(current_setting('lumina_test.diagnostic')::uuid,
    '30000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000022')
$sql$, '23505');
SELECT private.diagnostic_test_error($sql$
  SELECT public.complete_diagnostic(current_setting('lumina_test.diagnostic')::uuid)
$sql$, '23514');
SELECT private.diagnostic_test_check(
  (SELECT count(*) = 2 FROM public.question_attempts)
  AND (SELECT count(*) = 2 FROM public.get_diagnostic_questions(current_setting('lumina_test.diagnostic')::uuid)
       WHERE selected_option_id = '40000000-0000-4000-8000-000000000021'),
  'receipt stays separate from practice history and duplicate leaves the original answer intact');

SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
SELECT private.diagnostic_test_check(
  (SELECT count(*) = 0 FROM public.diagnostics)
  AND (SELECT count(*) = 0 FROM public.get_diagnostic_questions(current_setting('lumina_test.diagnostic')::uuid))
  AND (SELECT count(*) = 0 FROM public.question_attempts),
  'second student cannot read the owner data');
SELECT private.diagnostic_test_error($sql$
  SELECT public.submit_diagnostic_answer(current_setting('lumina_test.diagnostic')::uuid,
    '30000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000031')
$sql$, '42501');
SELECT private.diagnostic_test_error($sql$
  SELECT public.complete_diagnostic(current_setting('lumina_test.diagnostic')::uuid)
$sql$, '42501');

-- Withdrawal preserves the approved content and does not interrupt an existing assignment.
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
UPDATE public.questions SET status = 'draft' WHERE id = '30000000-0000-4000-8000-000000000003';
SELECT private.diagnostic_test_error($sql$
  UPDATE public.question_answer_keys SET explanation = 'Unexpected edit'
  WHERE question_id = '30000000-0000-4000-8000-000000000003'
$sql$, '23514');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.questions SET study_mode = 'concursos'
  WHERE id = '30000000-0000-4000-8000-000000000003'
$sql$, '23514');

SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
SELECT public.submit_diagnostic_answer(current_setting('lumina_test.diagnostic')::uuid,
  '30000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000032');
SELECT public.complete_diagnostic(current_setting('lumina_test.diagnostic')::uuid);
SELECT private.diagnostic_test_check(
  (SELECT status = 'completed' AND completed_at IS NOT NULL FROM public.diagnostics
   WHERE id = current_setting('lumina_test.diagnostic')::uuid)
  AND (SELECT count(*) = 0 FROM public.get_diagnostic_questions(current_setting('lumina_test.diagnostic')::uuid)),
  'student sees completion with no score or correction');
SELECT private.diagnostic_test_error($sql$
  SELECT public.submit_diagnostic_answer(current_setting('lumina_test.diagnostic')::uuid,
    '30000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000031')
$sql$, '42501');
SELECT private.diagnostic_test_error('SELECT * FROM private.diagnostic_results', '42501');

RESET ROLE;
SELECT private.diagnostic_test_check(
  (SELECT question_count = 2 AND correct_count = 1 FROM private.diagnostic_results
   WHERE diagnostic_id = current_setting('lumina_test.diagnostic')::uuid),
  'the persisted result matches one correct answer out of two');
SELECT private.diagnostic_test_check(
  NOT has_function_privilege('anon', 'public.get_diagnostic_questions(uuid)', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'public.submit_question_answer(uuid,uuid)', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'public.submit_diagnostic_answer(uuid,uuid,uuid)', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'public.complete_diagnostic(uuid)', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'public.start_diagnostic(uuid,public.study_mode,uuid[])', 'EXECUTE')
  AND NOT has_table_privilege('anon', 'public.diagnostics', 'SELECT')
  AND NOT has_table_privilege('service_role', 'private.diagnostic_answers', 'INSERT'),
  'effective ACLs preserve anonymous denial and server-only assignment');
SELECT private.diagnostic_test_check(
  NOT has_column_privilege('authenticated', 'public.profiles', 'created_at', 'INSERT')
  AND NOT has_column_privilege('authenticated', 'public.profiles', 'created_at', 'UPDATE')
  AND NOT has_function_privilege('anon', 'public.get_catalog_audit(text,uuid)', 'EXECUTE')
  AND NOT has_function_privilege('service_role', 'public.get_catalog_audit(text,uuid)', 'EXECUTE')
  AND NOT EXISTS (
    SELECT 1 FROM (VALUES ('public.contents'), ('public.questions')) AS catalog(table_name)
    CROSS JOIN (VALUES ('created_by'), ('reviewed_by')) AS metadata(column_name)
    CROSS JOIN (VALUES ('anon'), ('authenticated'), ('service_role')) AS client(role_name)
    WHERE has_column_privilege(client.role_name::name, catalog.table_name,
                               metadata.column_name, 'SELECT')),
  'effective ACLs deny profile timestamp writes and direct access to editorial identities');

-- Cross-domain regression fixtures run in the same transaction as the diagnostic tests.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

INSERT INTO public.subjects (id, name, slug)
VALUES ('20000000-0000-4000-8000-000000000003', 'Second subject', 'consolidation-second-subject');
INSERT INTO public.topics (id, subject_id, name, slug) VALUES
  ('20000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', 'Sibling', 'sibling'),
  ('20000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000003', 'Other subject', 'other');

SELECT private.diagnostic_test_error($sql$
  INSERT INTO public.contents (topic_id, study_mode, content_kind, learning_level, title, slug, body, status)
  VALUES ('20000000-0000-4000-8000-000000000002', 'enem', 'lesson', 'basic', 'Bypass', 'bypass', 'Body', 'published')
$sql$, '23514');

INSERT INTO public.contents (id, topic_id, study_mode, content_kind, learning_level, title, slug, body) VALUES
  ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'enem',
    'lesson', 'basic', 'ENEM content', 'consolidation-enem', 'Body'),
  ('50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'concursos',
    'lesson', 'basic', 'Other mode', 'consolidation-concursos', 'Body'),
  ('50000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002', 'enem',
    'lesson', 'basic', 'Draft', 'consolidation-draft', 'Body');

SELECT private.diagnostic_test_error($sql$
  UPDATE public.contents SET status = 'published'
  WHERE id = '50000000-0000-4000-8000-000000000001'
$sql$, '23514');
UPDATE public.contents SET status = 'in_review'
WHERE id IN ('50000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.contents SET status = 'published', body = 'Changed during approval'
  WHERE id = '50000000-0000-4000-8000-000000000001'
$sql$, '23514');
UPDATE public.contents SET status = 'published'
WHERE id IN ('50000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002');
SELECT private.diagnostic_test_check(
  (SELECT audit.created_by = auth.uid() AND audit.reviewed_by = auth.uid() AND c.published_at IS NOT NULL
   FROM public.contents AS c CROSS JOIN LATERAL public.get_catalog_audit('content', c.id) AS audit
   WHERE c.id = '50000000-0000-4000-8000-000000000001'),
  'content approval records the actual reviewer and server timestamp');
SELECT private.diagnostic_test_check(
  (SELECT created_by = auth.uid() AND reviewed_by IS NULL
   FROM public.get_catalog_audit('content', '50000000-0000-4000-8000-000000000003')),
  'administrators can audit drafts without inventing a reviewer');
SELECT private.diagnostic_test_error('SELECT reviewed_by FROM public.contents', '42501');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.contents SET published_at = now()
  WHERE id = '50000000-0000-4000-8000-000000000001'
$sql$, '42501');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.contents SET body = 'Changed after approval'
  WHERE id = '50000000-0000-4000-8000-000000000001'
$sql$, '23514');

SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

SELECT private.diagnostic_test_check(
  (SELECT count(*) = 2 AND bool_and(status = 'published') FROM public.contents),
  'students can read published content without editorial identities');
SELECT private.diagnostic_test_error('SELECT reviewed_by FROM public.contents', '42501');
SELECT private.diagnostic_test_error('SELECT id FROM public.contents WHERE created_by IS NOT NULL', '42501');
SELECT private.diagnostic_test_error($sql$
  SELECT * FROM public.get_catalog_audit('content', '50000000-0000-4000-8000-000000000001')
$sql$, '42501');

INSERT INTO public.study_plans (id, student_id, study_mode, title, start_date) VALUES
  ('60000000-0000-4000-8000-000000000001', auth.uid(), 'enem', 'Plan with content', current_date),
  ('60000000-0000-4000-8000-000000000002', auth.uid(), 'enem', 'Plan without content', current_date);
INSERT INTO public.learning_paths (id, student_id, study_mode, title)
VALUES ('60000000-0000-4000-8000-000000000003', auth.uid(), 'enem', 'Path');

INSERT INTO public.study_plan_items
  (id, plan_id, student_id, subject_id, content_id, scheduled_at, estimated_minutes)
VALUES
  ('70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', auth.uid(),
    '20000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', now(), 30),
  ('70000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000002', auth.uid(),
    '20000000-0000-4000-8000-000000000001', NULL, now(), 30);
INSERT INTO public.learning_path_items (id, path_id, student_id, topic_id, content_id, position)
VALUES ('70000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000003', auth.uid(),
  '20000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000001', 1);

SELECT private.diagnostic_test_check(
  (SELECT study_mode = 'enem' AND topic_id = '20000000-0000-4000-8000-000000000002'
   FROM public.study_plan_items WHERE id = '70000000-0000-4000-8000-000000000001'),
  'plan derives its mode and topic when the student only supplies content');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.study_plan_items SET subject_id = '20000000-0000-4000-8000-000000000003'
  WHERE id = '70000000-0000-4000-8000-000000000001'
$sql$, '23503');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.study_plan_items SET topic_id = '20000000-0000-4000-8000-000000000004'
  WHERE id = '70000000-0000-4000-8000-000000000001'
$sql$, '23503');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.study_plan_items SET content_id = '50000000-0000-4000-8000-000000000002'
  WHERE id = '70000000-0000-4000-8000-000000000001'
$sql$, '23503');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.study_plan_items SET content_id = '50000000-0000-4000-8000-000000000003'
  WHERE id = '70000000-0000-4000-8000-000000000001'
$sql$, '23503');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.study_plan_items SET study_mode = 'concursos'
  WHERE id = '70000000-0000-4000-8000-000000000001'
$sql$, '42501');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.learning_path_items SET content_id = '50000000-0000-4000-8000-000000000002'
  WHERE id = '70000000-0000-4000-8000-000000000003'
$sql$, '23503');
SELECT private.diagnostic_test_error($sql$
  UPDATE public.study_plans SET study_mode = 'concursos'
  WHERE id = '60000000-0000-4000-8000-000000000001'
$sql$, '23503');
UPDATE public.study_plans SET study_mode = 'concursos' WHERE id = '60000000-0000-4000-8000-000000000002';
SELECT private.diagnostic_test_check(
  (SELECT study_mode = 'concursos' FROM public.study_plan_items
   WHERE id = '70000000-0000-4000-8000-000000000002'),
  'changing a plan mode cascades when the item has no incompatible content');

SELECT private.diagnostic_test_error($sql$
  SELECT public.start_study_session('20000000-0000-4000-8000-000000000005', '70000000-0000-4000-8000-000000000002')
$sql$, '22023');
SELECT set_config('lumina_test.item_session', public.start_study_session(
  p_plan_item_id => '70000000-0000-4000-8000-000000000001')::text, true);
SELECT public.finish_study_session(current_setting('lumina_test.item_session')::uuid);
DELETE FROM public.study_plan_items WHERE id = '70000000-0000-4000-8000-000000000001';

SELECT set_config('lumina_test.plan_session', public.start_study_session(
  '20000000-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000002')::text, true);
DELETE FROM public.study_plans WHERE id = '60000000-0000-4000-8000-000000000002';

SELECT private.diagnostic_test_check(
  (SELECT count(*) = 2 AND bool_and(plan_item_id IS NULL AND student_id = auth.uid()
                                   AND topic_id = '20000000-0000-4000-8000-000000000002')
   FROM public.study_sessions WHERE id IN (current_setting('lumina_test.item_session')::uuid,
                                            current_setting('lumina_test.plan_session')::uuid))
  AND (SELECT ended_at > started_at FROM public.study_sessions
       WHERE id = current_setting('lumina_test.item_session')::uuid),
  'deleting an item or its plan clears only the session link and preserves the history');

SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
SELECT private.diagnostic_test_check(
  (SELECT count(*) = 0 FROM public.study_sessions
   WHERE id IN (current_setting('lumina_test.item_session')::uuid, current_setting('lumina_test.plan_session')::uuid)),
  'another student cannot see detached sessions');
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true),
       set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

INSERT INTO public.essays (id, student_id, title)
VALUES ('80000000-0000-4000-8000-000000000001', auth.uid(), 'Test essay');
INSERT INTO public.essay_versions (id, essay_id, version_number, body)
VALUES ('80000000-0000-4000-8000-000000000002', '80000000-0000-4000-8000-000000000001', 1, 'Text');

SELECT private.diagnostic_test_error($sql$
  DELETE FROM public.essay_versions WHERE id = '80000000-0000-4000-8000-000000000002'
$sql$, '42501');

RESET ROLE;
INSERT INTO public.essay_reviews (id, version_id, review_type)
VALUES ('80000000-0000-4000-8000-000000000003', '80000000-0000-4000-8000-000000000002', 'automated_estimate');
INSERT INTO public.essay_competency_feedback (review_id, competency, feedback)
VALUES ('80000000-0000-4000-8000-000000000003', 1, 'Feedback');
SET LOCAL ROLE authenticated;
DELETE FROM public.essays WHERE id = '80000000-0000-4000-8000-000000000001';
RESET ROLE;
SELECT private.diagnostic_test_check(
  NOT EXISTS (SELECT 1 FROM public.essay_versions WHERE id = '80000000-0000-4000-8000-000000000002')
  AND NOT EXISTS (SELECT 1 FROM public.essay_reviews WHERE id = '80000000-0000-4000-8000-000000000003')
  AND NOT EXISTS (SELECT 1 FROM public.essay_competency_feedback WHERE review_id = '80000000-0000-4000-8000-000000000003'),
  'deleting the essay cascades through its full history');

SELECT private.diagnostic_test_check(
  NOT pg_has_role('authenticated', 'service_role', 'MEMBER')
  AND NOT pg_has_role('anon', 'authenticated', 'MEMBER')
  AND NOT pg_has_role('anon', 'service_role', 'MEMBER')
  AND NOT has_schema_privilege('anon', 'private', 'USAGE')
  AND NOT has_function_privilege('service_role', 'public.start_study_session(uuid,uuid)', 'EXECUTE'),
  'expected role separation and execute ACLs remain effective');
WITH expected_tables(name) AS (VALUES
  ('public.profiles'), ('public.user_roles'), ('public.subjects'), ('public.topics'), ('public.contents'),
  ('public.questions'), ('public.question_options'), ('public.question_answer_keys'),
  ('public.diagnostics'), ('public.question_attempts'), ('private.diagnostic_questions'),
  ('private.diagnostic_answers'), ('private.diagnostic_results'), ('public.learning_paths'),
  ('public.learning_path_items'), ('public.study_plans'), ('public.study_plan_items'), ('public.study_sessions'),
  ('public.essays'), ('public.essay_versions'), ('public.essay_reviews'), ('public.essay_competency_feedback')
)
SELECT private.diagnostic_test_check(
  (SELECT count(*) = 22 AND bool_and(relation.relrowsecurity AND relation.relforcerowsecurity
      AND NOT has_table_privilege('anon', relation.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
      AND NOT has_table_privilege('service_role', relation.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
      AND NOT has_any_column_privilege('anon', relation.oid, 'SELECT,INSERT,UPDATE,REFERENCES')
      AND NOT has_any_column_privilege('service_role', relation.oid, 'SELECT,INSERT,UPDATE,REFERENCES'))
   FROM expected_tables AS expected
   JOIN pg_catalog.pg_class AS relation ON relation.oid = to_regclass(expected.name)),
  'all application tables force RLS and exclude implicit client/service grants');
ROLLBACK;

-- Concurrency checks require fresh diagnostics in a committed, disposable fixture
-- comparable to the rows above and two psql sessions as the owner student.
-- Set the isolation level before the first statement in each transaction.
--
-- 1. Final submission first, READ COMMITTED:
--    A starts a transaction, submits the last unanswered item, keeps it open.
--    B requests completion and waits. Commit A, then B must finish successfully.
--    Repeat with ROLLBACK in A: B must reject completion with 23514.
-- 2. Completion first, READ COMMITTED:
--    A completes a fully answered diagnostic but holds the transaction open.
--    B submits an answer and waits. Commit A: B must receive 42501.
-- 3. Duplicate submissions:
--    A and B both submit the same item on a fresh diagnostic. Hold A open
--    until B waits, then commit A. B must receive 23505 and only A's answer remains.
-- 4. Stale snapshot, REPEATABLE READ:
--    B establishes a snapshot before A submits and commits the final answer.
--    B attempts completion and must receive 40001. A fresh transaction can complete.
-- 5. Editorial state, READ COMMITTED:
--    A removes the key of an in-review question but holds the transaction open.
--    B tries to publish as an administrator and waits. Commit A: B must receive 23514.
--    Reverse the order on a fresh valid question: while A is publishing, B's
--    edit must fail with 55P03. After A commits, the same edit must fail with 23514.
-- 6. Parent/child deletion, READ COMMITTED:
--    A locks a draft question for deletion, then B attempts a child mutation.
--    B must fail promptly with 55P03 and release its child lock. A can delete.
-- 7. Session start vs. item removal, READ COMMITTED:
--    A starts a session and keeps the transaction open. B deletes the item and
--    waits. After A commits, B deletes it and the session keeps its owner,
--    topic and timestamps with a null plan_item_id. End both transactions.
