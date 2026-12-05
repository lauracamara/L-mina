-- Questions, private answer keys, diagnostic runs, and server-graded attempts.
CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES public.topics (id) ON DELETE RESTRICT,
  study_mode public.study_mode NOT NULL,
  learning_level public.learning_level NOT NULL,
  prompt text NOT NULL CHECK (btrim(prompt) <> ''),
  difficulty_label text,
  origin_type text NOT NULL DEFAULT 'original'
    CHECK (origin_type IN ('original', 'past_exam')),
  source_name text,
  source_year smallint,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'published')),
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  CONSTRAINT questions_published_at_check
    CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE public.question_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.questions (id) ON DELETE CASCADE,
  body text NOT NULL CHECK (btrim(body) <> ''),
  position smallint NOT NULL CHECK (position > 0),
  CONSTRAINT question_options_question_position_key UNIQUE (question_id, position),
  CONSTRAINT question_options_question_id_id_key UNIQUE (question_id, id)
);

CREATE TABLE public.question_answer_keys (
  question_id uuid PRIMARY KEY REFERENCES public.questions (id) ON DELETE CASCADE,
  correct_option_id uuid NOT NULL,
  explanation text,
  CONSTRAINT question_answer_keys_option_fkey
    FOREIGN KEY (question_id, correct_option_id)
    REFERENCES public.question_options (question_id, id)
    ON DELETE CASCADE
);

CREATE TABLE public.diagnostics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  study_mode public.study_mode NOT NULL,
  status text NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'cancelled')),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT diagnostics_completion_check
    CHECK ((status = 'completed') = (completed_at IS NOT NULL)),
  CONSTRAINT diagnostics_id_student_key UNIQUE (id, student_id)
);

CREATE TABLE public.question_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.questions (id) ON DELETE RESTRICT,
  selected_option_id uuid NOT NULL,
  diagnostic_id uuid,
  is_correct boolean NOT NULL,
  answered_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT question_attempts_selected_option_fkey
    FOREIGN KEY (question_id, selected_option_id)
    REFERENCES public.question_options (question_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT question_attempts_diagnostic_owner_fkey
    FOREIGN KEY (diagnostic_id, student_id)
    REFERENCES public.diagnostics (id, student_id)
    ON DELETE CASCADE
);

CREATE INDEX questions_topic_mode_status_idx
  ON public.questions (topic_id, study_mode, status, learning_level);
CREATE INDEX question_options_question_position_idx
  ON public.question_options (question_id, position);
CREATE INDEX diagnostics_student_started_idx
  ON public.diagnostics (student_id, started_at DESC);
CREATE INDEX question_attempts_student_answered_idx
  ON public.question_attempts (student_id, answered_at DESC);
CREATE INDEX question_attempts_student_errors_idx
  ON public.question_attempts (student_id, answered_at DESC)
  WHERE is_correct = false;
CREATE INDEX question_attempts_diagnostic_id_idx
  ON public.question_attempts (diagnostic_id);

ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options FORCE ROW LEVEL SECURITY;
ALTER TABLE public.question_answer_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_answer_keys FORCE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostics FORCE ROW LEVEL SECURITY;
ALTER TABLE public.question_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_attempts FORCE ROW LEVEL SECURITY;

CREATE POLICY questions_read_published
  ON public.questions
  FOR SELECT
  TO authenticated
  USING (status = 'published' OR (SELECT private.is_admin()));

CREATE POLICY questions_admin_manage
  ON public.questions
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY question_options_read_published
  ON public.question_options
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.questions AS question
      WHERE question.id = question_options.question_id
        AND question.status = 'published'
    )
    OR (SELECT private.is_admin())
  );

CREATE POLICY question_options_admin_manage
  ON public.question_options
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY question_answer_keys_admin_only
  ON public.question_answer_keys
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY diagnostics_read_own
  ON public.diagnostics
  FOR SELECT
  TO authenticated
  USING (student_id = (SELECT auth.uid()));

CREATE POLICY diagnostics_start_own
  ON public.diagnostics
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND status = 'in_progress'
    AND completed_at IS NULL
  );

CREATE POLICY question_attempts_read_own
  ON public.question_attempts
  FOR SELECT
  TO authenticated
  USING (student_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.questions, public.question_options,
  public.question_answer_keys, public.diagnostics, public.question_attempts
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.questions, public.question_options, public.question_answer_keys
  TO authenticated;
GRANT SELECT ON TABLE public.diagnostics, public.question_attempts TO authenticated;
GRANT INSERT (student_id, study_mode) ON TABLE public.diagnostics TO authenticated;

-- Students cannot read answer keys or write correctness values directly.
-- This RPC validates ownership and the selected option, then grades the answer.
CREATE FUNCTION public.submit_question_answer(
  p_question_id uuid,
  p_selected_option_id uuid,
  p_diagnostic_id uuid DEFAULT NULL
)
RETURNS TABLE (attempt_id uuid, is_correct boolean, explanation text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid := (SELECT auth.uid());
  v_is_correct boolean;
  v_explanation text;
  v_attempt_id uuid;
BEGIN
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.'
      USING ERRCODE = '42501';
  END IF;

  SELECT
    answer_key.correct_option_id = p_selected_option_id,
    answer_key.explanation
  INTO v_is_correct, v_explanation
  FROM public.questions AS question
  JOIN public.question_answer_keys AS answer_key
    ON answer_key.question_id = question.id
  WHERE question.id = p_question_id
    AND question.status = 'published'
    AND EXISTS (
      SELECT 1
      FROM public.question_options AS selected_option
      WHERE selected_option.id = p_selected_option_id
        AND selected_option.question_id = question.id
    );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questão ou alternativa indisponível.'
      USING ERRCODE = '22023';
  END IF;

  IF p_diagnostic_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.diagnostics AS diagnostic
      WHERE diagnostic.id = p_diagnostic_id
        AND diagnostic.student_id = v_student_id
        AND diagnostic.status = 'in_progress'
    )
  THEN
    RAISE EXCEPTION 'Diagnóstico indisponível.'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.question_attempts (
    student_id,
    question_id,
    selected_option_id,
    diagnostic_id,
    is_correct
  )
  VALUES (
    v_student_id,
    p_question_id,
    p_selected_option_id,
    p_diagnostic_id,
    v_is_correct
  )
  RETURNING id INTO v_attempt_id;

  RETURN QUERY
    SELECT v_attempt_id, v_is_correct, v_explanation;
END;
$function$;

ALTER FUNCTION public.submit_question_answer(uuid, uuid, uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.submit_question_answer(uuid, uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_question_answer(uuid, uuid, uuid)
  TO authenticated;

-- Completion timestamps are generated by the database, not submitted by the client.
CREATE FUNCTION public.complete_diagnostic(p_diagnostic_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid := (SELECT auth.uid());
BEGIN
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.diagnostics
  SET status = 'completed',
      completed_at = now()
  WHERE id = p_diagnostic_id
    AND student_id = v_student_id
    AND status = 'in_progress';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Diagnóstico indisponível.'
      USING ERRCODE = '42501';
  END IF;
END;
$function$;

ALTER FUNCTION public.complete_diagnostic(uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.complete_diagnostic(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_diagnostic(uuid) TO authenticated;

COMMENT ON TABLE public.question_answer_keys IS
  'Answer keys are readable only by administrators and the server-side grading function.';
COMMENT ON FUNCTION public.submit_question_answer(uuid, uuid, uuid) IS
  'Grades a published question server-side and records an immutable attempt for the authenticated student.';
