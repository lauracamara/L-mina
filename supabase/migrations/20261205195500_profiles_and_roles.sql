-- Core user profiles and server-controlled administrative roles.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated, service_role;

CREATE TYPE public.study_mode AS ENUM ('enem', 'concursos');
CREATE TYPE public.learning_level AS ENUM ('basic', 'intermediate', 'advanced', 'exam');
CREATE TYPE public.content_kind AS ENUM (
  'lesson',
  'summary',
  'worked_example',
  'mind_map',
  'video',
  'flashcards',
  'pdf'
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (btrim(display_name) <> ''),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.user_roles (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role_name text NOT NULL CHECK (role_name = 'admin'),
  granted_at timestamptz NOT NULL DEFAULT now(),
  granted_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  PRIMARY KEY (user_id, role_name)
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles FORCE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_insert_own
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY profiles_update_own
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- No client-facing policies or privileges are granted on user_roles.
REVOKE ALL ON TABLE public.user_roles FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT INSERT (id, display_name) ON TABLE public.profiles TO authenticated;
GRANT UPDATE (display_name) ON TABLE public.profiles TO authenticated;

-- SECURITY DEFINER is needed to read the private role table from RLS policies.
-- The fixed empty search_path and qualified table names prevent object shadowing.
CREATE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles AS user_role
    WHERE user_role.user_id = (SELECT auth.uid())
      AND user_role.role_name = 'admin'
  );
$function$;

ALTER FUNCTION private.is_admin() OWNER TO postgres;
REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

COMMENT ON TABLE public.user_roles IS
  'Administrative roles are assigned by the database owner or by a separately authorized mechanism.';
COMMENT ON FUNCTION private.is_admin() IS
  'Checks only the caller''s server-controlled administrative role for use by RLS policies.';
