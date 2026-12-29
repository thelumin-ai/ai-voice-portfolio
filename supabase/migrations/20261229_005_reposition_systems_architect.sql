-- ============================================================================
-- Migration 005: Reposition Portfolio to AI Systems Architect, RevOps &
-- Automation Engineer (Additive & Idempotent — Safe to re-run)
-- ============================================================================
-- Run this in Supabase SQL Editor if your live database already has saved
-- voice-only rows in site_settings, seo_settings, services, process_steps,
-- tech_stack, or portfolio_projects.
-- ============================================================================

-- 1. Update public content blocks in site_settings
INSERT INTO public.site_settings (setting_key, setting_value)
VALUES
  (
    'hero_content',
    '{
      "badge": "AI Systems Architect · RevOps & Automation Engineering",
      "headline": "End-to-End Revenue, CRM & AI Systems Built to Scale Operations",
      "subtext": "I architect CRM pipelines, self-hosted automation infrastructure, ERP/accounting integrations, custom Shopify & web tools, and omnichannel AI agents that turn fragmented software into one reliable operating system.",
      "cta_primary": "Book a Systems Audit",
      "cta_secondary": "Explore Systems & Demos",
      "proof_metrics": [
        {"icon": "Database", "value": "CRM & RevOps", "label": "HubSpot · Salesforce · Zoho"},
        {"icon": "Workflow", "value": "ERP & Sync", "label": "n8n · QuickBooks · Xero"},
        {"icon": "Layers", "value": "Self-Hosted", "label": "Docker · Supabase · Next.js"},
        {"icon": "Radio", "value": "AI Layer", "label": "Retell · ElevenLabs · Twilio"}
      ]
    }'::jsonb
  ),
  (
    'about_content',
    '{
      "name": "Abimbola Akinsanmi",
      "title": "AI Systems Architect & RevOps Engineer",
      "bio": [
        "I''m Abimbola Akinsanmi, an AI Systems Architect, RevOps & Automation Engineer helping businesses turn disconnected CRMs, accounting software, storefronts, and communication channels into one cohesive operating system.",
        "Instead of fragile point-to-point hacks, I build clean CRM data schemas, self-hosted n8n & Docker infrastructure, QuickBooks/Xero ERP syncs, custom Shopify & Next.js tooling, and CRM-connected AI agents you fully own."
      ],
      "skills": [
        "CRM Implementation & RevOps (HubSpot, Salesforce, Zoho)",
        "Self-Hosted Infrastructure (Docker, Dokploy, n8n, Supabase)",
        "Workflow Automation & ERP Sync (QuickBooks, Xero, PostgreSQL)",
        "Shopify 2.0, Custom Web Apps & Omnichannel AI Agents"
      ],
      "cta_text": "Book a Systems Audit",
      "linkedin_text": "Connect on LinkedIn"
    }'::jsonb
  ),
  (
    'problem_content',
    '{
      "headline": "Disconnected Tools & Point-to-Point Hacks Break Under Growth",
      "description": "Fragile no-code zaps, duplicate CRM records, and manual spreadsheet handoffs silently leak <strong>revenue and engineering hours</strong> every week as your operations scale.",
      "solution_title": "Systems Over Point-to-Point Hacks",
      "solution_text": "I architect unified operating systems—built on clean CRM data schemas, staging databases, webhook HMAC security, error-retry logic, modular APIs, self-hosted stacks, and omnichannel AI agents engineered to run reliably at scale."
    }'::jsonb
  ),
  (
    'sections_content',
    '{
      "solutions": {
        "title_prefix": "Core Systems &",
        "title_highlight": "Engineering Pillars",
        "subtitle": "End-to-end RevOps, workflow automation, ERP sync, custom web engineering, self-hosted stacks, and omnichannel AI built to scale cleanly."
      },
      "use_cases": {
        "title_prefix": "Industry",
        "title_highlight": "System Blueprints",
        "subtitle": "See how different sectors combine CRM workflows, backend automation, and omnichannel AI agents to scale operations."
      },
      "portfolio": {
        "title_prefix": "Selected Systems &",
        "title_highlight": "Interactive Demos",
        "subtitle": "Production CRM pipelines, ERP/accounting syncs, Shopify builds, self-hosted stacks, and CRM-connected AI agents."
      },
      "testimonials": {
        "title_prefix": "Client",
        "title_highlight": "Success Stories",
        "subtitle": "Don''t just take my word for it. Hear from operations and revenue teams that scaled with unified CRM, automation, and AI systems."
      },
      "how_it_works": {
        "title_prefix": "Systems Over",
        "title_highlight": "Point-to-Point Hacks",
        "subtitle": "An engineering-first blueprint built on clean CRM schemas, staging databases, webhook HMAC security, and full self-hosted ownership."
      },
      "tech_stack": {
        "title_prefix": "Powered by a",
        "title_highlight": "Full-Stack Ecosystem",
        "subtitle": "Uniting CRM, ERP, e-commerce, self-hosted infrastructure, and omnichannel AI into one fault-tolerant stack."
      },
      "latest_insights": {
        "title_prefix": "Latest",
        "title_highlight": "Engineering Insights",
        "subtitle": "Deep dives into RevOps data schemas, n8n & ERP sync pipelines, self-hosted infrastructure, and omnichannel AI architectures."
      }
    }'::jsonb
  ),
  (
    'estimator_content',
    '{
      "title_prefix": "Scope Your",
      "title_highlight": "Systems Architecture",
      "subtitle": "Answer 3 quick questions to get a transparent implementation ballpark for your CRM, automation, web, or AI stack.",
      "use_cases": [
        {"id": "crm_revops", "label": "CRM Implementation & RevOps", "icon": "Database", "desc": "HubSpot, Salesforce, Zoho & GoHighLevel pipelines & routing", "base": 2200},
        {"id": "automation", "label": "Workflow & ERP / Finance Sync", "icon": "GitBranch", "desc": "n8n/Make pipelines, QuickBooks/Xero & Supabase/Postgres sync", "base": 2000},
        {"id": "shopify_web", "label": "Shopify & Custom Web Apps", "icon": "ShoppingCart", "desc": "Shopify 2.0 extensions, fitment engines & Next.js apps", "base": 2500},
        {"id": "omnichannel_ai", "label": "Omnichannel AI Agents", "icon": "Bot", "desc": "Voice, chat & SMS agents synced directly to your CRM", "base": 1800}
      ],
      "features": [
        {"id": "selfHosted", "label": "Self-Hosted Docker Stack", "desc": "Private Ubuntu VPS with n8n, Baserow, Listmonk & Cal.com", "cost": 650},
        {"id": "erpSync", "label": "ERP & Accounting Sync", "desc": "Two-way invoicing and ledger sync with QuickBooks or Xero", "cost": 550},
        {"id": "webhookSecurity", "label": "Webhook HMAC & Retries", "desc": "Signed webhooks, staging DBs, dead-letter queues & alerts", "cost": 400},
        {"id": "voiceSmsLayer", "label": "Voice, Chat & SMS Layer", "desc": "Retell AI, ElevenLabs, Twilio & WhatsApp CRM execution", "cost": 600},
        {"id": "dashboard", "label": "Custom Ops Dashboard", "desc": "Next.js portal for live pipeline KPIs, logs & reporting", "cost": 750},
        {"id": "crmMigration", "label": "CRM Migration & Schema", "desc": "Clean data modeling, deduplication & zero-downtime import", "cost": 500}
      ],
      "timelines": [
        {"id": "rush", "label": "Priority (1–2 weeks)", "multiplier": 1.35, "note": "+35% priority sprint"},
        {"id": "normal", "label": "Standard (3–4 weeks)", "multiplier": 1.0, "note": ""},
        {"id": "flexible", "label": "Flexible (5–8 weeks)", "multiplier": 0.9, "note": "10% flexible savings"}
      ],
      "proposal_heading": "Get your detailed architecture proposal",
      "proposal_subtext": "I''ll review your scope and send a tailored roadmap and exact quote within 24 hours.",
      "submit_label": "Get My Proposal →",
      "success_heading": "You''re all set!",
      "success_subtext": "I''ll review your requirements and send a detailed architecture proposal to your inbox within 24 hours."
    }'::jsonb
  ),
  (
    'roi_content',
    '{
      "badge": "ROI & Savings Calculator",
      "title_prefix": "Stop Overpaying for",
      "title_highlight": "Manual Operations",
      "subtitle": "See how much labor and SaaS overhead you save by unifying CRM ops, accounting syncs, self-hosted workflows, and omnichannel AI agents.",
      "default_calls": 250,
      "default_tasks": 100,
      "default_wage": 25,
      "working_days": 22,
      "minutes_per_call": 3,
      "minutes_per_task": 5,
      "human_overhead_pct": 25,
      "voice_cost_per_min": 0.18,
      "workflow_cost_per_run": 0.02,
      "overhead_note": "Includes 25% human hiring overhead (taxes, software).",
      "ai_cost_note": "Calculated at $0.18/AI-voice minute & $0.02/n8n run.",
      "cta_label": "Book a Systems Audit & Save",
      "cta_footnote": "Custom CRM, workflow automation, self-hosted stack & AI systems tailored to your business."
    }'::jsonb
  ),
  (
    'faq_content',
    '{
      "title_prefix": "Frequently Asked",
      "title_highlight": "Questions",
      "subtitle": "Straight engineering answers on CRM schemas, self-hosted infrastructure, integrations, security, and timelines.",
      "items": [
        {"question": "What systems do you architect beyond AI voice agents?", "answer": "Voice and messaging AI is just one front-end execution layer. I design full revenue and operations stacks: CRM implementation & RevOps, fault-tolerant n8n/Make pipelines, QuickBooks/Xero accounting automation, Shopify 2.0 Theme App Extensions, custom Next.js/Python web apps, and private self-hosted Docker stacks."},
        {"question": "Which CRMs, ERPs, databases, and platforms do you integrate?", "answer": "Every architecture connects cleanly via modular APIs and webhooks to HubSpot, Salesforce, Zoho CRM, Pipedrive, GoHighLevel, QuickBooks, Xero, Shopify, Supabase, PostgreSQL, Airtable, Cal.com, and Twilio—plus Retell AI, Vapi, ElevenLabs, and WhatsApp API."},
        {"question": "Why choose a self-hosted stack over standard SaaS subscriptions?", "answer": "Running open-source stacks (n8n, Baserow, Listmonk, Cal.com) via Docker and Dokploy on your own Ubuntu VPS eliminates per-seat and per-task SaaS bloat, removes rate-limit ceilings, and gives your organization 100% ownership of customer and financial data."},
        {"question": "How do you prevent automations from breaking silently?", "answer": "Instead of fragile point-to-point zaps, every pipeline uses normalized CRM data schemas, Supabase/PostgreSQL staging tables, HMAC webhook signature verification, idempotency keys, automated error-retry logic, and dead-letter alerting."},
        {"question": "How long does a typical systems engagement take?", "answer": "Core CRM/RevOps architectures, ERP sync pipelines, or self-hosted VPS stacks typically ship in 2 to 4 weeks. Larger custom Shopify 2.0 apps, Next.js portals, or multi-layer omnichannel AI deployments are delivered in transparent weekly milestones."},
        {"question": "How are engagements scoped and priced?", "answer": "Projects are scoped by architectural pillar—typically starting from $1,800 to $5,000+ for production builds with clean handoff documentation. All infrastructure, cloud, and API accounts stay directly under your ownership with zero hidden vendor markup."}
      ]
    }'::jsonb
  ),
  (
    'consultation_content',
    '{
      "headline": "Turn Fragmented Software Into One Operating System",
      "subtext": "Book a systems audit to map your CRM & RevOps architecture, ERP/accounting sync, Shopify or custom web build, self-hosted stack, or omnichannel AI layer.",
      "submit_label": "Book a Systems Audit",
      "success_title": "Audit Request Sent!",
      "success_message": "Thanks for reaching out. I''ll review your stack and reply within 24 hours to schedule our systems audit.",
      "message_placeholder": "Which track fits best? CRM Implementation & RevOps (HubSpot / Salesforce / Zoho), Workflow Automation & ERP / Accounting Sync, Shopify & Custom Web / App Dev, Self-Hosted Infrastructure & Docker Stacks, or Omnichannel AI Agents (Voice, Chat & SMS)..."
    }'::jsonb
  ),
  (
    'chrome_content',
    '{
      "navbar_cta_label": "Book a Systems Audit",
      "nav_links": [
        {"href": "/", "label": "Home"},
        {"href": "/playground", "label": "Playground"},
        {"href": "/use-cases", "label": "Use Cases"},
        {"href": "/portfolio", "label": "Portfolio"},
        {"href": "/#solutions", "label": "Solutions"},
        {"href": "/#estimator", "label": "Estimator"},
        {"href": "/blog", "label": "Blog"}
      ],
      "footer_tagline": "AI Systems Architecture, RevOps & Workflow Engineering — uniting CRM pipelines, ERP sync, custom apps, and omnichannel AI.",
      "footer_solutions_heading": "Solutions",
      "footer_solutions_links": [
        {"href": "/#solutions", "label": "CRM & RevOps Systems"},
        {"href": "/use-cases/crm-integration", "label": "Workflow & ERP Sync"},
        {"href": "/portfolio", "label": "Shopify & Custom Apps"},
        {"href": "/playground", "label": "Omnichannel AI Agents"}
      ],
      "footer_explore_heading": "Explore",
      "footer_explore_links": [
        {"href": "/portfolio", "label": "Portfolio"},
        {"href": "/playground", "label": "Interactive Demos"},
        {"href": "/use-cases", "label": "Use Cases"},
        {"href": "/blog", "label": "Blog & Insights"},
        {"href": "/#about", "label": "About"}
      ],
      "footer_cta_heading": "Start Here",
      "footer_cta_subtext": "Ready to unify your operations?",
      "footer_cta_label": "Book a Systems Audit",
      "chatbot_title": "Systems Architecture Assistant",
      "chatbot_subtitle": "RevOps, Automation & AI Engineering",
      "chatbot_welcome_message": "Hi there! I''m Abimbola''s Systems Assistant.\n\nAsk me about CRM & RevOps (HubSpot, Salesforce, Zoho), n8n & QuickBooks/Xero sync, Shopify & Next.js apps, self-hosted Docker stacks, or omnichannel AI agents—or test live CRM-connected demos in /playground.",
      "chatbot_quick_replies": [
        {"text": "How do you architect CRM & ERP syncs?", "type": "crm"},
        {"text": "Tell me about self-hosted Docker & n8n stacks", "type": "tech"},
        {"text": "How do AI agents sync live with CRMs?", "type": "voice"},
        {"text": "Book a systems audit", "type": "lead"}
      ]
    }'::jsonb
  ),
  (
    'pages_content',
    '{
      "blog_title_prefix": "Insights &",
      "blog_title_highlight": "Architecture Notes",
      "blog_subtitle": "System architectures, engineering teardowns, and production lessons across RevOps, automation, and AI.",
      "blog_author_bio": "AI Systems Architect, RevOps & Automation Engineer specializing in CRM pipelines, self-hosted n8n/Docker infrastructure, ERP/accounting integrations, Shopify & Next.js apps, and omnichannel AI agents.",
      "blog_cta_heading": "Want a resilient system architected like this?",
      "blog_cta_subtext": "Book a systems audit to map your CRM schema, ERP sync, self-hosted stack, or omnichannel AI execution layer.",
      "blog_cta_button": "Book a Systems Audit",
      "blog_sidebar_title": "Interactive AI Demos",
      "blog_sidebar_text": "Test CRM-connected omnichannel AI agents and real-time tool calling in your browser.",
      "portfolio_title_prefix": "Selected Systems &",
      "portfolio_title_highlight": "Interactive Demos",
      "portfolio_subtitle": "Open any card for an architecture preview, interactive demo, or full technical case study.",
      "portfolio_cta_heading": "Need a similar system architected for your team?",
      "portfolio_cta_subtext": "We engineer CRM pipelines, ERP/accounting syncs, custom Shopify & web apps, self-hosted stacks, and omnichannel AI agents.",
      "portfolio_cta_button": "Book a Systems Audit",
      "playground_title_prefix": "Interactive",
      "playground_title_highlight": "AI Agent Demos",
      "playground_subtitle": "Test omnichannel AI agents live in your browser—engineered as a CRM-connected execution layer with HMAC webhook verification, lead qualification, database persistence, and automated follow-up.",
      "playground_latency_label": "~400ms",
      "playground_security_label": "HMAC Webhooks & TLS Sync",
      "playground_cta_heading": "Want this AI layer wired into your CRM & ops stack?",
      "playground_cta_subtext": "HMAC webhook verification, Supabase persistence, CRM lead routing, and automated follow-up in 2–4 weeks.",
      "playground_cta_button": "Book a Systems Audit",
      "playground_popup_title": "Ready to Connect This to Your Stack?",
      "playground_popup_text": "Let''s wire an omnichannel AI execution layer directly into your CRM, n8n pipelines, and database.",
      "playground_popup_button": "Book a Systems Audit",
      "use_cases_title_prefix": "Industry",
      "use_cases_title_highlight": "System Blueprints",
      "use_cases_subtitle": "Every sector has its own CRM schema, qualification logic, and operational stack. Select an industry below to explore its end-to-end automation architecture, API integrations, and omnichannel AI execution layer."
    }'::jsonb
  )
ON CONFLICT (setting_key) DO UPDATE
SET setting_value = EXCLUDED.setting_value, updated_at = NOW();

-- 2. Update homepage & core page SEO rows if present
INSERT INTO public.seo_settings (page_path, title, description, keywords)
VALUES
  (
    '/',
    'AI Systems Architect | RevOps, CRM, Workflow Automation & AI Agents',
    'AI Systems Architect, RevOps & Automation Engineer building CRM pipelines, self-hosted automation stacks, ERP/accounting sync, custom Shopify & web apps, and omnichannel AI agents.',
    'AI Systems Architect, RevOps Engineer, CRM Automation, HubSpot, Salesforce, Zoho CRM, n8n, QuickBooks, Xero, Shopify Engineering, Docker, Supabase, Next.js, Retell AI, ElevenLabs'
  ),
  (
    '/portfolio',
    'Selected Systems & Interactive Demos | Abimbola.AI',
    'Production CRM pipelines, ERP/accounting syncs, custom Shopify & web builds, self-hosted Docker stacks, and omnichannel AI demos.',
    'Systems Architecture Portfolio, Shopify Fitment Engine, EV Invoicing Pipeline, Self-Hosted Docker n8n, Omnichannel AI Agents'
  ),
  (
    '/playground',
    'Interactive AI Agent Demos | Abimbola.AI',
    'Test CRM-connected omnichannel AI agents live in your browser with HMAC webhook verification, database persistence, and automated follow-up.',
    'Interactive AI Demos, CRM-Connected AI Agents, Retell AI, ElevenLabs, Vapi, Twilio, n8n Webhooks'
  )
ON CONFLICT (page_path) DO UPDATE
SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  keywords = EXCLUDED.keywords,
  updated_at = NOW();
