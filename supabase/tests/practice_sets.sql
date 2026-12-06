-- Run as postgres on an isolated database with all migrations applied.
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO auth.users (id) VALUES
  ('21000000-0000-4000-8000-000000000001'), ('21000000-0000-4000-8000-000000000002');
INSERT INTO public.profiles (id, display_name) SELECT id, 'Estudante fictício' FROM auth.users
  WHERE id IN ('21000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000002');
INSERT INTO public.user_roles (user_id, role_name) VALUES ('21000000-0000-4000-8000-000000000001', 'admin');
SELECT set_config('request.jwt.claim.sub','21000000-0000-4000-8000-000000000001', true),
  set_config('request.jwt.claims','{"sub":"21000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
INSERT INTO public.subjects (id,name,slug) VALUES ('22000000-0000-4000-8000-000000000001','Disciplina fictícia','fixture-practice-set');
INSERT INTO public.topics (id,subject_id,name,slug)
  VALUES ('22000000-0000-4000-8000-000000000002','22000000-0000-4000-8000-000000000001','Assunto fictício','fixture');
INSERT INTO public.questions (id,topic_id,study_mode,learning_level,prompt,purpose) VALUES
  ('23000000-0000-4000-8000-000000000001','22000000-0000-4000-8000-000000000002','enem','basic','Questão fictícia','practice'),
  ('23000000-0000-4000-8000-000000000002','22000000-0000-4000-8000-000000000002','enem','basic','Questão reservada fictícia','diagnostic');
INSERT INTO public.question_options (id,question_id,position,body) VALUES
  ('24000000-0000-4000-8000-000000000001','23000000-0000-4000-8000-000000000001',1,'Uma'),
  ('24000000-0000-4000-8000-000000000002','23000000-0000-4000-8000-000000000001',2,'Duas'),
  ('24000000-0000-4000-8000-000000000003','23000000-0000-4000-8000-000000000002',1,'Uma'),
  ('24000000-0000-4000-8000-000000000004','23000000-0000-4000-8000-000000000002',2,'Duas');
INSERT INTO public.question_answer_keys (question_id,correct_option_id,explanation) VALUES
  ('23000000-0000-4000-8000-000000000001','24000000-0000-4000-8000-000000000001','Explicação fictícia'),
  ('23000000-0000-4000-8000-000000000002','24000000-0000-4000-8000-000000000003','Explicação reservada fictícia');
UPDATE public.questions SET status='in_review' WHERE id IN ('23000000-0000-4000-8000-000000000001','23000000-0000-4000-8000-000000000002');
UPDATE public.questions SET status='published' WHERE id IN ('23000000-0000-4000-8000-000000000001','23000000-0000-4000-8000-000000000002');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','21000000-0000-4000-8000-000000000002', true),
  set_config('request.jwt.claims','{"sub":"21000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
DO $test$
DECLARE
  run uuid := '25000000-0000-4000-8000-000000000001';
  other_run uuid := '25000000-0000-4000-8000-000000000002';
  valid jsonb := '{"question_id":"23000000-0000-4000-8000-000000000001","option_id":"24000000-0000-4000-8000-000000000001"}';
  reserved jsonb := '{"question_id":"23000000-0000-4000-8000-000000000002","option_id":"24000000-0000-4000-8000-000000000003"}';
  score integer;
BEGIN
  SELECT correct_count INTO score FROM public.complete_practice_set(run,'enem',jsonb_build_array(valid));
  IF score IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'Falha na pontuação'; END IF;
  PERFORM public.complete_practice_set(run,'enem',jsonb_build_array(valid));
  BEGIN
    PERFORM public.complete_practice_set(other_run,'enem',jsonb_build_array(valid,reserved));
    RAISE EXCEPTION 'Questão reservada aceita';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL; END;
  BEGIN
    PERFORM public.complete_practice_set(other_run,'enem',jsonb_build_array(valid,valid));
    RAISE EXCEPTION 'Questão duplicada aceita';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL; END;
  BEGIN
    PERFORM public.complete_practice_set(other_run,'concursos',jsonb_build_array(valid));
    RAISE EXCEPTION 'Modalidade divergente aceita';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL; END;
  IF (SELECT count(*) FROM public.question_attempts) <> 1 OR (SELECT count(id) FROM public.practice_sets) <> 1 THEN
    RAISE EXCEPTION 'Envio repetido ou parcialmente aplicado';
  END IF;
  IF has_column_privilege(current_user,'public.practice_sets','submitted_answers','SELECT')
    OR has_table_privilege(current_user,'public.practice_sets','INSERT') THEN
    RAISE EXCEPTION 'Histórico bruto ou escrita direta expostos';
  END IF;
END;
$test$;
SELECT set_config('request.jwt.claim.sub','21000000-0000-4000-8000-000000000001', true),
  set_config('request.jwt.claims','{"sub":"21000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
DO $test$
BEGIN
  IF (SELECT count(id) FROM public.practice_sets) <> 0 THEN RAISE EXCEPTION 'Histórico visível por outra conta'; END IF;
END;
$test$;
ROLLBACK;
