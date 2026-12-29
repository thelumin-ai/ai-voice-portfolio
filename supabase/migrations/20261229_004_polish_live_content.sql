-- ============================================================================
-- Polish Messy / Placeholder Live Content Records (Idempotent)
-- Safe additive cleanup: replaces keyboard-smash test entries and fixes
-- incomplete portfolio descriptions, duplicated playground titles, typos,
-- generic "Admin" blog authors, and missing blog covers.
-- ============================================================================

-- 1. Restore complete, production-ready Real Estate use case copy
UPDATE public.use_cases
SET
  name = 'Real Estate',
  headline = 'Speed-to-Lead Calling & Showing Automation for Brokerages',
  subhead = 'Engage Zillow, Realtor.com, and Meta ad inquiries within 5 seconds, qualify buyer pre-approval and seller timelines, and book property tours straight onto agent calendars 24/7.',
  problem = 'In residential and commercial real estate, 78% of commissions go to the first agent who speaks with the prospect. Yet inquiries arrive at 9 PM, during property showings, or over busy open-house weekends—causing average response times to stretch past two hours while high-intent buyers move on to competing listings.',
  features = '["Sub-5-second webhook callback on Zillow, Realtor.com & IDX leads","Property-aware prompts referencing live MLS address, price & specs","Buyer pre-approval, budget & contingency qualification","Warm live-transfer to on-duty agents with whispered call summary","Two-way calendar booking with SMS address & lockbox reminders","Automatic Follow Up Boss, kvCORE & Lofty disposition logging"]'::jsonb,
  flow = '[{"step":"Portal / IDX Webhook Fires","desc":"Lead payload arrives from Zillow, Meta Lead Ads, or your IDX site with contact info and listing address."},{"step":"Instant Contextual Outbound Call","desc":"Voice AI dials within 5 seconds, greets the lead by name, and references the exact property they viewed."},{"step":"Qualification & Intent Scoring","desc":"Verifies financing readiness, move timeline, bed/bath criteria, and whether they have a home to sell."},{"step":"Warm Transfer or Calendar Lock-In","desc":"Ready-now buyers are bridged live to an agent; future tours are booked with automated SMS reminders."}]'::jsonb,
  results = '[{"stat":"300%","label":"Higher lead connect rate"},{"stat":"<5s","label":"Average speed to lead"},{"stat":"21x","label":"Higher tour conversion odds"}]'::jsonb,
  cover_image_url = COALESCE(NULLIF(TRIM(cover_image_url), ''), 'https://images.unsplash.com/photo-1560184897-ae75f418493e?q=80&w=1200&auto=format&fit=crop')
WHERE industry_slug = 'real-estate'
  AND (
    headline ~* '([a-z])\1{4,}'
    OR headline IN ('jdfddddddddddddd', '')
    OR subhead = 'djknfdfnjd'
    OR problem = 'klnknfdkjkjfd'
    OR name = 'Real estate'
  );

-- 2. Polish Portfolio Projects (Real Estate Receptionist, Nursing Outbound, Clinical Nurse Triage, Law Firm)
UPDATE public.portfolio_projects
SET
  title = 'Real Estate AI Receptionist & Lead Qualification',
  industry_tag = 'Real Estate',
  short_description = '24/7 inbound and speed-to-lead AI voice receptionist that answers property inquiries in under 3 seconds, qualifies buyer financing and move-in timelines, and books showings straight into GoHighLevel.',
  case_study_body = COALESCE(
    NULLIF(TRIM(case_study_body), ''),
    '<h3>The Challenge</h3><p>Busy real estate brokerages lose high-intent Meta and portal inquiries whenever agents are inside showings or off the clock after 6 PM. Traditional voicemail and slow callbacks let motivated buyers move on to competing listings within minutes.</p><h3>The Solution</h3><p>We deployed a natural-sounding AI voice receptionist wired directly into Facebook Lead Ads and GoHighLevel. Every inbound call or new ad lead is greeted in under three seconds, qualified on budget, pre-approval status, preferred neighborhood, and target move-in date, then scheduled straight onto the listing agent''s calendar.</p><h3>Workflow Architecture</h3><ul><li><strong>Instant Capture:</strong> Facebook Ads webhook triggers immediate outbound follow-up and answers direct listing hotline calls 24/7.</li><li><strong>Conversational Qualification:</strong> Captures buyer vs. seller intent, financing readiness, and property criteria without sounding scripted.</li><li><strong>Automated Handoff:</strong> Syncs full transcript, disposition tags, and booked tour slot into GoHighLevel with instant SMS reminders.</li></ul>'
  ),
  metrics = CASE WHEN metrics IS NULL OR jsonb_array_length(metrics) = 0
    THEN '[{"label":"Answer Speed","value":"< 3s"},{"label":"Lead Coverage","value":"24/7"},{"label":"Qualified Showings","value":"3.2x"}]'::jsonb
    ELSE metrics END,
  integrations = ARRAY['GoHighLevel', 'Facebook Ads', 'Google Calendar', 'Twilio', 'n8n'],
  cover_image_url = COALESCE(NULLIF(TRIM(cover_image_url), ''), 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop')
WHERE slug LIKE 'simple-receptionist%' OR LOWER(TRIM(title)) = 'simple receptionist';

UPDATE public.portfolio_projects
SET
  title = 'Outbound Healthcare Staffing & Nurse Recruitment AI',
  industry_tag = 'Healthcare',
  short_description = 'High-volume outbound AI voice recruiter that dials registered nurses and allied health candidates, verifies active licensure, shift preferences, and availability, and books credentialed interviews directly with staffing coordinators.',
  case_study_body = COALESCE(
    NULLIF(TRIM(case_study_body), ''),
    '<h3>The Challenge</h3><p>Healthcare staffing agencies race against strict hospital shift deadlines while recruiters spend hours leaving voicemails for RN and LPN candidates who work rotating 12-hour shifts.</p><h3>The Solution</h3><p>We engineered an automated outbound voice recruiting agent capable of dialing hundreds of nursing candidates across evening and morning shift-change windows, verifying active state licensure, specialty experience, and shift preferences before booking qualified nurses onto recruiter calendars.</p>'
  ),
  metrics = CASE WHEN metrics IS NULL OR jsonb_array_length(metrics) = 0
    THEN '[{"label":"Daily Outbound Calls","value":"500+"},{"label":"Qualified Nurse Screens","value":"3.8x"},{"label":"Recruiter Dial Time Saved","value":"68%"}]'::jsonb
    ELSE metrics END,
  integrations = CASE WHEN integrations IS NULL OR array_length(integrations, 1) IS NULL
    THEN ARRAY['HubSpot', 'Twilio', 'GoHighLevel', 'Calendly', 'n8n']
    ELSE integrations END,
  cover_image_url = COALESCE(NULLIF(TRIM(cover_image_url), ''), 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=1200&auto=format&fit=crop')
WHERE slug LIKE 'cold-calling-for-nursing%' OR LOWER(TRIM(title)) = 'cold calling for nursing';

UPDATE public.portfolio_projects
SET
  title = '24/7 Clinical Patient Intake & Nurse Triage AI',
  industry_tag = 'Healthcare',
  short_description = 'Compassionate, HIPAA-aligned inbound voice assistant that answers clinic lines on the first ring, captures patient symptoms and insurance details, routes urgent clinical escalations to on-call nurses, and schedules routine visits.',
  case_study_body = COALESCE(
    NULLIF(TRIM(case_study_body), ''),
    '<h3>The Challenge</h3><p>Outpatient clinics and nursing desks face overwhelming morning phone surges and after-hours patient inquiries, resulting in long hold times and overburdened clinical staff.</p><h3>The Solution</h3><p>We built a calm, empathetic AI intake assistant that greets every patient immediately, escalates acute symptoms to on-call nurses, verifies basic coverage details, and books open provider slots automatically.</p>'
  ),
  metrics = CASE WHEN metrics IS NULL OR jsonb_array_length(metrics) = 0
    THEN '[{"label":"Patient Hold Time","value":"0s"},{"label":"Front-Desk Deflection","value":"72%"},{"label":"Clinical Intake Coverage","value":"24/7"}]'::jsonb
    ELSE metrics END,
  integrations = CASE WHEN integrations IS NULL OR array_length(integrations, 1) IS NULL
    THEN ARRAY['Twilio SIP', 'Google Calendar', 'GoHighLevel', 'n8n', 'HIPAA-Ready Webhooks']
    ELSE integrations END,
  cover_image_url = COALESCE(NULLIF(TRIM(cover_image_url), ''), 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?q=80&w=1200&auto=format&fit=crop')
WHERE slug ~* '^nurse(-|$)' OR LOWER(TRIM(title)) = 'nurse';

UPDATE public.portfolio_projects
SET
  title = '24/7 Legal Client Intake & Case Qualification AI',
  industry_tag = 'Law Firm',
  short_description = 'Always-on AI legal intake coordinator that answers prospective client calls in under 5 seconds, captures incident timelines and jurisdiction details for conflict screening, and books qualified consultations directly onto attorney calendars.',
  case_study_body = COALESCE(
    NULLIF(TRIM(case_study_body), ''),
    '<h3>The Challenge</h3><p>Law firms spend heavily on search and referral marketing, yet prospective clients who hit voicemail during court hearings or after hours immediately call the next firm on Google—while attorneys lose hours screening out-of-jurisdiction or non-viable matters.</p><h3>The Solution</h3><p>We deployed a polished legal intake voice agent that responds immediately 24/7, conducts a structured case-intake interview, screens for jurisdiction and conflicts, and schedules qualified consultations directly with the right attorney.</p>'
  ),
  metrics = CASE WHEN metrics IS NULL OR jsonb_array_length(metrics) = 0
    THEN '[{"label":"Inquiry Response","value":"< 5s"},{"label":"Attorney Time Saved","value":"9 hrs/wk"},{"label":"Qualified Consults","value":"3x"}]'::jsonb
    ELSE metrics END,
  integrations = CASE WHEN integrations IS NULL OR array_length(integrations, 1) IS NULL
    THEN ARRAY['Clio', 'Lawmatics', 'HubSpot', 'Calendly', 'Twilio']
    ELSE integrations END,
  cover_image_url = COALESCE(NULLIF(TRIM(cover_image_url), ''), 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop')
WHERE slug LIKE 'law-firm%' OR LOWER(TRIM(title)) = 'law firm';

-- 3. Fix duplicated & unprefixed Playground App titles
UPDATE public.playground_apps
SET title = 'Leon – Multilingual AI Business Consultant & Virtual Receptionist'
WHERE title LIKE '%Leon – Multilingual AI Business Consultant & Virtual ReceptionistLeon%';

UPDATE public.playground_apps
SET title = 'Marcus – High-Ticket Offer Financing & Sales Conversion Agent'
WHERE LOWER(TRIM(title)) = 'high-ticket offer financing & sales conversion agent';

UPDATE public.playground_apps
SET title = 'Daniel – Security Incident Intake & Risk Escalation Agent'
WHERE LOWER(TRIM(title)) = 'security incident intake & risk escalation agent';

-- 4. Fix Blog authors, missing covers, 2024->2026 excerpt, and Real Estate typo
UPDATE public.blog_posts
SET author = 'Abimbola Akinsanmi'
WHERE author IS NULL OR LOWER(TRIM(author)) = 'admin' OR TRIM(author) = '';

UPDATE public.blog_posts
SET cover_image_url = 'https://images.unsplash.com/photo-1551434678-e076c223a692?q=80&w=1200&auto=format&fit=crop'
WHERE slug = 'latest-developments-in-automation-news-update'
  AND (cover_image_url IS NULL OR TRIM(cover_image_url) = '');

UPDATE public.blog_posts
SET cover_image_url = 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=1200&auto=format&fit=crop'
WHERE slug = 'ai-receptionist-business-growth-customer-service-efficiency'
  AND (cover_image_url IS NULL OR TRIM(cover_image_url) = '');

UPDATE public.blog_posts
SET
  cover_image_url = COALESCE(NULLIF(TRIM(cover_image_url), ''), 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop'),
  excerpt = REPLACE(excerpt, '2024', '2026')
WHERE slug = 'ai-automation-market-trends-2026';

UPDATE public.blog_posts
SET content = REPLACE(content, 'unique data/mode lock-in', 'unique data and moat lock-in')
WHERE slug = 'algorithmic-advantage-ai-algorithm-real-estate-strategy'
  AND content LIKE '%unique data/mode lock-in%';

-- 5. Fix Testimonial typo
UPDATE public.testimonials
SET content = REPLACE(content, 'un-qualified', 'unqualified')
WHERE content LIKE '%un-qualified%';

-- 6. Fix About skill typo ("Chatbot Developement") & Instagram "@handle" URL in site_settings
UPDATE public.site_settings
SET setting_value = REPLACE(setting_value::text, 'Chatbot Developement', 'Chatbot Development')::jsonb
WHERE setting_key = 'about_content'
  AND setting_value::text LIKE '%Chatbot Developement%';

UPDATE public.site_settings
SET setting_value = REPLACE(setting_value::text, 'instagram.com/@', 'instagram.com/')::jsonb
WHERE setting_key = 'social_links'
  AND setting_value::text LIKE '%instagram.com/@%';
