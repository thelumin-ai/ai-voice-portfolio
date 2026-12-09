-- ============================================================================
-- Master Security Hardening & Pro Upgrades Migration (Idempotent)
-- Run in Supabase SQL Editor (safe to re-run multiple times).
-- ============================================================================
-- PREREQUISITE STEP 0 (Run once with your real admin login email first):
--
--   UPDATE auth.users
--   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
--   WHERE lower(email) = 'your-admin-email@example.com';
--
-- Also disable public signups in Supabase Dashboard -> Authentication ->
-- Providers -> Email ("Allow new users to sign up" = OFF).
-- ============================================================================

-- 1. Hardened admin check helper with locked search_path
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    COALESCE((auth.jwt() ->> 'role') = 'service_role', false)
    OR COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'superadmin'), false);
$$;

-- Helper trigger for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Schema upgrades (idempotent)
-- 2a. blog_posts: add updated_at + scheduled publishing support
DO $$
BEGIN
  IF to_regclass('public.blog_posts') IS NOT NULL THEN
    ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
    DROP TRIGGER IF EXISTS trg_blog_posts_updated_at ON public.blog_posts;
    CREATE TRIGGER trg_blog_posts_updated_at
      BEFORE UPDATE ON public.blog_posts
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- 2b. portfolio_projects: add slug & updated_at, backfill slugs for existing rows
DO $$
BEGIN
  IF to_regclass('public.portfolio_projects') IS NOT NULL THEN
    ALTER TABLE public.portfolio_projects ADD COLUMN IF NOT EXISTS slug text;
    ALTER TABLE public.portfolio_projects ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

    -- Backfill readable unique slugs for any existing rows without one
    UPDATE public.portfolio_projects
    SET slug = trim(both '-' from regexp_replace(lower(title), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 6)
    WHERE slug IS NULL OR btrim(slug) = '';

    CREATE UNIQUE INDEX IF NOT EXISTS idx_portfolio_projects_slug_unique
      ON public.portfolio_projects (slug)
      WHERE slug IS NOT NULL;

    DROP TRIGGER IF EXISTS trg_portfolio_projects_updated_at ON public.portfolio_projects;
    CREATE TRIGGER trg_portfolio_projects_updated_at
      BEFORE UPDATE ON public.portfolio_projects
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- 2c. use_cases: add voice_agent_url & updated_at
DO $$
BEGIN
  IF to_regclass('public.use_cases') IS NOT NULL THEN
    ALTER TABLE public.use_cases ADD COLUMN IF NOT EXISTS voice_agent_url text;
    ALTER TABLE public.use_cases ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
    DROP TRIGGER IF EXISTS trg_use_cases_updated_at ON public.use_cases;
    CREATE TRIGGER trg_use_cases_updated_at
      BEFORE UPDATE ON public.use_cases
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
  IF to_regclass('public.services') IS NOT NULL THEN
    ALTER TABLE public.services ADD COLUMN IF NOT EXISTS link text;
  END IF;
END $$;

-- 2d. playground_apps: ensure icon_name column exists
DO $$
BEGIN
  IF to_regclass('public.playground_apps') IS NOT NULL THEN
    ALTER TABLE public.playground_apps ADD COLUMN IF NOT EXISTS icon_name text;
  END IF;
END $$;

-- 2e. services: ensure link column exists
DO $$
BEGIN
  IF to_regclass('public.services') IS NOT NULL THEN
    ALTER TABLE public.services ADD COLUMN IF NOT EXISTS link text;
  END IF;
END $$;

-- 2f. leads: Mini-CRM columns (source, estimated_value, notes, next_follow_up_at, metadata)
DO $$
BEGIN
  IF to_regclass('public.leads') IS NOT NULL THEN
    ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source text DEFAULT 'consultation';
    ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS estimated_value numeric;
    ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS notes text;
    ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS next_follow_up_at timestamptz;
    ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_status_check') THEN
      ALTER TABLE public.leads ADD CONSTRAINT leads_status_check CHECK (status IN ('new', 'contacted', 'closed'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_name_len_check') THEN
      ALTER TABLE public.leads ADD CONSTRAINT leads_name_len_check CHECK (char_length(name) <= 150);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_message_len_check') THEN
      ALTER TABLE public.leads ADD CONSTRAINT leads_message_len_check CHECK (message IS NULL OR char_length(message) <= 5000);
    END IF;
  END IF;
END $$;

-- 3. New observability & analytics tables
CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id text NOT NULL,
  webhook_name text NOT NULL,
  event text NOT NULL,
  target_url text NOT NULL,
  status_code integer,
  ok boolean NOT NULL DEFAULT false,
  attempts integer NOT NULL DEFAULT 1,
  duration_ms integer,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name text NOT NULL,
  page_path text NOT NULL DEFAULT '/',
  label text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. DYNAMICALLY DROP ALL LEGACY PERMISSIVE POLICIES ON EVERY TABLE
--    Fixes the v2 bug where legacy "Allow admin ..." USING (true) policies survived
--    alongside new public.is_admin() policies because PostgreSQL ORs permissive policies.
DO $$
DECLARE
  pol record;
  target_tables text[] := ARRAY[
    'site_settings',
    'portfolio_projects',
    'portfolios',
    'leads',
    'blog_posts',
    'testimonials',
    'tech_stack',
    'process_steps',
    'playground_apps',
    'services',
    'use_cases',
    'seo_settings',
    'webhook_deliveries',
    'analytics_events',
    'admin_audit_logs'
  ];
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY target_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      FOR pol IN
        SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = tbl
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', pol.policyname, tbl);
      END LOOP;
    END IF;
  END LOOP;
END $$;

-- 5. Recreate STRICT RLS policies (zero USING(true) authenticated policies)

-- 5a. site_settings: strict allowlist for anon, admin-only for authenticated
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
      'playground_app_icons'
    )
  );

CREATE POLICY "admin_manage_site_settings"
  ON public.site_settings FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5b. portfolio_projects: column-level SELECT for anon (excludes api_key), admin-only manage
REVOKE SELECT ON public.portfolio_projects FROM anon;
GRANT SELECT (
  id,
  slug,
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
  created_at,
  updated_at
) ON public.portfolio_projects TO anon;

CREATE POLICY "anon_read_published_portfolio_projects"
  ON public.portfolio_projects FOR SELECT TO anon
  USING (status = 'published');

CREATE POLICY "admin_manage_portfolio_projects"
  ON public.portfolio_projects FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5c. Legacy public.portfolios (if still present): admin-only
DO $$
BEGIN
  IF to_regclass('public.portfolios') IS NOT NULL THEN
    EXECUTE 'CREATE POLICY "admin_manage_legacy_portfolios" ON public.portfolios FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());';
  END IF;
END $$;

-- 5d. leads: admin-only (public inserts go exclusively via /api/leads & /api/estimate using service role)
CREATE POLICY "admin_manage_leads"
  ON public.leads FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5e. Remaining CMS tables: anon reads published only (blog_posts honors scheduled published_at), admin manages all
CREATE POLICY "anon_read_published_blog_posts"
  ON public.blog_posts FOR SELECT TO anon
  USING (
    status = 'published'
    AND (published_at IS NULL OR published_at <= now())
  );

CREATE POLICY "admin_manage_blog_posts"
  ON public.blog_posts FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'testimonials',
    'tech_stack',
    'process_steps',
    'playground_apps',
    'services',
    'use_cases'
  ]
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO anon USING (status = ''published'');',
        'anon_read_published_' || tbl,
        tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());',
        'admin_manage_' || tbl,
        tbl
      );
    END IF;
  END LOOP;
END $$;

-- 5f. seo_settings: anon read, admin manage
CREATE POLICY "anon_read_seo_settings"
  ON public.seo_settings FOR SELECT TO anon
  USING (true);

CREATE POLICY "admin_manage_seo_settings"
  ON public.seo_settings FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5g. Observability tables: admin read/manage only (writes from server use service role)
CREATE POLICY "admin_manage_webhook_deliveries"
  ON public.webhook_deliveries FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_manage_analytics_events"
  ON public.analytics_events FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_manage_audit_logs"
  ON public.admin_audit_logs FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. Storage bucket `portfolio_media`: reconcile 25 MB cap + full MIME allowlist + drop ALL legacy policies
UPDATE storage.buckets
SET
  public = true,
  file_size_limit = 26214400, -- 25 MB (matches PortfolioForm & AdminImageUpload)
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm',
    'application/json'
  ]
WHERE id = 'portfolio_media';

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND (
        policyname ILIKE '%portfolio%'
        OR qual ILIKE '%portfolio_media%'
        OR with_check ILIKE '%portfolio_media%'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects;', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "public_read_portfolio_media"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'portfolio_media');

CREATE POLICY "admin_insert_portfolio_media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'portfolio_media' AND public.is_admin());

CREATE POLICY "admin_update_portfolio_media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'portfolio_media' AND public.is_admin())
  WITH CHECK (bucket_id = 'portfolio_media' AND public.is_admin());

CREATE POLICY "admin_delete_portfolio_media"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'portfolio_media' AND public.is_admin());

-- 7. CMS status CHECK constraints
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'portfolio_projects',
    'testimonials',
    'tech_stack',
    'process_steps',
    'playground_apps',
    'services',
    'use_cases'
  ]
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = tbl || '_status_check')
    THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (status IN (''published'', ''draft'', ''archived''));',
        tbl,
        tbl || '_status_check'
      );
    END IF;
  END LOOP;

  IF to_regclass('public.blog_posts') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'blog_posts_status_check')
  THEN
    ALTER TABLE public.blog_posts
      ADD CONSTRAINT blog_posts_status_check
      CHECK (status IN ('published', 'draft', 'archived', 'scheduled'));
  END IF;
END $$;

-- 8. Atomic batch reorder RPC (replaces N+1 Promise.all update loops)
CREATE OR REPLACE FUNCTION public.reorder_table_items(
  target_table text,
  ordered_ids uuid[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF target_table NOT IN (
    'portfolio_projects',
    'playground_apps',
    'services',
    'use_cases',
    'testimonials',
    'process_steps',
    'tech_stack'
  ) THEN
    RAISE EXCEPTION 'Invalid target table: %', target_table;
  END IF;

  EXECUTE format(
    'UPDATE public.%I AS t
     SET display_order = ord.idx - 1
     FROM unnest($1) WITH ORDINALITY AS ord(id, idx)
     WHERE t.id = ord.id;',
    target_table
  ) USING ordered_ids;
END;
$$;

-- 9. Performance indexes
CREATE INDEX IF NOT EXISTS idx_leads_created_at_desc ON public.leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads (status);
CREATE INDEX IF NOT EXISTS idx_leads_source ON public.leads (source);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON public.blog_posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_featured_order
  ON public.portfolio_projects (status, is_featured DESC, display_order ASC);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_created_at ON public.webhook_deliveries (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name_created ON public.analytics_events (event_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON public.admin_audit_logs (created_at DESC);

-- 10. Sync live website defaults into empty CMS tables (only runs if a table has 0 rows)
DO $$
BEGIN
  IF to_regclass('public.services') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.services LIMIT 1) THEN
    INSERT INTO public.services (title, description, icon_name, link, status, display_order) VALUES
      ('Inbound Customer Support AI', 'Deploy 24/7 voice agents that handle Tier-1 support, check order statuses via API, and intelligently route complex issues to human agents.', 'Headphones', '/use-cases/customer-support', 'published', 0),
      ('Outbound Sales & Qualification', 'High-volume AI dialers that call leads within 5 seconds of form submission, qualify them against your criteria, and book appointments.', 'PhoneOutgoing', '/use-cases/sales', 'published', 1),
      ('Interactive Voice Response (IVR) 2.0', 'Replace frustrating phone menus with conversational AI that understands natural language and solves problems instantly.', 'MessageSquare', '/use-cases/ivr', 'published', 2),
      ('Automated Appointment Scheduling', 'AI agents that call prospects, find a time that works for everyone, and book directly into your Google Calendar or Calendly.', 'Calendar', '/use-cases/scheduling', 'published', 3),
      ('CRM & ERP Integrations', 'Seamlessly connect AI voice agents to your existing CRM, ERP, or helpdesk systems for real-time data sync and workflow automation.', 'Database', '/use-cases/crm-integration', 'published', 4),
      ('Multi-Language Support', 'Communicate with your global audience effortlessly. Our agents fluidly switch between over 30 languages in real-time.', 'Globe', '/use-cases/multi-language', 'published', 5),
      ('Custom AI Dashboards', 'Get real-time visibility into your agent performance, view call transcripts, and analyze sentiment with custom analytics dashboards.', 'BarChart', '/use-cases/custom-dashboards', 'published', 6);
  END IF;

  IF to_regclass('public.process_steps') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.process_steps LIMIT 1) THEN
    INSERT INTO public.process_steps (title, description, icon_url, status, display_order) VALUES
      ('Consultation & Strategy', 'We analyze your current sales process, identify bottlenecks, and map out where AI voice agents will have the biggest ROI.', 'MessageSquare', 'published', 0),
      ('Conversation Design', 'Crafting the perfect script, objection handling protocols, and dynamic variable routing so the AI sounds human and persuasive.', 'Headphones', 'published', 1),
      ('Voice Agent Development', 'Building the core intelligence using LLMs, text-to-speech engines, and connecting it to our ultra-low latency WebRTC infrastructure.', 'Cpu', 'published', 2),
      ('Testing & Optimization', 'Rigorous stress testing with hundreds of simulated calls to ensure flawless performance and zero hallucinations.', 'Zap', 'published', 3),
      ('Deployment & Automation', 'Connecting the agent to your CRM, calendar, and phone lines. The system goes live and starts handling calls automatically.', 'Rocket', 'published', 4);
  END IF;

  IF to_regclass('public.tech_stack') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.tech_stack LIMIT 1) THEN
    INSERT INTO public.tech_stack (name, category, icon_url, status, display_order) VALUES
      ('Vapi.ai', 'Voice & Chat Infrastructure', '', 'published', 0),
      ('Retell AI', 'Voice & Chat Infrastructure', '', 'published', 1),
      ('ElevenLabs', 'Voice & Chat Infrastructure', '', 'published', 2),
      ('Twilio', 'Voice & Chat Infrastructure', '', 'published', 3),
      ('LiveKit', 'Voice & Chat Infrastructure', '', 'published', 4),
      ('Make.com', 'Automation Engines', '', 'published', 5),
      ('n8n', 'Automation Engines', '', 'published', 6),
      ('Zapier', 'Automation Engines', '', 'published', 7),
      ('Custom Webhooks', 'Automation Engines', '', 'published', 8),
      ('ElevenLabs', 'Voice & Text Generation', '', 'published', 9),
      ('GPT-5 / GPT-4.1', 'Voice & Text Generation', '', 'published', 10),
      ('Deepgram', 'Voice & Text Generation', '', 'published', 11),
      ('Claude Sonnet', 'Voice & Text Generation', '', 'published', 12),
      ('OpenAI Assistants', 'Core Intelligence', '', 'published', 13),
      ('RAG Workflows', 'Core Intelligence', '', 'published', 14),
      ('LangChain', 'Core Intelligence', '', 'published', 15),
      ('GoHighLevel', 'CRM & Integrations', '', 'published', 16),
      ('HubSpot', 'CRM & Integrations', '', 'published', 17),
      ('Google Calendar', 'CRM & Integrations', '', 'published', 18),
      ('Slack', 'CRM & Integrations', '', 'published', 19);
  END IF;
END $$;
