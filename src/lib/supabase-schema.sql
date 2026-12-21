-- =========================================================================
-- GOWTHAM PANDIYAN // DATA ANALYST PORTFOLIO SCHEMA
-- Supabase PostgreSQL Schema with Row Level Security (RLS)
-- =========================================================================

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. SITE SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'primary',
  name TEXT NOT NULL DEFAULT 'GOWTHAM PANDIYAN',
  professional_title TEXT NOT NULL DEFAULT 'DATA ANALYST',
  bio TEXT NOT NULL,
  secondary_bio TEXT,
  email TEXT NOT NULL DEFAULT 'gowthampandiyan7@gmail.com',
  phone TEXT,
  location TEXT DEFAULT 'Tamil Nadu, India',
  linkedin TEXT,
  github TEXT,
  resume_url TEXT,
  status_badge TEXT DEFAULT 'Actively Modeling & Delivering Projects | Available for Data Analyst Roles',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. SKILLS TABLE
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  proficiency_level TEXT DEFAULT 'Proficient',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PROJECTS TABLE
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  image_url TEXT NOT NULL,
  live_url TEXT,
  github_url TEXT,
  is_featured BOOLEAN DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. EXPERIENCE TABLE
CREATE TABLE IF NOT EXISTS public.experience (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company TEXT NOT NULL,
  job_title TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL DEFAULT 'Present',
  description TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT '{}',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. CONTACT MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Keep optional fields used by the current TypeScript models in sync with
-- existing installations. ADD COLUMN IF NOT EXISTS is safe for reruns and
-- preserves all existing portfolio records.
ALTER TABLE public.skills
  ADD COLUMN IF NOT EXISTS files JSONB NOT NULL DEFAULT '[]'::JSONB;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS long_description TEXT,
  ADD COLUMN IF NOT EXISTS images TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS metrics JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS key_features TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS architecture TEXT,
  ADD COLUMN IF NOT EXISTS video_url TEXT,
  ADD COLUMN IF NOT EXISTS documents JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS gallery JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS video_demo_url TEXT,
  ADD COLUMN IF NOT EXISTS documentation JSONB,
  ADD COLUMN IF NOT EXISTS files JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS links JSONB;

ALTER TABLE public.experience
  ADD COLUMN IF NOT EXISTS summary_headline TEXT,
  ADD COLUMN IF NOT EXISTS work_highlights JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS background_image TEXT,
  ADD COLUMN IF NOT EXISTS files JSONB NOT NULL DEFAULT '[]'::JSONB;

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS inquiry_type TEXT,
  ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS preferred_call BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS confirmation_sent BOOLEAN NOT NULL DEFAULT FALSE;

-- Enable Row Level Security (RLS). Public read policies are created once in
-- the security-hardening section below, after old policy names are removed.
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- =========================================================================
-- SECURITY HARDENING (2026): database-backed administrator authorization
-- =========================================================================
-- Admins are provisioned explicitly by a trusted project owner in the
-- Supabase SQL editor. Never expose service_role credentials in the browser.
CREATE TABLE IF NOT EXISTS public.portfolio_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.portfolio_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.portfolio_admins FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_portfolio_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.portfolio_admins AS admins
    JOIN auth.users AS users ON users.id = admins.user_id
    WHERE admins.user_id = (SELECT auth.uid())
      AND lower(users.email) = 'gowthampandiyan7@gmail.com'
  );
$$;

REVOKE ALL ON FUNCTION public.is_portfolio_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_portfolio_admin() TO authenticated;

-- Remove the former authenticated-user-wide policies.
DROP POLICY IF EXISTS "Admin can update site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admin can modify skills" ON public.skills;
DROP POLICY IF EXISTS "Admin can modify projects" ON public.projects;
DROP POLICY IF EXISTS "Admin can modify experience" ON public.experience;
DROP POLICY IF EXISTS "Admin can read and delete messages" ON public.contact_messages;

-- Make the policy migration safe to re-apply.
DROP POLICY IF EXISTS "Public can view site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Public can view skills" ON public.skills;
DROP POLICY IF EXISTS "Public can view projects" ON public.projects;
DROP POLICY IF EXISTS "Public can view experience" ON public.experience;
DROP POLICY IF EXISTS "Public submit contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Anyone can submit contact message" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins insert site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins update site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins delete site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins insert skills" ON public.skills;
DROP POLICY IF EXISTS "Admins update skills" ON public.skills;
DROP POLICY IF EXISTS "Admins delete skills" ON public.skills;
DROP POLICY IF EXISTS "Admins insert projects" ON public.projects;
DROP POLICY IF EXISTS "Admins update projects" ON public.projects;
DROP POLICY IF EXISTS "Admins delete projects" ON public.projects;
DROP POLICY IF EXISTS "Admins insert experience" ON public.experience;
DROP POLICY IF EXISTS "Admins update experience" ON public.experience;
DROP POLICY IF EXISTS "Admins delete experience" ON public.experience;
DROP POLICY IF EXISTS "Admins read contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins update contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins delete contact messages" ON public.contact_messages;

CREATE POLICY "Public can view site settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can view skills" ON public.skills FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can view projects" ON public.projects FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can view experience" ON public.experience FOR SELECT TO anon, authenticated USING (true);

-- Public visitors can read portfolio content; only explicitly provisioned
-- administrators can insert, update, or delete it.
CREATE POLICY "Admins insert site settings" ON public.site_settings
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins update site settings" ON public.site_settings
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins delete site settings" ON public.site_settings
  FOR DELETE TO authenticated USING ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admins insert skills" ON public.skills
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins update skills" ON public.skills
  FOR UPDATE TO authenticated USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins delete skills" ON public.skills
  FOR DELETE TO authenticated USING ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admins insert projects" ON public.projects
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins update projects" ON public.projects
  FOR UPDATE TO authenticated USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins delete projects" ON public.projects
  FOR DELETE TO authenticated USING ((SELECT public.is_portfolio_admin()));

CREATE POLICY "Admins insert experience" ON public.experience
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins update experience" ON public.experience
  FOR UPDATE TO authenticated USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins delete experience" ON public.experience
  FOR DELETE TO authenticated USING ((SELECT public.is_portfolio_admin()));

-- Public contact form submissions are limited to reasonable field lengths.
-- Only an explicitly provisioned admin can view or mutate messages.
CREATE POLICY "Public submit contact messages" ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    length(trim(name)) BETWEEN 1 AND 120
    AND length(trim(email)) BETWEEN 3 AND 254
    AND length(trim(subject)) BETWEEN 1 AND 200
    AND length(trim(message)) BETWEEN 1 AND 10000
    AND is_read = FALSE
  );
CREATE POLICY "Admins read contact messages" ON public.contact_messages
  FOR SELECT TO authenticated USING ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins update contact messages" ON public.contact_messages
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Admins delete contact messages" ON public.contact_messages
  FOR DELETE TO authenticated USING ((SELECT public.is_portfolio_admin()));


-- =========================================================================
-- INITIAL SEED DATA
-- =========================================================================

INSERT INTO public.site_settings (id, name, professional_title, bio, secondary_bio, email, location, linkedin, github)
VALUES (
  'primary',
  'GOWTHAM PANDIYAN',
  'DATA ANALYST',
  'Data Analyst based in Chennai, actively building data analytics pipelines, interactive Power BI intelligence dashboards, and optimized SQL data warehouses.',
  'Bridging rigorous data architecture with strategic business insights — transforming raw, multi-source records into structured star-schema warehouses, statistical predictive models, and high-impact visual decision platforms.',
  'gowthampandiyan7@gmail.com',
  'Tamil Nadu, India',
  'https://linkedin.com/in/gowtham-pandiyan',
  'https://github.com/gowthampandiyan'
) ON CONFLICT (id) DO NOTHING;

-- Refresh the PostgREST schema cache after creating/updating these tables.
NOTIFY pgrst, 'reload schema';
