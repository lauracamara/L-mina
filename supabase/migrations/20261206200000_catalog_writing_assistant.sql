CREATE TABLE public.exam_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 120),
  institution text NOT NULL CHECK (length(btrim(institution)) BETWEEN 1 AND 100),
  board text NOT NULL CHECK (length(btrim(board)) BETWEEN 1 AND 100),
  position text NOT NULL CHECK (length(btrim(position)) BETWEEN 1 AND 100),
  summary text NOT NULL CHECK (length(btrim(summary)) BETWEEN 1 AND 500),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','published'))
);

CREATE TABLE public.exam_notice_topics (
  notice_id uuid NOT NULL REFERENCES public.exam_notices(id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES public.topics(id) ON DELETE RESTRICT,
  PRIMARY KEY (notice_id, topic_id)
);
CREATE INDEX exam_notice_topics_topic_idx ON public.exam_notice_topics(topic_id);

CREATE TABLE public.essay_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_mode public.study_mode NOT NULL,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  guidance text NOT NULL CHECK (length(btrim(guidance)) BETWEEN 1 AND 2000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','published'))
);

CREATE FUNCTION private.guard_support_catalog() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' THEN
      RAISE EXCEPTION 'Cadastre primeiro um rascunho.' USING ERRCODE = '23514';
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'draft' THEN
      RAISE EXCEPTION 'Retire o material para rascunho antes de excluir.' USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  ELSE
    IF NEW.status = 'published' AND OLD.status NOT IN ('in_review','published') THEN
      RAISE EXCEPTION 'A publicação exige revisão.' USING ERRCODE = '23514';
    END IF;
    IF (OLD.status <> 'draft' OR NEW.status <> 'draft') AND
       (to_jsonb(NEW) - 'status') IS DISTINCT FROM (to_jsonb(OLD) - 'status') THEN
      RAISE EXCEPTION 'Edite o material no rascunho.' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER guard_exam_notices BEFORE INSERT OR UPDATE OR DELETE ON public.exam_notices
  FOR EACH ROW EXECUTE FUNCTION private.guard_support_catalog();
CREATE TRIGGER guard_essay_themes BEFORE INSERT OR UPDATE OR DELETE ON public.essay_themes
  FOR EACH ROW EXECUTE FUNCTION private.guard_support_catalog();

CREATE FUNCTION private.guard_notice_topic() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_notice uuid; v_status text;
BEGIN
  v_notice := CASE WHEN TG_OP = 'DELETE' THEN OLD.notice_id ELSE NEW.notice_id END;
  SELECT notice.status INTO v_status FROM public.exam_notices AS notice WHERE notice.id=v_notice FOR UPDATE;
  -- ON DELETE CASCADE runs after the draft parent was removed.
  IF v_status IS DISTINCT FROM 'draft' AND NOT (TG_OP='DELETE' AND v_status IS NULL) THEN
    RAISE EXCEPTION 'Edite os assuntos no rascunho.' USING ERRCODE = '23514';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER guard_exam_notice_topics BEFORE INSERT OR DELETE ON public.exam_notice_topics
  FOR EACH ROW EXECUTE FUNCTION private.guard_notice_topic();
REVOKE ALL ON FUNCTION private.guard_support_catalog(), private.guard_notice_topic()
  FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.exam_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_notices FORCE ROW LEVEL SECURITY;
ALTER TABLE public.exam_notice_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_notice_topics FORCE ROW LEVEL SECURITY;
ALTER TABLE public.essay_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essay_themes FORCE ROW LEVEL SECURITY;
CREATE POLICY exam_notices_visible ON public.exam_notices FOR SELECT TO authenticated USING (status='published');
CREATE POLICY exam_notices_admin ON public.exam_notices FOR ALL TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY essay_themes_visible ON public.essay_themes FOR SELECT TO authenticated USING (status='published');
CREATE POLICY essay_themes_admin ON public.essay_themes FOR ALL TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY notice_topics_visible ON public.exam_notice_topics FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.exam_notices AS notice WHERE notice.id=notice_id AND notice.status='published')
);
CREATE POLICY notice_topics_admin ON public.exam_notice_topics FOR ALL TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
REVOKE ALL ON public.exam_notices, public.exam_notice_topics, public.essay_themes FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, DELETE ON public.exam_notices, public.exam_notice_topics, public.essay_themes TO authenticated;
GRANT UPDATE (title,institution,board,position,summary,status) ON public.exam_notices TO authenticated;
GRANT UPDATE (study_mode,title,guidance,status) ON public.essay_themes TO authenticated;

CREATE TABLE public.essay_submissions (
  version_id uuid PRIMARY KEY REFERENCES public.essay_versions(id) ON DELETE CASCADE,
  submitted_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
ALTER TABLE public.essay_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essay_submissions FORCE ROW LEVEL SECURITY;
CREATE POLICY essay_submissions_owned ON public.essay_submissions FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.essay_versions AS version WHERE version.id=version_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.essay_versions AS version WHERE version.id=version_id));
REVOKE ALL ON public.essay_submissions FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.essay_submissions TO authenticated;
GRANT INSERT (version_id) ON public.essay_submissions TO authenticated;

-- No client can reserve quota directly. One row per day serializes the global check.
CREATE TABLE private.assistant_day (
  day date PRIMARY KEY,
  requests integer NOT NULL DEFAULT 0 CHECK (requests >= 0)
);
CREATE TABLE private.assistant_account_day (
  day date NOT NULL REFERENCES private.assistant_day(day) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requests integer NOT NULL DEFAULT 0 CHECK (requests >= 0),
  PRIMARY KEY (day,student_id)
);
ALTER TABLE private.assistant_day ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.assistant_day FORCE ROW LEVEL SECURITY;
ALTER TABLE private.assistant_account_day ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.assistant_account_day FORCE ROW LEVEL SECURITY;
REVOKE ALL ON private.assistant_day, private.assistant_account_day FROM PUBLIC, anon, authenticated, service_role;
CREATE FUNCTION public.reserve_assistant_request(p_student uuid, p_account_limit integer, p_global_limit integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_day date := (statement_timestamp() AT TIME ZONE 'UTC')::date;
  v_global integer;
  v_account integer;
BEGIN
  IF p_student IS NULL OR p_account_limit IS NULL OR p_global_limit IS NULL
    OR p_account_limit NOT BETWEEN 1 AND 100 OR p_global_limit NOT BETWEEN p_account_limit AND 10000
    OR NOT EXISTS (SELECT 1 FROM public.profiles AS p WHERE p.id=p_student) THEN
    RETURN false;
  END IF;
  INSERT INTO private.assistant_day(day) VALUES (v_day) ON CONFLICT DO NOTHING;
  SELECT requests INTO v_global FROM private.assistant_day WHERE day=v_day FOR UPDATE;
  SELECT requests INTO v_account FROM private.assistant_account_day WHERE day=v_day AND student_id=p_student;
  IF v_global >= p_global_limit OR COALESCE(v_account,0) >= p_account_limit THEN RETURN false; END IF;
  UPDATE private.assistant_day SET requests=requests+1 WHERE day=v_day;
  INSERT INTO private.assistant_account_day(day,student_id,requests) VALUES (v_day,p_student,1)
  ON CONFLICT (day,student_id) DO UPDATE SET requests=private.assistant_account_day.requests+1;
  RETURN true;
END;
$$;
ALTER FUNCTION public.reserve_assistant_request(uuid,integer,integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.reserve_assistant_request(uuid,integer,integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reserve_assistant_request(uuid,integer,integer) TO service_role;

-- An enabled rule records an approved pedagogy. No rule is activated by this migration.
CREATE TABLE public.learning_policies (
  study_mode public.study_mode PRIMARY KEY,
  min_distinct_questions integer NOT NULL CHECK (min_distinct_questions BETWEEN 1 AND 1000),
  min_correct_percent integer NOT NULL CHECK (min_correct_percent BETWEEN 1 AND 100),
  review_after_days integer NOT NULL CHECK (review_after_days BETWEEN 1 AND 365),
  enabled boolean NOT NULL DEFAULT false
);
ALTER TABLE public.learning_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_policies FORCE ROW LEVEL SECURITY;
CREATE POLICY learning_policies_visible ON public.learning_policies FOR SELECT TO authenticated USING (enabled);
CREATE POLICY learning_policies_admin ON public.learning_policies FOR ALL TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
REVOKE ALL ON public.learning_policies FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_policies TO authenticated;

CREATE FUNCTION public.learning_mastery(p_mode public.study_mode)
RETURNS TABLE (topic_id uuid, learning_level public.learning_level, observed integer, correct integer, demonstrated boolean, review_due date)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
  WITH latest AS (
    SELECT DISTINCT ON (attempt.question_id) question.topic_id, question.learning_level, attempt.is_correct, attempt.answered_at
    FROM public.question_attempts AS attempt
    JOIN public.questions AS question ON question.id=attempt.question_id
    WHERE attempt.student_id=(SELECT auth.uid()) AND question.study_mode=p_mode
      AND question.purpose='practice' AND question.status='published'
    ORDER BY attempt.question_id, attempt.answered_at DESC, attempt.id
  )
  SELECT latest.topic_id, latest.learning_level, count(*)::integer, count(*) FILTER (WHERE latest.is_correct)::integer,
    count(*) >= policy.min_distinct_questions
      AND count(*) FILTER (WHERE latest.is_correct) * 100 >= count(*) * policy.min_correct_percent,
    (max(latest.answered_at) AT TIME ZONE 'UTC')::date + policy.review_after_days
  FROM latest
  JOIN public.learning_policies AS policy ON policy.study_mode=p_mode AND policy.enabled
  GROUP BY latest.topic_id, latest.learning_level, policy.min_distinct_questions, policy.min_correct_percent, policy.review_after_days;
$$;
REVOKE ALL ON FUNCTION public.learning_mastery(public.study_mode) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.learning_mastery(public.study_mode) TO authenticated;

-- Administrative assignment reuses the existing server contract without granting
-- students the service function or access to private assessment results.
CREATE FUNCTION public.assign_initial_diagnostic(p_student uuid, p_mode public.study_mode, p_questions uuid[])
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Atribuição restrita à administração.' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.profiles AS profile WHERE profile.id=p_student FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil de estudante indisponível.' USING ERRCODE='22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.diagnostics AS diagnostic WHERE diagnostic.student_id=p_student
    AND diagnostic.study_mode=p_mode AND diagnostic.status='in_progress') THEN
    RAISE EXCEPTION 'Já existe um diagnóstico em andamento.' USING ERRCODE='23505';
  END IF;
  RETURN public.start_diagnostic(p_student,p_mode,p_questions);
END;
$$;
ALTER FUNCTION public.assign_initial_diagnostic(uuid,public.study_mode,uuid[]) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.assign_initial_diagnostic(uuid,public.study_mode,uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.assign_initial_diagnostic(uuid,public.study_mode,uuid[]) TO authenticated;
