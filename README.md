# AI Voice Automation Portfolio & CMS

Production Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + Supabase SSR platform showcasing live interactive AI voice agents (Vapi, Retell AI, ElevenLabs Conversational AI), dedicated portfolio case studies, industry use-case blueprints, ROI & cost calculators, an AI Blog Studio, and a full Admin CMS + Lead Mini-CRM.

## Highlights

- **Interactive Multi-Engine Voice Playground (`/playground`):** Unified low-latency WebRTC console supporting Vapi, Retell AI, and ElevenLabs with live transcripts, mute toggle, call timer, copy/export transcript, and URL deep-linking (`?agent=`).
- **Shareable Case Studies (`/portfolio`, `/portfolio/[slug]`):** Industry + demo format filtering, rich sanitized HTML case studies, KPIs, gallery artifacts, and `CreativeWork` + `BreadcrumbList` JSON-LD.
- **Dedicated Industry Blueprints (`/use-cases`, `/use-cases/[industry]`):** 12+ vertical blueprints with live voice agent embeds, sample call transcripts, workflows, and `FAQPage` structured data.
- **Blog & Engineering Insights (`/blog`, `/blog/[slug]`, `/rss.xml`):** Search, pagination, sticky Table of Contents, copyable code blocks, reading time, related posts, and valid RSS 2.0 syndication.
- **Full Admin CMS & Mini-CRM (`/admin/*`):**
  - Dashboard with 30-day conversion funnel, 14-day lead velocity sparkline, and webhook health.
  - Lead Tracker CRM with notes, deal value, follow-up reminders, bulk status/delete actions, CSV export, and 1-click email reply templates.
  - Media Library (`/admin/media`) with Supabase Storage orphan detection and safe cleanup.
  - Webhook Manager with per-endpoint HMAC-SHA256 signing (`t=...,v1=...`), exponential backoff retries, and delivery logs.
  - Blog AI News Studio with multi-provider LLMs, persistent custom RSS feeds, autosave draft recovery, scheduled publishing, and split Markdown preview.
- **Hardened Security:** Fail-closed production admin auth + optional MFA (`aal2`), AST-backed `sanitize-html`, strict CSRF origin verification, full IPv6 SSRF protection, multi-bucket rate limiting (Upstash Redis + fallback), optional AES-256-GCM secret encryption at rest, and consolidated Supabase RLS policies.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase URL, anon key, service role key, and `ADMIN_EMAILS`.

3. **Apply the database schema & security migration:**
   Run [`supabase/migrations/20261209_001_master_hardening_and_pro_upgrades.sql`](supabase/migrations/20261209_001_master_hardening_and_pro_upgrades.sql) in the Supabase SQL Editor. It is idempotent and safely reconciles legacy policies, adds CRM/telemetry/media columns, and installs the atomic reorder RPC.

4. **Run the development server:**
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start local development server
- `npm run build` — Production build check
- `npm run start` — Start production server
- `npm run lint` — ESLint check (strict React Compiler rules)
- `npm test` — Run Node native unit test suite (`tests/*.test.ts`)
- `npx tsc --noEmit` — Full TypeScript type check

## Health & Observability

- `GET /api/health` — Live Supabase readiness probe and environment check (returns `200` when healthy, `503` when degraded).
- `POST /api/analytics` — Privacy-friendly anonymous funnel event ingestion feeding the Admin Dashboard.
