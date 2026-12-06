-- Student essays, append-only versions, and competency-based review feedback.
CREATE TABLE public.essays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (btrim(title) <> ''),
  theme text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.essay_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  essay_id uuid NOT NULL REFERENCES public.essays (id) ON DELETE CASCADE,
  version_number integer NOT NULL CHECK (version_number > 0),
  body text NOT NULL CHECK (btrim(body) <> ''),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT essay_versions_essay_number_key UNIQUE (essay_id, version_number)
);

CREATE TABLE public.essay_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL REFERENCES public.essay_versions (id) ON DELETE CASCADE,
  review_type text NOT NULL
    CHECK (review_type IN ('automated_estimate', 'administrative')),
  overall_feedback text,
  reviewed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.essay_competency_feedback (
  review_id uuid NOT NULL REFERENCES public.essay_reviews (id) ON DELETE CASCADE,
  competency smallint NOT NULL CHECK (competency BETWEEN 1 AND 5),
  feedback text NOT NULL CHECK (btrim(feedback) <> ''),
  PRIMARY KEY (review_id, competency)
);

CREATE INDEX essays_student_created_idx
  ON public.essays (student_id, created_at DESC);
CREATE INDEX essay_versions_essay_created_idx
  ON public.essay_versions (essay_id, created_at DESC);
CREATE INDEX essay_reviews_version_created_idx
  ON public.essay_reviews (version_id, created_at DESC);

ALTER TABLE public.essays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essays FORCE ROW LEVEL SECURITY;
ALTER TABLE public.essay_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essay_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.essay_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essay_reviews FORCE ROW LEVEL SECURITY;
ALTER TABLE public.essay_competency_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.essay_competency_feedback FORCE ROW LEVEL SECURITY;

CREATE POLICY essays_owner_manage
  ON public.essays
  FOR ALL
  TO authenticated
  USING (student_id = (SELECT auth.uid()))
  WITH CHECK (student_id = (SELECT auth.uid()));

CREATE POLICY essay_versions_read_own
  ON public.essay_versions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.essays AS essay
      WHERE essay.id = essay_versions.essay_id
        AND essay.student_id = (SELECT auth.uid())
    )
  );

CREATE POLICY essay_versions_insert_own
  ON public.essay_versions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.essays AS essay
      WHERE essay.id = essay_versions.essay_id
        AND essay.student_id = (SELECT auth.uid())
    )
  );

CREATE POLICY essay_reviews_read_own
  ON public.essay_reviews
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.essay_versions AS essay_version
      JOIN public.essays AS essay
        ON essay.id = essay_version.essay_id
      WHERE essay_version.id = essay_reviews.version_id
        AND essay.student_id = (SELECT auth.uid())
    )
  );

CREATE POLICY essay_reviews_admin_manage
  ON public.essay_reviews
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY essay_competency_feedback_read_own
  ON public.essay_competency_feedback
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.essay_reviews AS review
      JOIN public.essay_versions AS essay_version
        ON essay_version.id = review.version_id
      JOIN public.essays AS essay
        ON essay.id = essay_version.essay_id
      WHERE review.id = essay_competency_feedback.review_id
        AND essay.student_id = (SELECT auth.uid())
    )
  );

CREATE POLICY essay_competency_feedback_admin_manage
  ON public.essay_competency_feedback
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

REVOKE ALL ON TABLE public.essays, public.essay_versions,
  public.essay_reviews, public.essay_competency_feedback
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.essays TO authenticated;
GRANT SELECT, INSERT ON TABLE public.essay_versions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.essay_reviews, public.essay_competency_feedback
  TO authenticated;

COMMENT ON TABLE public.essay_versions IS
  'The client appends versions without directly editing or deleting them. Deleting the parent essay cascades to its versions, reviews and feedback.';
COMMENT ON TABLE public.essay_competency_feedback IS
  'Stores written feedback for ENEM competencies 1-5; numeric scoring remains undefined until the rubric is approved.';
COMMENT ON COLUMN public.essay_reviews.review_type IS
  'Automated feedback is an estimate, not an official ENEM score.';
