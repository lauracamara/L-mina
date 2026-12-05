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
  CONSTRAINT contents_body_or_storage_check
    CHECK (
      (body IS NOT NULL AND btrim(body) <> '')
      OR (storage_path IS NOT NULL AND btrim(storage_path) <> '')
    ),
  CONSTRAINT contents_published_at_check
    CHECK (status <> 'published' OR published_at IS NOT NULL)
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
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.subjects, public.topics, public.contents
  TO authenticated;

COMMENT ON TABLE public.contents IS
  'Only published content is readable by students; draft and in-review records are restricted to administrators.';
COMMENT ON COLUMN public.contents.storage_path IS
  'Path within a separately protected Supabase Storage bucket; it is not a public URL.';
