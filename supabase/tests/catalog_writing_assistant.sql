\set ON_ERROR_STOP on
BEGIN;
INSERT INTO auth.users (id) VALUES
 ('51000000-0000-4000-8000-000000000001'), ('51000000-0000-4000-8000-000000000002');
INSERT INTO public.profiles (id,display_name) VALUES
 ('51000000-0000-4000-8000-000000000001','Conta fictícia A'), ('51000000-0000-4000-8000-000000000002','Conta fictícia B');
INSERT INTO public.user_roles (user_id,role_name) VALUES ('51000000-0000-4000-8000-000000000001','admin');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','51000000-0000-4000-8000-000000000001',true),
       set_config('request.jwt.claims','{"sub":"51000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
INSERT INTO public.exam_notices (id,title,institution,board,position,summary)
 VALUES ('52000000-0000-4000-8000-000000000001','Edital fictício','Instituição fictícia','Banca fictícia','Analista','Resumo fictício');
INSERT INTO public.essay_themes (study_mode,title,guidance) VALUES ('enem','Tema fictício','Orientação fictícia');
INSERT INTO public.essays (id,student_id,title)
 VALUES ('52000000-0000-4000-8000-000000000002','51000000-0000-4000-8000-000000000001','Redação fictícia');
INSERT INTO public.essay_versions (id,essay_id,version_number,body)
 VALUES ('52000000-0000-4000-8000-000000000003','52000000-0000-4000-8000-000000000002',1,'Texto inteiramente fictício.');
INSERT INTO public.essay_submissions (version_id) VALUES ('52000000-0000-4000-8000-000000000003');
INSERT INTO public.subjects (id,name,slug) VALUES ('52000000-0000-4000-8000-000000000004','Teste integrado','fixture-integration');
INSERT INTO public.topics (id,subject_id,name,slug)
 VALUES ('52000000-0000-4000-8000-000000000005','52000000-0000-4000-8000-000000000004','Assunto teste','fixture-integrated');
INSERT INTO public.exam_notice_topics (notice_id,topic_id)
 VALUES ('52000000-0000-4000-8000-000000000001','52000000-0000-4000-8000-000000000005');
DO $test$
BEGIN
  BEGIN
    UPDATE public.exam_notices SET status='published' WHERE id='52000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'Publicação sem revisão';
  EXCEPTION WHEN check_violation THEN NULL; END;
END;
$test$;
UPDATE public.exam_notices SET status='in_review' WHERE id='52000000-0000-4000-8000-000000000001';
UPDATE public.exam_notices SET status='published' WHERE id='52000000-0000-4000-8000-000000000001';
DO $test$
BEGIN
  BEGIN
    DELETE FROM public.exam_notice_topics WHERE notice_id='52000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'Alterou conteúdo de edital publicado';
  EXCEPTION WHEN check_violation THEN NULL; END;
END;
$test$;
SELECT set_config('request.jwt.claim.sub','51000000-0000-4000-8000-000000000002',true),
       set_config('request.jwt.claims','{"sub":"51000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
DO $test$
BEGIN
  IF (SELECT count(*) FROM public.exam_notice_topics WHERE notice_id='52000000-0000-4000-8000-000000000001') <> 1
    OR EXISTS (SELECT 1 FROM public.essay_themes WHERE title='Tema fictício')
    OR EXISTS (SELECT 1 FROM public.essay_submissions WHERE version_id='52000000-0000-4000-8000-000000000003')
    OR EXISTS (SELECT 1 FROM public.learning_mastery('enem')) THEN
    RAISE EXCEPTION 'Visibilidade indevida ou dados publicados ausentes';
  END IF;
  BEGIN
    INSERT INTO public.essay_submissions (version_id) VALUES ('52000000-0000-4000-8000-000000000003');
    RAISE EXCEPTION 'Envio de outra conta permitido';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF has_function_privilege(current_user,'public.reserve_assistant_request(uuid,integer,integer)','EXECUTE') THEN
    RAISE EXCEPTION 'Reserva direta de cota permitida';
  END IF;
  BEGIN
    PERFORM public.assign_initial_diagnostic('51000000-0000-4000-8000-000000000002','enem',ARRAY[]::uuid[]);
    RAISE EXCEPTION 'Estudante pôde atribuir diagnóstico';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END;
$test$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','51000000-0000-4000-8000-000000000001',true),
       set_config('request.jwt.claims','{"sub":"51000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
INSERT INTO public.learning_policies (study_mode,min_distinct_questions,min_correct_percent,review_after_days,enabled)
VALUES ('enem',6,80,7,true);
DO $test$
DECLARE
  question_id uuid;
  correct_id uuid;
BEGIN
  FOR n IN 1..6 LOOP
    INSERT INTO public.questions (topic_id,study_mode,learning_level,prompt)
    VALUES ('52000000-0000-4000-8000-000000000005','enem','basic','Questão fictícia do piloto ' || n)
    RETURNING id INTO question_id;
    INSERT INTO public.question_options (question_id,body,position)
    VALUES (question_id,'Alternativa correta',1) RETURNING id INTO correct_id;
    INSERT INTO public.question_options (question_id,body,position) VALUES (question_id,'Distrator',2);
    INSERT INTO public.question_answer_keys (question_id,correct_option_id,explanation)
    VALUES (question_id,correct_id,'Justificativa fictícia.');
    UPDATE public.questions AS question SET status='in_review' WHERE question.id=question_id;
    UPDATE public.questions AS question SET status='published' WHERE question.id=question_id;
  END LOOP;
END;
$test$;
RESET ROLE;
INSERT INTO public.question_attempts (student_id,question_id,selected_option_id,is_correct,answered_at)
SELECT '51000000-0000-4000-8000-000000000002', question.id, choice.id, true, '2026-12-01 12:00:00+00'
FROM public.questions AS question JOIN public.question_options AS choice ON choice.question_id=question.id
WHERE question.prompt LIKE 'Questão fictícia do piloto %' AND question.prompt NOT LIKE '% 6' AND choice.position=1;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','51000000-0000-4000-8000-000000000002',true),
       set_config('request.jwt.claims','{"sub":"51000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
DO $test$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.learning_mastery('enem') WHERE observed=5 AND correct=5 AND NOT demonstrated) THEN
    RAISE EXCEPTION 'O piloto exige seis questões distintas mesmo com aproveitamento integral';
  END IF;
END;
$test$;
RESET ROLE;
INSERT INTO public.question_attempts (student_id,question_id,selected_option_id,is_correct,answered_at)
SELECT '51000000-0000-4000-8000-000000000002', question.id, choice.id, false, '2026-12-02 23:30:00+00'
FROM public.questions AS question JOIN public.question_options AS choice ON choice.question_id=question.id
WHERE question.prompt='Questão fictícia do piloto 6' AND choice.position=2;
SET LOCAL ROLE authenticated;
DO $test$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.learning_mastery('enem')
    WHERE observed=6 AND correct=5 AND demonstrated AND review_due=DATE '2026-12-09')
    OR EXISTS (SELECT 1 FROM public.learning_mastery('concursos')) THEN
    RAISE EXCEPTION 'Critério de 80%%, revisão após sete dias ou isolamento por modalidade divergente';
  END IF;
END;
$test$;
RESET ROLE;
INSERT INTO public.question_attempts (student_id,question_id,selected_option_id,is_correct,answered_at)
SELECT '51000000-0000-4000-8000-000000000002', question.id, choice.id, false, '2026-12-03 00:15:00+00'
FROM public.questions AS question JOIN public.question_options AS choice ON choice.question_id=question.id
WHERE question.prompt='Questão fictícia do piloto 5' AND choice.position=2;
SET LOCAL ROLE authenticated;
DO $test$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.learning_mastery('enem') WHERE observed=6 AND correct=4 AND NOT demonstrated) THEN
    RAISE EXCEPTION 'Somente a última resposta válida deve contar para o domínio';
  END IF;
END;
$test$;
RESET ROLE;
SET LOCAL ROLE service_role;
DO $test$
BEGIN
  IF NOT public.reserve_assistant_request('51000000-0000-4000-8000-000000000001',1,2)
    OR public.reserve_assistant_request('51000000-0000-4000-8000-000000000001',1,2)
    OR NOT public.reserve_assistant_request('51000000-0000-4000-8000-000000000002',1,2)
    OR public.reserve_assistant_request('51000000-0000-4000-8000-000000000002',2,2) THEN
    RAISE EXCEPTION 'Cotas por conta ou global divergentes';
  END IF;
END;
$test$;
ROLLBACK;
