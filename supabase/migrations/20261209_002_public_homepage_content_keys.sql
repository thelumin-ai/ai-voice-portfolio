-- ============================================================================
-- Allow anon reads for expanded public homepage & layout content keys
-- Safe & idempotent: only expands the public read allowlist on site_settings
-- (private API keys remain strictly blocked from anon reads).
-- ============================================================================

DO $$
BEGIN
  IF to_regclass('public.site_settings') IS NOT NULL THEN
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
          'playground_app_icons'
        )
      );
  END IF;
END $$;
