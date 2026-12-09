# Project Safety & Architecture Reference

> **Updated:** December 2026 (Next.js 16.5, React 19, Tailwind CSS v4, Supabase SSR).

This document summarizes the active routes, security boundaries, and hardening controls of the **AI Voice Automation Portfolio & CMS**.

---

## 1. Technical Stack

- **Framework:** Next.js 16.5 (App Router, `src/proxy.ts` edge proxy)
- **UI & Styling:** React 19, Tailwind CSS v4, Radix UI (`Dialog`), Lucide icons
- **Backend / Database:** Supabase SSR (`@supabase/ssr`), `@supabase/supabase-js`, server-only data layer (`src/lib/data/public.ts`)
- **Voice AI Engines:** Vapi (`@vapi-ai/web`), Retell AI (`retell-client-js-sdk`), ElevenLabs (`@elevenlabs/client`)
- **Security Libraries:** `sanitize-html` (AST sanitizer), `zod` v4, Node `crypto` AES-256-GCM + HMAC-SHA256, `server-only`

---

## 2. Active Application Routes

| Path | Access | Notes |
| :--- | :--- | :--- |
| `/` | Public ISR (60s) | Landing page, Estimator, ROI Calculator, Portfolio preview, Insights, FAQ, Consultation form |
| `/portfolio`, `/portfolio/[slug]` | Public ISR (300s) | Filterable project index + shareable/indexable case study pages |
| `/playground` | Public ISR (300s) | Live multi-engine voice sandbox (`?agent=` deep links) |
| `/use-cases`, `/use-cases/[industry]` | Public ISR (300s–3600s) | Industry blueprints with live voice agents + `FAQPage` JSON-LD |
| `/blog`, `/blog/[slug]`, `/rss.xml` | Public ISR (300s–3600s) | Searchable/paginated blog, TOC reader, RSS 2.0 feed |
| `/privacy`, `/terms` | Public Static | Legal disclosures & AI demo disclaimers |
| `/opengraph-image`, `/apple-icon`, `/manifest.webmanifest` | Public Edge/Static | Dynamic OG card, touch icon, PWA manifest |
| `/api/health` | Public Dynamic | Live Supabase probe + env readiness check |
| `/api/leads`, `/api/estimate`, `/api/chat`, `/api/analytics` | Public API | CSRF origin check, multi-bucket rate limits, optional Turnstile |
| `/api/retell/create-web-call`, `/api/elevenlabs/signed-url` | Public Voice Proxy | Server-side allowlisted agent verification + secret lookup |
| `/admin/login` | Public | Multi-bucket brute-force throttling + uniform error messages |
| `/admin/*` (`dashboard`, `content`, `services`, `process-steps`, `tech-stack`, `testimonials`, `portfolio`, `use-cases`, `playground`, `blog`, `media`, `lead-tracker`, `webhooks`, `seo`, `settings`) | Admin Only | Protected by `src/proxy.ts` + `requireAdmin()` + strict CSP |

---

## 3. Core Security Controls

1. **Fail-Closed Admin Auth (`src/lib/auth/admin.ts`, `src/proxy.ts`):** Requires a confirmed email AND either `app_metadata.role === 'admin'` or membership in `ADMIN_EMAILS`. Supports optional MFA (`ADMIN_REQUIRE_MFA=true` requiring `aal2`).
2. **Consolidated RLS (`supabase/migrations/20261209_001_master_hardening_and_pro_upgrades.sql`):** Dynamically drops all legacy permissive policies, enforces `public.is_admin()` (`SET search_path = ''`), restricts secret `site_settings` keys, and scopes `portfolio_media` storage writes to admins.
3. **Secret Protection (`src/lib/server/crypto.ts`, `src/lib/server/secrets.ts`):** Write-only UI fields for API keys & webhook secrets, optional AES-256-GCM encryption at rest (`SECRETS_ENCRYPTION_KEY`), and 30s server-side cache with immediate invalidation on update.
4. **SSRF, XSS, CSRF & CSP Defense:** Full IPv6-expanded SSRF blocking + port 443 enforcement (`src/lib/server/safeFetch.ts`), AST-backed `sanitize-html` (`src/lib/sanitizeHtml.ts`), fail-closed same-origin CSRF checks (`src/lib/server/csrf.ts`), and split strict admin vs. public CSP headers in `next.config.ts`.
