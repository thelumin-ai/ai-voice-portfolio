-- ============================================================================
-- Full CMS Editability & Safe RLS Expansion (Idempotent)
-- 1. Adds optional `extended_content` jsonb column to `use_cases` for storing
--    editable deep-dive narratives, scenarios, transcripts, integrations, and
--    accent themes directly on each use-case row.
-- 2. Ensures `updated_at` exists across CMS tables so admin updates never hit
--    missing-column errors.
-- 3. Expands `anon_read_public_site_settings` to include `pages_content`,
--    `legal_content`, and `use_case_rich_overrides` (API keys remain private).
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('public.use_cases') IS NOT NULL THEN
    ALTER TABLE public.use_cases
      ADD COLUMN IF NOT EXISTS extended_content jsonb;
    ALTER TABLE public.use_cases
      ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
  END IF;

  IF to_regclass('public.services') IS NOT NULL THEN
    ALTER TABLE public.services
      ADD COLUMN IF NOT EXISTS link text;
    ALTER TABLE public.services
      ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
  END IF;

  IF to_regclass('public.seo_settings') IS NOT NULL THEN
    ALTER TABLE public.seo_settings
      ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
  END IF;

  IF to_regclass('public.site_settings') IS NOT NULL THEN
    ALTER TABLE public.site_settings
      ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

    DROP POLICY IF EXISTS "anon_read_public_site_settings" ON public.site_settings;

    CREATE POLICY "anon_read_public_site_settings"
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
          'sections_content',
          'estimator_content',
          'roi_content',
          'faq_content',
          'consultation_content',
          'chrome_content',
          'pages_content',
          'legal_content',
          'use_case_rich_overrides',
          'playground_app_icons'
        )
      );
  END IF;
END $$;
