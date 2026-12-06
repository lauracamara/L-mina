-- Practice sets use published practice questions only. Formal assessments remain separate.
CREATE TABLE public.practice_sets (
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  id uuid NOT NULL,
  study_mode public.study_mode NOT NULL,
  submitted_answers jsonb NOT NULL,
  question_count integer NOT NULL CHECK (question_count BETWEEN 1 AND 40),
  correct_count integer NOT NULL CHECK (correct_count BETWEEN 0 AND question_count),
  submitted_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  PRIMARY KEY (student_id, id)
);

ALTER TABLE public.practice_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_sets FORCE ROW LEVEL SECURITY;
CREATE POLICY practice_sets_read_own ON public.practice_sets FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()));
REVOKE ALL ON public.practice_sets FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT (student_id, id, study_mode, question_count, correct_count, submitted_at)
  ON public.practice_sets TO authenticated;

CREATE FUNCTION public.complete_practice_set(
  p_id uuid,
  p_study_mode public.study_mode,
  p_answers jsonb
)
RETURNS TABLE (question_count integer, correct_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user uuid := (SELECT auth.uid());
  v_answers integer;
  v_distinct integer;
  v_correct integer := 0;
  v_answer record;
  v_existing public.practice_sets%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.' USING ERRCODE = '42501';
  END IF;
  IF p_id IS NULL OR p_study_mode IS NULL OR jsonb_typeof(p_answers) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Respostas inválidas.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(p_answers) NOT BETWEEN 1 AND 40 OR octet_length(p_answers::text) > 12000 THEN
    RAISE EXCEPTION 'Quantidade de respostas inválida.' USING ERRCODE = '22023';
  END IF;
  SELECT count(*), count(DISTINCT answer.question_id) INTO v_answers, v_distinct
  FROM jsonb_to_recordset(p_answers) AS answer(question_id uuid, option_id uuid)
  WHERE answer.option_id IS NOT NULL;
  IF v_answers <> jsonb_array_length(p_answers) OR v_distinct <> v_answers THEN
    RAISE EXCEPTION 'Respostas ausentes ou duplicadas.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.practice_sets (student_id, id, study_mode, submitted_answers, question_count, correct_count)
  VALUES (v_user, p_id, p_study_mode, p_answers, v_answers, 0)
  ON CONFLICT (student_id, id) DO NOTHING;
  IF NOT FOUND THEN
    SELECT entry.* INTO v_existing FROM public.practice_sets AS entry WHERE entry.student_id = v_user AND entry.id = p_id;
    IF NOT FOUND OR v_existing.study_mode IS DISTINCT FROM p_study_mode OR v_existing.submitted_answers IS DISTINCT FROM p_answers THEN
      RAISE EXCEPTION 'Identificador já utilizado para outro conjunto.' USING ERRCODE = '22023';
    END IF;
    RETURN QUERY SELECT v_existing.question_count, v_existing.correct_count;
    RETURN;
  END IF;

  FOR v_answer IN
    SELECT answer.question_id, answer.option_id
    FROM jsonb_to_recordset(p_answers) AS answer(question_id uuid, option_id uuid)
    ORDER BY answer.question_id
  LOOP
    PERFORM 1 FROM public.questions AS question
    WHERE question.id = v_answer.question_id AND question.study_mode = p_study_mode
      AND question.status = 'published' AND question.purpose = 'practice'
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Questão indisponível para esta prática.' USING ERRCODE = '22023';
    END IF;
    SELECT v_correct + grade.is_correct::integer INTO v_correct
    FROM public.submit_question_answer(v_answer.question_id, v_answer.option_id) AS grade;
  END LOOP;

  UPDATE public.practice_sets AS entry SET correct_count = v_correct WHERE entry.student_id = v_user AND entry.id = p_id;
  RETURN QUERY SELECT v_answers, v_correct;
END;
$function$;

ALTER FUNCTION public.complete_practice_set(uuid, public.study_mode, jsonb) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.complete_practice_set(uuid, public.study_mode, jsonb)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.complete_practice_set(uuid, public.study_mode, jsonb) TO authenticated;
