-- Separate the practice catalog from assigned, server-graded diagnostics.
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
  purpose text NOT NULL DEFAULT 'practice' CHECK (purpose IN ('practice', 'diagnostic')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published')),
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  sealed_at timestamptz,
  CONSTRAINT questions_publication_check CHECK ((status = 'published') = (published_at IS NOT NULL)),
  CONSTRAINT questions_seal_check CHECK (sealed_at IS NULL OR purpose = 'diagnostic')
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
    CHECK ((status = 'completed') = (completed_at IS NOT NULL))
);

CREATE TABLE private.diagnostic_questions (
  diagnostic_id uuid NOT NULL REFERENCES public.diagnostics (id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.questions (id) ON DELETE RESTRICT,
  position bigint NOT NULL CHECK (position > 0),
  PRIMARY KEY (diagnostic_id, question_id),
  UNIQUE (diagnostic_id, position)
);

CREATE TABLE private.diagnostic_answers (
  diagnostic_id uuid NOT NULL,
  question_id uuid NOT NULL,
  selected_option_id uuid NOT NULL,
  answered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (diagnostic_id, question_id),
  FOREIGN KEY (diagnostic_id, question_id)
    REFERENCES private.diagnostic_questions (diagnostic_id, question_id) ON DELETE CASCADE,
  FOREIGN KEY (question_id, selected_option_id)
    REFERENCES public.question_options (question_id, id) ON DELETE RESTRICT
);

CREATE TABLE private.diagnostic_results (
  diagnostic_id uuid PRIMARY KEY REFERENCES public.diagnostics (id) ON DELETE CASCADE,
  question_count bigint NOT NULL CHECK (question_count > 0),
  correct_count bigint NOT NULL CHECK (correct_count BETWEEN 0 AND question_count)
);

CREATE TABLE public.question_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.questions (id) ON DELETE RESTRICT,
  selected_option_id uuid NOT NULL,
  is_correct boolean NOT NULL,
  answered_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT question_attempts_selected_option_fkey
    FOREIGN KEY (question_id, selected_option_id)
    REFERENCES public.question_options (question_id, id) ON DELETE RESTRICT
);

CREATE INDEX questions_topic_mode_status_idx
  ON public.questions (topic_id, study_mode, status, learning_level);
CREATE INDEX diagnostics_student_started_idx
  ON public.diagnostics (student_id, started_at DESC);
CREATE INDEX diagnostic_questions_question_idx
  ON private.diagnostic_questions (question_id);
CREATE INDEX diagnostic_answers_selected_option_idx
  ON private.diagnostic_answers (question_id, selected_option_id);
CREATE INDEX question_attempts_student_answered_idx
  ON public.question_attempts (student_id, answered_at DESC);
CREATE INDEX question_attempts_student_errors_idx
  ON public.question_attempts (student_id, answered_at DESC)
  WHERE is_correct = false;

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
ALTER TABLE private.diagnostic_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.diagnostic_questions FORCE ROW LEVEL SECURITY;
ALTER TABLE private.diagnostic_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.diagnostic_answers FORCE ROW LEVEL SECURITY;
ALTER TABLE private.diagnostic_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.diagnostic_results FORCE ROW LEVEL SECURITY;

CREATE POLICY questions_read_published_practice
  ON public.questions FOR SELECT TO authenticated
  USING (status = 'published' AND purpose = 'practice');

CREATE POLICY questions_admin_manage
  ON public.questions FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY question_options_read_published_practice
  ON public.question_options FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.questions AS question
      WHERE question.id = question_options.question_id
        AND question.status = 'published'
        AND question.purpose = 'practice'
    )
  );

CREATE POLICY question_options_admin_manage
  ON public.question_options FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY question_answer_keys_admin_only
  ON public.question_answer_keys FOR ALL TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY diagnostics_read_own
  ON public.diagnostics FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()));

CREATE POLICY question_attempts_read_own
  ON public.question_attempts FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.questions, public.question_options,
  public.question_answer_keys, public.diagnostics, public.question_attempts,
  private.diagnostic_questions, private.diagnostic_answers, private.diagnostic_results
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (id, topic_id, study_mode, learning_level, prompt, difficulty_label,
  origin_type, source_name, source_year, purpose, status, created_at, published_at, sealed_at)
  ON TABLE public.questions TO authenticated;
GRANT DELETE ON TABLE public.questions TO authenticated;
GRANT INSERT (id, topic_id, study_mode, learning_level, prompt,
  difficulty_label, origin_type, source_name, source_year, purpose, status)
  ON TABLE public.questions TO authenticated;
GRANT UPDATE (topic_id, study_mode, learning_level, prompt,
  difficulty_label, origin_type, source_name, source_year, status)
  ON TABLE public.questions TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.question_options, public.question_answer_keys
  TO authenticated;
GRANT UPDATE (body, position) ON TABLE public.question_options TO authenticated;
GRANT UPDATE (correct_option_id, explanation) ON TABLE public.question_answer_keys
  TO authenticated;
GRANT SELECT ON TABLE public.diagnostics, public.question_attempts TO authenticated;

-- Students and administrators share the authenticated database role. The audit
-- projection uses the same administrator check as the catalog RLS policies.
CREATE FUNCTION public.get_catalog_audit(p_kind text, p_item_id uuid)
RETURNS TABLE (created_by uuid, reviewed_by uuid)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Consulta de auditoria exige acesso administrativo.' USING ERRCODE = '42501';
  END IF;

  CASE p_kind
    WHEN 'content' THEN
      RETURN QUERY SELECT c.created_by, c.reviewed_by FROM public.contents AS c WHERE c.id = p_item_id;
    WHEN 'question' THEN
      RETURN QUERY SELECT q.created_by, q.reviewed_by FROM public.questions AS q WHERE q.id = p_item_id;
    ELSE
      RAISE EXCEPTION 'Tipo de item de auditoria inválido.' USING ERRCODE = '22023';
  END CASE;
END;
$function$;

ALTER FUNCTION public.get_catalog_audit(text, uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_catalog_audit(text, uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_catalog_audit(text, uuid) TO authenticated;

-- Approval is the authenticated administrator's transition from review to publication.
CREATE FUNCTION private.guard_question_publication()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'published' THEN
      RAISE EXCEPTION 'Retire a questão do catálogo antes de excluí-la.' USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'published' OR NEW.sealed_at IS NOT NULL THEN
      RAISE EXCEPTION 'A questão deve passar por revisão antes da publicação.' USING ERRCODE = '23514';
    END IF;
    NEW.created_by := (SELECT auth.uid());
    NEW.reviewed_by := NULL;
    NEW.published_at := NULL;
    RETURN NEW;
  END IF;

  IF NEW.purpose IS DISTINCT FROM OLD.purpose THEN
    RAISE EXCEPTION 'A finalidade da questão é imutável.' USING ERRCODE = '23514';
  END IF;

  IF (OLD.status = 'published' OR NEW.status = 'published' OR OLD.sealed_at IS NOT NULL) AND
    ROW(NEW.id, NEW.topic_id, NEW.study_mode, NEW.learning_level, NEW.prompt,
        NEW.difficulty_label, NEW.origin_type, NEW.source_name, NEW.source_year)
    IS DISTINCT FROM
    ROW(OLD.id, OLD.topic_id, OLD.study_mode, OLD.learning_level, OLD.prompt,
        OLD.difficulty_label, OLD.origin_type, OLD.source_name, OLD.source_year)
  THEN
    RAISE EXCEPTION 'O conteúdo publicado ou atribuído não pode ser alterado.' USING ERRCODE = '23514';
  END IF;

  IF NEW.sealed_at IS DISTINCT FROM OLD.sealed_at
    AND (OLD.sealed_at IS NOT NULL OR NEW.purpose <> 'diagnostic' OR OLD.status <> 'published')
  THEN
    RAISE EXCEPTION 'A questão não pode ser selada nesta operação.' USING ERRCODE = '23514';
  END IF;

  IF NEW.status = 'published' AND OLD.status <> 'published' THEN
    IF OLD.status <> 'in_review' OR NOT private.is_admin() THEN
      RAISE EXCEPTION 'A publicação exige aprovação administrativa após revisão.' USING ERRCODE = '23514';
    END IF;

    IF (SELECT count(*) FROM public.question_options AS choice WHERE choice.question_id = OLD.id) < 2
      OR NOT EXISTS (
        SELECT 1 FROM public.question_answer_keys AS answer_key
        WHERE answer_key.question_id = OLD.id AND btrim(answer_key.explanation) <> ''
      )
    THEN
      RAISE EXCEPTION 'A questão exige alternativas e um gabarito comentado.' USING ERRCODE = '23514';
    END IF;

    NEW.reviewed_by := (SELECT auth.uid());
    NEW.published_at := statement_timestamp();
  ELSIF NEW.status <> 'published' THEN
    NEW.reviewed_by := NULL;
    NEW.published_at := NULL;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER guard_question_publication
  BEFORE INSERT OR UPDATE OR DELETE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION private.guard_question_publication();

CREATE FUNCTION private.guard_question_components()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_question_id uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.question_id IS DISTINCT FROM OLD.question_id THEN
    RAISE EXCEPTION 'O componente deve permanecer na questão original.' USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'DELETE' THEN
    v_question_id := OLD.question_id;
  ELSE
    v_question_id := NEW.question_id;
  END IF;

  -- Child writes may already hold a child lock. Fail fast if a parent-first
  -- operation (such as a cascading delete) owns the parent lock.
  PERFORM 1 FROM public.questions AS question
  WHERE question.id = v_question_id
    AND question.status <> 'published'
    AND question.sealed_at IS NULL
  FOR NO KEY UPDATE NOWAIT;

  IF FOUND THEN
    -- Write a parent row version so concurrent publication sees the edits or retries.
    UPDATE public.questions AS question SET status = question.status
    WHERE question.id = v_question_id;

    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM public.questions WHERE id = v_question_id) THEN
    RETURN OLD; -- The parent may already be gone during its cascading delete.
  END IF;

  RAISE EXCEPTION 'Alternativas e gabarito de questão publicada ou atribuída são imutáveis.'
    USING ERRCODE = '23514';
END;
$function$;

CREATE TRIGGER guard_question_options
  BEFORE INSERT OR UPDATE OR DELETE ON public.question_options
  FOR EACH ROW EXECUTE FUNCTION private.guard_question_components();

CREATE TRIGGER guard_question_answer_keys
  BEFORE INSERT OR UPDATE OR DELETE ON public.question_answer_keys
  FOR EACH ROW EXECUTE FUNCTION private.guard_question_components();

REVOKE ALL ON FUNCTION private.guard_question_publication(), private.guard_question_components()
  FROM PUBLIC, anon, authenticated, service_role;

-- The trusted service supplies the assignment. All questions are validated and sealed atomically.
CREATE FUNCTION public.start_diagnostic(
  p_student_id uuid,
  p_study_mode public.study_mode,
  p_question_ids uuid[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_diagnostic_id uuid;
  v_question_id uuid;
BEGIN
  IF array_ndims(p_question_ids) IS DISTINCT FROM 1
    OR cardinality(p_question_ids) = 0
    OR cardinality(p_question_ids) <> (
      SELECT count(DISTINCT item.question_id) FROM unnest(p_question_ids) AS item(question_id)
    )
  THEN
    RAISE EXCEPTION 'O diagnóstico exige uma lista de questões distintas.' USING ERRCODE = '22023';
  END IF;

  -- Lock in a consistent order when assignments share questions.
  FOR v_question_id IN
    SELECT item.question_id FROM unnest(p_question_ids) AS item(question_id)
    ORDER BY item.question_id
  LOOP
    UPDATE public.questions AS question
    SET sealed_at = COALESCE(question.sealed_at, statement_timestamp())
    WHERE question.id = v_question_id
      AND question.study_mode = p_study_mode
      AND question.status = 'published'
      AND question.purpose = 'diagnostic';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'A atribuição contém questão inelegível.' USING ERRCODE = '22023';
    END IF;
  END LOOP;

  INSERT INTO public.diagnostics (student_id, study_mode)
  VALUES (p_student_id, p_study_mode)
  RETURNING id INTO v_diagnostic_id;

  INSERT INTO private.diagnostic_questions (diagnostic_id, question_id, position)
  SELECT v_diagnostic_id, assignment.question_id, assignment.position
  FROM unnest(p_question_ids) WITH ORDINALITY AS assignment(question_id, position);

  RETURN v_diagnostic_id;
END;
$function$;

-- Return only the assigned prompts, alternatives and the caller's submission receipt.
CREATE FUNCTION public.get_diagnostic_questions(p_diagnostic_id uuid)
RETURNS TABLE (
  question_position bigint, question_id uuid, prompt text,
  option_id uuid, option_position smallint, option_body text, selected_option_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT assignment.position, question.id, question.prompt,
    choice.id, choice.position, choice.body, answer.selected_option_id
  FROM public.diagnostics AS diagnostic
  JOIN private.diagnostic_questions AS assignment ON assignment.diagnostic_id = diagnostic.id
  JOIN public.questions AS question ON question.id = assignment.question_id
  JOIN public.question_options AS choice ON choice.question_id = question.id
  LEFT JOIN private.diagnostic_answers AS answer
    ON answer.diagnostic_id = assignment.diagnostic_id AND answer.question_id = assignment.question_id
  WHERE diagnostic.id = p_diagnostic_id
    AND diagnostic.student_id = (SELECT auth.uid())
    AND diagnostic.status = 'in_progress'
  ORDER BY assignment.position, choice.position;
$function$;

CREATE FUNCTION public.submit_question_answer(p_question_id uuid, p_selected_option_id uuid)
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
    RAISE EXCEPTION 'Autenticação obrigatória.' USING ERRCODE = '42501';
  END IF;

  -- A concurrent withdrawal must wait until the practice submission is recorded.
  PERFORM 1 FROM public.questions AS question
  WHERE question.id = p_question_id AND question.status = 'published' AND question.purpose = 'practice'
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questão ou alternativa indisponível.' USING ERRCODE = '22023';
  END IF;

  SELECT answer_key.correct_option_id = choice.id, answer_key.explanation
  INTO v_is_correct, v_explanation
  FROM public.question_answer_keys AS answer_key
  JOIN public.question_options AS choice ON choice.question_id = answer_key.question_id
  WHERE answer_key.question_id = p_question_id AND choice.id = p_selected_option_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questão ou alternativa indisponível.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.question_attempts (student_id, question_id, selected_option_id, is_correct)
  VALUES (v_student_id, p_question_id, p_selected_option_id, v_is_correct)
  RETURNING id INTO v_attempt_id;

  RETURN QUERY SELECT v_attempt_id, v_is_correct, v_explanation;
END;
$function$;

CREATE FUNCTION public.submit_diagnostic_answer(
  p_diagnostic_id uuid,
  p_question_id uuid,
  p_selected_option_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_study_mode public.study_mode;
BEGIN
  -- Serialize against completion and give older snapshots a write conflict.
  UPDATE public.diagnostics AS diagnostic SET status = diagnostic.status
  WHERE diagnostic.id = p_diagnostic_id
    AND diagnostic.student_id = (SELECT auth.uid())
    AND diagnostic.status = 'in_progress'
  RETURNING diagnostic.study_mode INTO v_study_mode;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Diagnóstico indisponível.' USING ERRCODE = '42501';
  END IF;

  INSERT INTO private.diagnostic_answers (diagnostic_id, question_id, selected_option_id)
  SELECT assignment.diagnostic_id, assignment.question_id, choice.id
  FROM private.diagnostic_questions AS assignment
  JOIN public.questions AS question ON question.id = assignment.question_id
  JOIN public.question_options AS choice ON choice.question_id = question.id
  WHERE assignment.diagnostic_id = p_diagnostic_id AND assignment.question_id = p_question_id
    AND question.study_mode = v_study_mode AND question.purpose = 'diagnostic'
    AND question.sealed_at IS NOT NULL AND choice.id = p_selected_option_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questão ou alternativa indisponível.' USING ERRCODE = '22023';
  END IF;
END;
$function$;

CREATE FUNCTION public.complete_diagnostic(p_diagnostic_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_question_count bigint;
  v_answer_count bigint;
  v_correct_count bigint;
  v_key_count bigint;
BEGIN
  PERFORM 1 FROM public.diagnostics AS diagnostic
  WHERE diagnostic.id = p_diagnostic_id
    AND diagnostic.student_id = (SELECT auth.uid())
    AND diagnostic.status = 'in_progress'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Diagnóstico indisponível.' USING ERRCODE = '42501';
  END IF;

  SELECT count(*), count(answer.selected_option_id),
    count(*) FILTER (WHERE answer.selected_option_id = answer_key.correct_option_id),
    count(answer_key.correct_option_id)
  INTO v_question_count, v_answer_count, v_correct_count, v_key_count
  FROM private.diagnostic_questions AS assignment
  LEFT JOIN private.diagnostic_answers AS answer
    ON answer.diagnostic_id = assignment.diagnostic_id AND answer.question_id = assignment.question_id
  LEFT JOIN public.question_answer_keys AS answer_key ON answer_key.question_id = assignment.question_id
  WHERE assignment.diagnostic_id = p_diagnostic_id;

  IF v_question_count = 0 OR v_answer_count <> v_question_count OR v_key_count <> v_question_count THEN
    RAISE EXCEPTION 'Responda a todas as questões antes de concluir.' USING ERRCODE = '23514';
  END IF;

  INSERT INTO private.diagnostic_results (diagnostic_id, question_count, correct_count)
  VALUES (p_diagnostic_id, v_question_count, v_correct_count);

  UPDATE public.diagnostics
  SET status = 'completed', completed_at = clock_timestamp()
  WHERE id = p_diagnostic_id;
END;
$function$;

ALTER FUNCTION public.start_diagnostic(uuid, public.study_mode, uuid[]) OWNER TO postgres;
ALTER FUNCTION public.get_diagnostic_questions(uuid) OWNER TO postgres;
ALTER FUNCTION public.submit_question_answer(uuid, uuid) OWNER TO postgres;
ALTER FUNCTION public.submit_diagnostic_answer(uuid, uuid, uuid) OWNER TO postgres;
ALTER FUNCTION public.complete_diagnostic(uuid) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.start_diagnostic(uuid, public.study_mode, uuid[]),
  public.get_diagnostic_questions(uuid), public.submit_question_answer(uuid, uuid),
  public.submit_diagnostic_answer(uuid, uuid, uuid), public.complete_diagnostic(uuid)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.start_diagnostic(uuid, public.study_mode, uuid[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_diagnostic_questions(uuid), public.submit_question_answer(uuid, uuid),
  public.submit_diagnostic_answer(uuid, uuid, uuid), public.complete_diagnostic(uuid) TO authenticated;

COMMENT ON TABLE private.diagnostic_results IS
  'Server-only scores. Release policy for diagnostic feedback is intentionally undefined.';
COMMENT ON TABLE public.question_attempts IS
  'Practice attempts only. Diagnostic submissions and scores are isolated in private tables.';
