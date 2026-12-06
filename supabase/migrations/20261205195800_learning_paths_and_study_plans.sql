-- Student-owned learning paths, study schedules, and server-timed study sessions.
CREATE TABLE public.learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  study_mode public.study_mode NOT NULL,
  title text NOT NULL CHECK (btrim(title) <> ''),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT learning_paths_id_student_mode_key UNIQUE (id, student_id, study_mode)
);

CREATE TABLE public.learning_path_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path_id uuid NOT NULL,
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  study_mode public.study_mode NOT NULL,
  topic_id uuid NOT NULL REFERENCES public.topics (id) ON DELETE RESTRICT,
  content_id uuid,
  position integer NOT NULL CHECK (position > 0),
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'in_progress', 'needs_review')),
  CONSTRAINT learning_path_items_path_owner_mode_fkey
    FOREIGN KEY (path_id, student_id, study_mode)
    REFERENCES public.learning_paths (id, student_id, study_mode)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT learning_path_items_content_topic_mode_fkey
    FOREIGN KEY (content_id, topic_id, study_mode)
    REFERENCES public.contents (id, topic_id, study_mode)
    ON DELETE SET NULL (content_id),
  CONSTRAINT learning_path_items_path_position_key UNIQUE (path_id, position)
);

CREATE TABLE public.study_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  study_mode public.study_mode NOT NULL,
  title text NOT NULL CHECK (btrim(title) <> ''),
  start_date date NOT NULL,
  end_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT study_plans_date_range_check
    CHECK (end_date IS NULL OR end_date >= start_date),
  CONSTRAINT study_plans_id_student_mode_key UNIQUE (id, student_id, study_mode)
);

CREATE TABLE public.study_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL,
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  study_mode public.study_mode NOT NULL,
  subject_id uuid NOT NULL REFERENCES public.subjects (id) ON DELETE RESTRICT,
  topic_id uuid,
  content_id uuid,
  scheduled_at timestamptz NOT NULL,
  estimated_minutes integer NOT NULL CHECK (estimated_minutes > 0),
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'completed', 'cancelled')),
  completed_at timestamptz,
  CONSTRAINT study_plan_items_plan_owner_mode_fkey
    FOREIGN KEY (plan_id, student_id, study_mode)
    REFERENCES public.study_plans (id, student_id, study_mode)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT study_plan_items_topic_subject_fkey
    FOREIGN KEY (subject_id, topic_id) REFERENCES public.topics (subject_id, id)
    ON DELETE SET NULL (topic_id),
  CONSTRAINT study_plan_items_content_topic_mode_fkey
    FOREIGN KEY (content_id, topic_id, study_mode)
    REFERENCES public.contents (id, topic_id, study_mode)
    ON DELETE SET NULL (content_id),
  CONSTRAINT study_plan_items_content_requires_topic
    CHECK (content_id IS NULL OR topic_id IS NOT NULL),
  CONSTRAINT study_plan_items_completion_check
    CHECK ((status = 'completed') = (completed_at IS NOT NULL)),
  CONSTRAINT study_plan_items_id_student_key UNIQUE (id, student_id)
);

CREATE TABLE public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  plan_item_id uuid,
  topic_id uuid REFERENCES public.topics (id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  CONSTRAINT study_sessions_time_range_check
    CHECK (ended_at IS NULL OR ended_at > started_at),
  CONSTRAINT study_sessions_plan_item_owner_fkey
    FOREIGN KEY (plan_item_id, student_id)
    REFERENCES public.study_plan_items (id, student_id)
    ON DELETE SET NULL (plan_item_id)
);

CREATE INDEX learning_paths_student_created_idx
  ON public.learning_paths (student_id, created_at DESC);
CREATE INDEX learning_path_items_student_path_idx
  ON public.learning_path_items (student_id, path_id, position);
CREATE INDEX study_plans_student_status_idx
  ON public.study_plans (student_id, status);
CREATE INDEX study_plan_items_student_schedule_idx
  ON public.study_plan_items (student_id, scheduled_at);
CREATE INDEX study_sessions_student_started_idx
  ON public.study_sessions (student_id, started_at DESC);
CREATE INDEX study_sessions_plan_item_idx
  ON public.study_sessions (plan_item_id) WHERE plan_item_id IS NOT NULL;

ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths FORCE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans FORCE ROW LEVEL SECURITY;
ALTER TABLE public.study_plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plan_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions FORCE ROW LEVEL SECURITY;

CREATE POLICY learning_paths_owner_manage
  ON public.learning_paths
  FOR ALL
  TO authenticated
  USING (student_id = (SELECT auth.uid()))
  WITH CHECK (student_id = (SELECT auth.uid()));

CREATE POLICY learning_path_items_owner_manage
  ON public.learning_path_items
  FOR ALL
  TO authenticated
  USING (student_id = (SELECT auth.uid()))
  WITH CHECK (student_id = (SELECT auth.uid()));

CREATE POLICY study_plans_owner_manage
  ON public.study_plans
  FOR ALL
  TO authenticated
  USING (student_id = (SELECT auth.uid()))
  WITH CHECK (student_id = (SELECT auth.uid()));

CREATE POLICY study_plan_items_read_own
  ON public.study_plan_items
  FOR SELECT
  TO authenticated
  USING (student_id = (SELECT auth.uid()));

CREATE POLICY study_plan_items_insert_planned
  ON public.study_plan_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND status = 'planned'
    AND completed_at IS NULL
  );

CREATE POLICY study_plan_items_update_planned
  ON public.study_plan_items
  FOR UPDATE
  TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    AND status = 'planned'
    AND completed_at IS NULL
  )
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND status = 'planned'
    AND completed_at IS NULL
  );

CREATE POLICY study_plan_items_delete_own
  ON public.study_plan_items
  FOR DELETE
  TO authenticated
  USING (student_id = (SELECT auth.uid()));

CREATE POLICY study_sessions_read_own
  ON public.study_sessions
  FOR SELECT
  TO authenticated
  USING (student_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.learning_paths, public.learning_path_items,
  public.study_plans, public.study_plan_items, public.study_sessions
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, DELETE ON TABLE public.learning_paths, public.study_plans TO authenticated;
GRANT UPDATE (study_mode, title, status) ON TABLE public.learning_paths TO authenticated;
GRANT UPDATE (study_mode, title, start_date, end_date, status) ON TABLE public.study_plans TO authenticated;
GRANT SELECT, DELETE ON TABLE public.learning_path_items, public.study_plan_items TO authenticated;
GRANT INSERT (id, path_id, student_id, topic_id, content_id, position, status)
  ON TABLE public.learning_path_items TO authenticated;
GRANT UPDATE (path_id, topic_id, content_id, position, status)
  ON TABLE public.learning_path_items TO authenticated;
GRANT INSERT (id, plan_id, student_id, subject_id, topic_id, content_id, scheduled_at, estimated_minutes)
  ON TABLE public.study_plan_items TO authenticated;
GRANT UPDATE (subject_id, topic_id, content_id, scheduled_at, estimated_minutes)
  ON TABLE public.study_plan_items TO authenticated;
GRANT SELECT ON TABLE public.study_sessions TO authenticated;

-- Derive the item mode from its visible parent. Foreign keys enforce consistency
-- even when referenced curriculum or parent records are updated.
CREATE FUNCTION private.set_study_item_context()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_content_topic_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'learning_path_items' THEN
    SELECT path.study_mode INTO NEW.study_mode
    FROM public.learning_paths AS path
    WHERE path.id = NEW.path_id AND path.student_id = NEW.student_id;
  ELSE
    SELECT plan.study_mode INTO NEW.study_mode
    FROM public.study_plans AS plan
    WHERE plan.id = NEW.plan_id AND plan.student_id = NEW.student_id;
  END IF;

  IF NEW.study_mode IS NULL THEN
    RAISE EXCEPTION 'Trilha ou cronograma indisponível.' USING ERRCODE = '23503';
  END IF;

  IF NEW.content_id IS NOT NULL THEN
    SELECT content.topic_id INTO v_content_topic_id
    FROM public.contents AS content
    WHERE content.id = NEW.content_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Conteúdo indisponível.' USING ERRCODE = '23503';
    END IF;

    IF TG_TABLE_NAME = 'study_plan_items' AND NEW.topic_id IS NULL THEN
      NEW.topic_id := v_content_topic_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER set_learning_path_item_context
  BEFORE INSERT OR UPDATE OF path_id, student_id, topic_id, content_id ON public.learning_path_items
  FOR EACH ROW EXECUTE FUNCTION private.set_study_item_context();

CREATE TRIGGER set_study_plan_item_context
  BEFORE INSERT OR UPDATE OF plan_id, student_id, topic_id, content_id ON public.study_plan_items
  FOR EACH ROW EXECUTE FUNCTION private.set_study_item_context();

REVOKE ALL ON FUNCTION private.set_study_item_context()
  FROM PUBLIC, anon, authenticated, service_role;

-- Sessions use server timestamps and cannot be inserted or edited directly by clients.
CREATE FUNCTION public.start_study_session(
  p_topic_id uuid DEFAULT NULL,
  p_plan_item_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_student_id uuid := (SELECT auth.uid());
  v_item_topic_id uuid;
  v_item_subject_id uuid;
  v_topic_id uuid := p_topic_id;
  v_session_id uuid;
BEGIN
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.'
      USING ERRCODE = '42501';
  END IF;

  IF p_plan_item_id IS NOT NULL THEN
    SELECT item.topic_id, item.subject_id
    INTO v_item_topic_id, v_item_subject_id
    FROM public.study_plan_items AS item
    WHERE item.id = p_plan_item_id
      AND item.student_id = v_student_id
    FOR SHARE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Atividade de estudo indisponível.'
        USING ERRCODE = '42501';
    END IF;

    IF v_topic_id IS NOT NULL AND (
      (v_item_topic_id IS NOT NULL AND v_topic_id <> v_item_topic_id)
      OR NOT EXISTS (
        SELECT 1 FROM public.topics AS topic
        WHERE topic.id = v_topic_id AND topic.subject_id = v_item_subject_id
      )
    )
    THEN
      RAISE EXCEPTION 'O assunto não corresponde à atividade.'
        USING ERRCODE = '22023';
    END IF;

    v_topic_id := COALESCE(v_topic_id, v_item_topic_id);
  END IF;

  INSERT INTO public.study_sessions (student_id, plan_item_id, topic_id)
  VALUES (v_student_id, p_plan_item_id, v_topic_id)
  RETURNING id INTO v_session_id;

  RETURN v_session_id;
END;
$function$;

ALTER FUNCTION public.start_study_session(uuid, uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.start_study_session(uuid, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.start_study_session(uuid, uuid) TO authenticated;

CREATE FUNCTION public.finish_study_session(p_session_id uuid)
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

  UPDATE public.study_sessions
  SET ended_at = clock_timestamp()
  WHERE id = p_session_id
    AND student_id = v_student_id
    AND ended_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sessão de estudo indisponível.'
      USING ERRCODE = '42501';
  END IF;
END;
$function$;

ALTER FUNCTION public.finish_study_session(uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.finish_study_session(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.finish_study_session(uuid) TO authenticated;

COMMENT ON TABLE public.learning_path_items IS
  'Path item status intentionally has no completed state until the mastery criteria are defined; learning progression must not be self-certified by a student.';
COMMENT ON TABLE public.study_sessions IS
  'Study duration is derived from database timestamps. Deleting a plan item clears only its link and preserves the session.';
COMMENT ON TABLE public.study_plan_items IS
  'Students can schedule or reschedule items, but completion state is reserved for a future server-side rule.';
