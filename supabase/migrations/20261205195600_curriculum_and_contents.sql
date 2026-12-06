-- Curriculum and reviewed educational content for ENEM and public-service exams.
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL CHECK (btrim(slug) <> ''),
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT subjects_slug_key UNIQUE (slug)
);

CREATE TABLE public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects (id) ON DELETE RESTRICT,
  parent_topic_id uuid,
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL CHECK (btrim(slug) <> ''),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT topics_subject_slug_key UNIQUE (subject_id, slug),
  CONSTRAINT topics_subject_id_id_key UNIQUE (subject_id, id),
  CONSTRAINT topics_parent_same_subject_fkey
    FOREIGN KEY (subject_id, parent_topic_id)
    REFERENCES public.topics (subject_id, id)
    ON DELETE CASCADE,
  CONSTRAINT topics_not_own_parent_check
    CHECK (parent_topic_id IS NULL OR parent_topic_id <> id)
);

CREATE TABLE public.contents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES public.topics (id) ON DELETE RESTRICT,
  study_mode public.study_mode NOT NULL,
  content_kind public.content_kind NOT NULL,
  learning_level public.learning_level NOT NULL,
  title text NOT NULL CHECK (btrim(title) <> ''),
  slug text NOT NULL CHECK (btrim(slug) <> ''),
  body text,
  storage_path text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'published')),
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  CONSTRAINT contents_topic_mode_slug_key UNIQUE (topic_id, study_mode, slug),
  CONSTRAINT contents_id_topic_mode_key UNIQUE (id, topic_id, study_mode),
  CONSTRAINT contents_body_or_storage_check
    CHECK (
      (body IS NOT NULL AND btrim(body) <> '')
      OR (storage_path IS NOT NULL AND btrim(storage_path) <> '')
    ),
  CONSTRAINT contents_published_at_check
    CHECK ((status = 'published') = (published_at IS NOT NULL))
);

CREATE INDEX topics_parent_topic_id_idx ON public.topics (parent_topic_id);
CREATE INDEX contents_status_mode_topic_idx
  ON public.contents (status, study_mode, topic_id);

ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects FORCE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics FORCE ROW LEVEL SECURITY;
ALTER TABLE public.contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contents FORCE ROW LEVEL SECURITY;

CREATE POLICY subjects_read_active
  ON public.subjects
  FOR SELECT
  TO authenticated
  USING (is_active OR (SELECT private.is_admin()));

CREATE POLICY subjects_admin_manage
  ON public.subjects
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY topics_read_active
  ON public.topics
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.subjects AS subject
      WHERE subject.id = topics.subject_id
        AND subject.is_active
    )
    OR (SELECT private.is_admin())
  );

CREATE POLICY topics_admin_manage
  ON public.topics
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY contents_read_published
  ON public.contents
  FOR SELECT
  TO authenticated
  USING (status = 'published' OR (SELECT private.is_admin()));

CREATE POLICY contents_admin_manage
  ON public.contents
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

REVOKE ALL ON TABLE public.subjects, public.topics, public.contents
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subjects, public.topics TO authenticated;
GRANT SELECT (id, topic_id, study_mode, content_kind, learning_level, title, slug, body,
  storage_path, status, created_at, published_at) ON TABLE public.contents TO authenticated;
GRANT DELETE ON TABLE public.contents TO authenticated;
GRANT INSERT (id, topic_id, study_mode, content_kind, learning_level, title, slug, body, storage_path, status)
  ON TABLE public.contents TO authenticated;
GRANT UPDATE (topic_id, study_mode, content_kind, learning_level, title, slug, body, storage_path, status)
  ON TABLE public.contents TO authenticated;

-- The administrator approves the reviewed representation in a separate state transition.
CREATE FUNCTION private.guard_content_publication()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'published' THEN
      RAISE EXCEPTION 'O conteúdo deve passar por revisão antes da publicação.' USING ERRCODE = '23514';
    END IF;
    NEW.created_by := (SELECT auth.uid());
    NEW.reviewed_by := NULL;
    NEW.published_at := NULL;
    RETURN NEW;
  END IF;

  IF (OLD.status = 'published' OR NEW.status = 'published') AND
    ROW(NEW.topic_id, NEW.study_mode, NEW.content_kind, NEW.learning_level,
        NEW.title, NEW.slug, NEW.body, NEW.storage_path)
    IS DISTINCT FROM
    ROW(OLD.topic_id, OLD.study_mode, OLD.content_kind, OLD.learning_level,
        OLD.title, OLD.slug, OLD.body, OLD.storage_path)
  THEN
    RAISE EXCEPTION 'Revise o conteúdo fora do estado publicado.' USING ERRCODE = '23514';
  END IF;

  IF NEW.status = 'published' AND OLD.status <> 'published' THEN
    IF OLD.status <> 'in_review' OR NOT private.is_admin() THEN
      RAISE EXCEPTION 'A publicação exige aprovação administrativa após revisão.' USING ERRCODE = '23514';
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

CREATE TRIGGER guard_content_publication
  BEFORE INSERT OR UPDATE ON public.contents
  FOR EACH ROW EXECUTE FUNCTION private.guard_content_publication();

REVOKE ALL ON FUNCTION private.guard_content_publication()
  FROM PUBLIC, anon, authenticated, service_role;

COMMENT ON TABLE public.contents IS
  'Only published content is readable by students; draft and in-review records are restricted to administrators.';
COMMENT ON COLUMN public.contents.storage_path IS
  'Path within a separately protected Supabase Storage bucket; it is not a public URL.';
