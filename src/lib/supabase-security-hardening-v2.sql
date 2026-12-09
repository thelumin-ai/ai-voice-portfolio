-- ============================================================================
-- Security & Performance Hardening Migration v2 (Run in Supabase SQL Editor)
-- ============================================================================
-- IMPORTANT STEP 0 (Run FIRST before applying policies below so you keep access):
-- Replace with your own admin login email from Supabase Auth → Users, then run:
--
--   UPDATE auth.users
--   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
--   WHERE lower(email) = 'your-admin-email@example.com';
--
-- Also turn OFF public signups in Supabase Dashboard → Authentication → Providers → Email
-- ("Allow new users to sign up" = OFF).
-- ============================================================================

-- 1. Admin role check helper (reads server-controlled app_metadata.role JWT claim)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'superadmin'), false);
$$;

-- 2. site_settings: Replace denylist with strict ALLOWLIST for public anon reads
DROP POLICY IF EXISTS "Allow public read site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Allow public read non-secret site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Allow authenticated read all site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Allow authenticated insert site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Allow authenticated update site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Allow authenticated delete site_settings" ON public.site_settings;

CREATE POLICY "Allow anon read public site_settings"
  ON public.site_settings FOR SELECT TO anon
  USING (
    setting_key IN (
      'contact_email',
      'footer_text',
      'admin_brand_name',
      'admin_brand_subtitle',
      'admin_logo_url',
      'social_links',
      'profile_image_url',
      'consultation_provider',
      'consultation_link_upwork',
      'consultation_link_fiverr',
      'consultation_link_calendly',
      'vapi_public_key',
      'hero_content',
      'about_content',
      'problem_content',
      'playground_app_icons'
    )
  );

CREATE POLICY "Allow admin manage site_settings"
  ON public.site_settings FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. portfolio_projects: Prevent anon from reading api_key column directly via PostgREST
--    (Next.js server loaders use SUPABASE_SERVICE_ROLE_KEY to read/redact api_key cleanly)
REVOKE SELECT ON public.portfolio_projects FROM anon;
GRANT SELECT (
  id,
  title,
  industry_tag,
  short_description,
  case_study_body,
  metrics,
  integrations,
  media_files,
  project_type,
  media_url,
  cover_image_url,
  voice_platform,
  status,
  is_featured,
  display_order,
  created_at
) ON public.portfolio_projects TO anon;

DROP POLICY IF EXISTS "Allow public read access to portfolio_projects" ON public.portfolio_projects;
DROP POLICY IF EXISTS "Allow public read published portfolio_projects" ON public.portfolio_projects;
DROP POLICY IF EXISTS "Allow authenticated read all portfolio_projects" ON public.portfolio_projects;
DROP POLICY IF EXISTS "Allow authenticated insert portfolio_projects" ON public.portfolio_projects;
DROP POLICY IF EXISTS "Allow authenticated update portfolio_projects" ON public.portfolio_projects;
DROP POLICY IF EXISTS "Allow authenticated delete portfolio_projects" ON public.portfolio_projects;

CREATE POLICY "Allow anon read published portfolio_projects"
  ON public.portfolio_projects FOR SELECT TO anon
  USING (status = 'published');

CREATE POLICY "Allow admin manage portfolio_projects"
  ON public.portfolio_projects FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. leads: Remove direct public anon INSERT (force all submissions through /api/leads & /api/estimate)
DROP POLICY IF EXISTS "Allow public insert leads" ON public.leads;
DROP POLICY IF EXISTS "Allow authenticated read leads" ON public.leads;
DROP POLICY IF EXISTS "Allow authenticated update leads" ON public.leads;
DROP POLICY IF EXISTS "Allow authenticated delete leads" ON public.leads;

CREATE POLICY "Allow admin manage leads"
  ON public.leads FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_status_check') THEN
    ALTER TABLE public.leads ADD CONSTRAINT leads_status_check CHECK (status IN ('new', 'contacted', 'closed'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_name_len_check') THEN
    ALTER TABLE public.leads ADD CONSTRAINT leads_name_len_check CHECK (char_length(name) <= 150);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_message_len_check') THEN
    ALTER TABLE public.leads ADD CONSTRAINT leads_message_len_check CHECK (message IS NULL OR char_length(message) <= 5000);
  END IF;
END $$;

-- 5. Restrict public anon SELECT on all remaining CMS tables to published rows only,
--    and require public.is_admin() for authenticated writes/draft access
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'blog_posts',
    'testimonials',
    'tech_stack',
    'process_steps',
    'playground_apps',
    'services',
    'use_cases'
  ]
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Allow public read %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Allow public read published %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Allow authenticated all %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Allow authenticated manage %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Allow anon read published %s" ON public.%I;', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Allow admin manage %s" ON public.%I;', tbl, tbl);

      EXECUTE format(
        'CREATE POLICY "Allow anon read published %s" ON public.%I FOR SELECT TO anon USING (status = ''published'');',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Allow admin manage %s" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

-- seo_settings: public read, admin-only write
DROP POLICY IF EXISTS "Allow public read seo_settings" ON public.seo_settings;
DROP POLICY IF EXISTS "Allow authenticated all seo_settings" ON public.seo_settings;
DROP POLICY IF EXISTS "Allow admin manage seo_settings" ON public.seo_settings;

CREATE POLICY "Allow anon read seo_settings"
  ON public.seo_settings FOR SELECT TO anon
  USING (true);

CREATE POLICY "Allow admin manage seo_settings"
  ON public.seo_settings FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Lock down legacy public.portfolios table if it still exists
DO $$
BEGIN
  IF to_regclass('public.portfolios') IS NOT NULL THEN
    ALTER TABLE public.portfolios ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- 6. portfolio_media storage bucket: Restrict allowed MIME types (block SVG/HTML stored XSS)
--    and require public.is_admin() for uploads/deletes
UPDATE storage.buckets
SET
  file_size_limit = 26214400,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'audio/mpeg',
    'audio/wav',
    'audio/mp4',
    'audio/ogg',
    'audio/webm',
    'video/mp4',
    'video/webm',
    'application/json'
  ]
WHERE id = 'portfolio_media';

DROP POLICY IF EXISTS "Allow public read portfolio_media" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated upload portfolio_media" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated update portfolio_media" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete portfolio_media" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin upload portfolio_media" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin update portfolio_media" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin delete portfolio_media" ON storage.objects;

CREATE POLICY "Allow public read portfolio_media"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'portfolio_media');

CREATE POLICY "Allow admin upload portfolio_media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'portfolio_media' AND public.is_admin());

CREATE POLICY "Allow admin update portfolio_media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'portfolio_media' AND public.is_admin())
  WITH CHECK (bucket_id = 'portfolio_media' AND public.is_admin());

CREATE POLICY "Allow admin delete portfolio_media"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'portfolio_media' AND public.is_admin());

-- 7. Composite Performance Indexes for status + order/date queries
CREATE INDEX IF NOT EXISTS idx_portfolio_status_order ON public.portfolio_projects (status, display_order);
CREATE INDEX IF NOT EXISTS idx_blog_status_published ON public.blog_posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status_created ON public.leads (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_created ON public.leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_services_status_order ON public.services (status, display_order);
CREATE INDEX IF NOT EXISTS idx_testimonials_status_order ON public.testimonials (status, display_order);
CREATE INDEX IF NOT EXISTS idx_tech_stack_status_order ON public.tech_stack (status, display_order);
CREATE INDEX IF NOT EXISTS idx_process_steps_status_order ON public.process_steps (status, display_order);
CREATE INDEX IF NOT EXISTS idx_playground_status_order ON public.playground_apps (status, display_order);
CREATE INDEX IF NOT EXISTS idx_use_cases_status_order ON public.use_cases (status, display_order);
