/**
 * Shared content hygiene, placeholder-gibberish detection, and curated
 * production copy upgrades for messy or half-finished CMS records.
 */

const KNOWN_VOWELLESS_TOKENS = new Set([
  'crm',
  'erp',
  'ivr',
  'sms',
  'b2b',
  'b2c',
  'sdr',
  'sdrs',
  'sql',
  'html',
  'http',
  'https',
  'json',
  'pdf',
  'csv',
  'kpi',
  'kpis',
  'mlo',
  'mlos',
  'nmls',
  'fnol',
  'hvac',
  'rma',
  'llm',
  'llms',
  'sip',
  'pstn',
  'dtmf',
  'cti',
  'csr',
  'csrs',
  'ltv',
  'dnc',
  'tcpa',
  'gdpr',
  'tls',
  'ssl',
  'sla',
  'rss',
  'url',
  'urls',
  'n8n',
  '3cx',
  '24/7',
  'hrs',
  'wk',
  'wks',
  'yr',
  'yrs',
  'pm',
  'am',
  'ms',
  's',
  'k',
  'm',
  'x',
  'vs',
  'dr',
  'mr',
  'ms',
  'st',
  'rd',
  'ave',
  'blvd',
  'hq',
  'cx',
  'rx',
  'fx',
  'qa',
  'tv',
  'pr',
  'hr',
  'it',
  'ai',
  'ui',
  'ux',
  'id',
  'ip',
  'gb',
  'mb',
  'kb',
  'kwh',
])

/**
 * Conservatively detects obvious keyboard-smash test placeholders (e.g.
 * "jdfddddddddddddd", "djknfdfnjd", "dfdfdf", "khl;j'dflhkld;f", "tyuiuytrtyuiuytrtyuytr")
 * while never flagging normal English copy, stats, or domain acronyms.
 */
export function isPlaceholderGibberish(raw?: string | null): boolean {
  const text = (raw || '').trim()
  if (!text) return false

  // 1. 5+ repeated identical letters (e.g. "jdfddddddddddddd", "aaaaaaa")
  if (/([a-z])\1{4,}/i.test(text)) return true

  // Multi-word sentences are evaluated token by token only if short/weird
  const tokens = text.split(/\s+/).filter(Boolean)

  if (tokens.length === 1) {
    const clean = text.toLowerCase()
    const lettersOnly = clean.replace(/[^a-z]/g, '')
    if (lettersOnly.length < 3) return false
    if (KNOWN_VOWELLESS_TOKENS.has(clean) || KNOWN_VOWELLESS_TOKENS.has(lettersOnly)) {
      return false
    }

    // Semicolon/apostrophe jammed inside consonant mash like "khl;j'dflhkld;f"
    if (/[;']/.test(text) && !/[aeiou]/i.test(lettersOnly) && lettersOnly.length >= 4) {
      return true
    }

    // Single token of 4+ pure letters with ZERO vowels (e.g. "dfdf", "djknfdfnjd", "klnknfdkjkjfd")
    if (lettersOnly.length >= 4 && !/[aeiouy]/i.test(lettersOnly)) {
      return true
    }

    // Repeated 2-letter consonant mash like "dfdfdf" or "ghghgh"
    if (/^([a-z]{2})\1{1,}$/i.test(lettersOnly) && !/[aeiou]/i.test(lettersOnly)) {
      return true
    }

    // Long single-word keyboard-row mashing like "tyuiuytrtyuiuytrtyuytr" or "u9jhjkhjjjhhj"
    if (lettersOnly.length >= 10) {
      const uniqueRatio = new Set(lettersOnly).size / lettersOnly.length
      if (uniqueRatio <= 0.42 && /(?:qwerty|asdf|zxcv|tyui|uiop|ghjk|dfgh|cvbn|ytr|jhj|kjk|dfd)/i.test(lettersOnly)) {
        return true
      }
      if (/^[a-z0-9]{10,}$/i.test(clean) && /[0-9]/.test(clean) && !/[aeiou]/i.test(lettersOnly)) {
        return true
      }
    }
  }

  return false
}

/**
 * Deduplicates accidentally double-pasted titles (e.g. "Leon – AgentLeon – Agent" -> "Leon – Agent").
 */
export function deduplicateRepeatedTitle(raw?: string | null): string {
  const text = (raw || '').trim()
  if (text.length < 12) return text
  if (text.length % 2 === 0) {
    const half = text.length / 2
    const left = text.slice(0, half).trim()
    const right = text.slice(half).trim()
    if (left && left === right) return left
  }
  const match = /^(.{8,}?)\s+\1$/.exec(text)
  if (match) return match[1].trim()
  return text
}

/**
 * Normalizes inconsistent or duplicate industry tags across portfolio cards and filters.
 */
export function normalizeIndustryTag(raw?: string | null): string {
  const t = (raw || '').trim()
  const lower = t.toLowerCase()
  if (!t || t.length < 2 || lower === 'testing' || lower === 'test') {
    return 'AI Automation'
  }
  if (lower === 'health' || lower === 'health care' || lower === 'healthcare') {
    return 'Healthcare'
  }
  if (lower === 'real estate' || lower === 'realestate') {
    return 'Real Estate'
  }
  if (lower === 'law firm' || lower === 'legal') {
    return 'Law Firm'
  }
  return t
}

/**
 * Normalizes known brand casing typos in integration lists.
 */
export function normalizeIntegrationName(raw: string): string {
  const t = raw.trim()
  if (!t) return ''
  if (/^gohighlevel$/i.test(t)) return 'GoHighLevel'
  if (/^hubspot$/i.test(t)) return 'HubSpot'
  if (/^elevenlabs$/i.test(t)) return 'ElevenLabs'
  if (/^vapi\.?ai$/i.test(t)) return 'Vapi.ai'
  return t
}

/**
 * Strips accidental `/@handle` on Instagram URLs so links resolve cleanly instead of 404ing.
 */
export function normalizeSocialProfileUrl(platform: string, raw?: string | null): string {
  const trimmed = (raw || '').trim()
  if (!trimmed) return ''
  if (platform === 'instagram') {
    return trimmed.replace(/^(https?:\/\/(?:www\.)?instagram\.com\/)@+/i, '$1')
  }
  return trimmed
}

/**
 * Cleanly summarizes long or multi-paragraph text for cards at a word boundary
 * (never chopping mid-word like "When a potent..." or dumping raw headings).
 */
export function summarizeCardDescription(raw?: string | null, maxChars = 185): string {
  const cleaned = (raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\b(?:Key Features|Business Value|Tools and Integrations|Portfolio CTA)\s*:?[\s\S]*$/i, '')
    .replace(/[#*_`>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return ''
  if (cleaned.length <= maxChars) return cleaned

  const sliced = cleaned.slice(0, maxChars)
  const lastSpace = sliced.lastIndexOf(' ')
  const cut = lastSpace > Math.floor(maxChars * 0.65) ? sliced.slice(0, lastSpace) : sliced
  return `${cut.replace(/[.,;:!?-]+$/, '').trim()}…`
}

/**
 * Fixes known typos in About skill tags on display.
 */
export function polishAboutSkill(skill: string): string {
  return polishBrandText(skill)
}

/**
 * Normalizes legacy brand inconsistencies, typos, and conflicting rollout timelines
 * across DB-stored CMS fields (so old Supabase records stay aligned with site-wide standards).
 */
export function polishBrandText(raw?: string | null): string {
  const text = raw || ''
  if (!text) return ''
  return text
    .replace(/\bTemitope\s+Abimbola\b/gi, 'Abimbola Akinsanmi')
    .replace(/\bDevelopement\b/g, 'Development')
    .replace(/\bdevelopement\b/g, 'development')
    .replace(/\b(?:in\s+)?under\s+14\s+days\b/gi, 'in 2 to 4 weeks')
    .replace(/\bwithin\s+14\s+days\b/gi, 'within 2 to 4 weeks')
    .replace(/\bunder\s+two\s+weeks\b/gi, 'in 2 to 4 weeks')
}

/**
 * Replaces legacy copyright strings with the canonical Luminous Automation brand line.
 */
export function polishFooterCopyright(raw?: string | null, year = new Date().getFullYear()): string {
  const fallback = `© ${year} Abimbola.AI — Luminous Automation`
  const trimmed = (raw || '').trim()
  if (!trimmed) return fallback
  if (/abimbola\s+portfolio|ai\s+voice\s+portfolio/i.test(trimmed)) {
    return fallback
  }
  return polishBrandText(trimmed)
}

/**
 * Upgrades legacy homepage SEO title overrides (e.g. "AI Voice Portfolio") stored in Supabase.
 */
export function polishHomeSeoTitle(raw?: string | null): string {
  const canonical = 'Abimbola Akinsanmi — AI Systems Architect, Voice AI & RevOps Engineering'
  const trimmed = (raw || '').trim()
  if (!trimmed || /^ai\s+voice\s+portfolio\b/i.test(trimmed) || /^abimbola\s+portfolio\b/i.test(trimmed)) {
    return canonical
  }
  return polishBrandText(trimmed)
}

/**
 * Declutters untouched legacy default nav lists (which included redundant Home, Estimator, Blog)
 * to the focused 5-link SaaS architecture navigation while preserving deliberate custom edits.
 */
export function polishPrimaryNavLinks(
  links?: Array<{ label: string; href: string }> | null
): Array<{ label: string; href: string }> {
  const canonical = [
    { href: '/solutions', label: 'Solutions' },
    { href: '/use-cases', label: 'Use Cases' },
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/playground', label: 'Playground' },
    { href: '/about', label: 'About' },
  ]
  if (!Array.isArray(links) || links.length === 0) return canonical

  const hrefSet = new Set(links.map((l) => (l.href || '').trim().toLowerCase()))
  const isLegacyDefaultNav =
    hrefSet.has('/') &&
    (hrefSet.has('/#estimator') || hrefSet.has('/#solutions')) &&
    hrefSet.has('/playground') &&
    hrefSet.has('/portfolio')

  if (isLegacyDefaultNav) {
    return canonical
  }
  return links
}

export interface PolishedPortfolioPreset {
  match: (row: { slug?: string | null; title?: string | null; short_description?: string | null }) => boolean
  title: string
  industry_tag: string
  short_description: string
  case_study_body: string
  metrics: Array<{ label: string; value: string }>
  integrations: string[]
  cover_image_url: string
}

export const POLISHED_PORTFOLIO_UPGRADES: readonly PolishedPortfolioPreset[] = [
  {
    match: (row) =>
      /simple-receptionist/i.test(row.slug || '') ||
      /^simple receptionist$/i.test((row.title || '').trim()),
    title: 'Real Estate AI Receptionist & Lead Qualification',
    industry_tag: 'Real Estate',
    short_description:
      '24/7 inbound and speed-to-lead AI voice receptionist that answers property inquiries in under 3 seconds, qualifies buyer financing and move-in timelines, and books showings straight into GoHighLevel.',
    case_study_body:
      '<h3>The Challenge</h3><p>Busy real estate brokerages lose high-intent Meta and portal inquiries whenever agents are inside showings or off the clock after 6 PM. Traditional voicemail and slow callbacks let motivated buyers move on to competing listings within minutes.</p><h3>The Solution</h3><p>We deployed a natural-sounding AI voice receptionist wired directly into Facebook Lead Ads and GoHighLevel. Every inbound call or new ad lead is greeted in under three seconds, qualified on budget, pre-approval status, preferred neighborhood, and target move-in date, then scheduled straight onto the listing agent’s calendar.</p><h3>Workflow Architecture</h3><ul><li><strong>Instant Capture:</strong> Facebook Ads webhook triggers immediate outbound follow-up and answers direct listing hotline calls 24/7.</li><li><strong>Conversational Qualification:</strong> Captures buyer vs. seller intent, financing readiness, and property criteria without sounding scripted.</li><li><strong>Automated Handoff:</strong> Syncs full transcript, disposition tags, and booked tour slot into GoHighLevel with instant SMS reminders.</li></ul>',
    metrics: [
      { label: 'Answer Speed', value: '< 3s' },
      { label: 'Lead Coverage', value: '24/7' },
      { label: 'Qualified Showings', value: '3.2x' },
    ],
    integrations: ['GoHighLevel', 'Facebook Ads', 'Google Calendar', 'Twilio', 'n8n'],
    cover_image_url:
      'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop',
  },
  {
    match: (row) =>
      /cold-calling-for-nursing/i.test(row.slug || '') ||
      /^cold calling for nursing$/i.test((row.title || '').trim()),
    title: 'Outbound Healthcare Staffing & Nurse Recruitment AI',
    industry_tag: 'Healthcare',
    short_description:
      'High-volume outbound AI voice recruiter that dials registered nurses and allied health candidates, verifies active licensure, shift preferences, and availability, and books credentialed interviews directly with staffing coordinators.',
    case_study_body:
      '<h3>The Challenge</h3><p>Healthcare staffing agencies race against strict hospital shift deadlines while recruiters spend hours leaving voicemails for RN and LPN candidates who work rotating 12-hour shifts.</p><h3>The Solution</h3><p>We engineered an automated outbound voice recruiting agent capable of dialing hundreds of nursing candidates across evening and morning shift-change windows. The agent introduces open travel and per-diem contracts warmly, confirms active state licensure, specialty experience (ICU, ER, Med-Surg), preferred shift schedules, and target pay rate before booking qualified nurses onto recruiter calendars.</p><h3>Measurable Impact</h3><ul><li><strong>Zero Bottlenecks:</strong> Concurrent outbound screening eliminates manual cold-dial burnout for staffing teams.</li><li><strong>Structured Candidate Data:</strong> Licensure state, specialty, and start date sync automatically to the ATS/CRM after every call.</li><li><strong>Higher Show Rates:</strong> Instant SMS confirmation links allow candidates to upload credentials before their recruiter call.</li></ul>',
    metrics: [
      { label: 'Daily Outbound Calls', value: '500+' },
      { label: 'Qualified Nurse Screens', value: '3.8x' },
      { label: 'Recruiter Dial Time Saved', value: '68%' },
    ],
    integrations: ['HubSpot', 'Twilio', 'GoHighLevel', 'Calendly', 'n8n'],
    cover_image_url:
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=1200&auto=format&fit=crop',
  },
  {
    match: (row) =>
      /^nurse(?:-[a-z0-9]+)?$/i.test(row.slug || '') || /^nurse$/i.test((row.title || '').trim()),
    title: '24/7 Clinical Patient Intake & Nurse Triage AI',
    industry_tag: 'Healthcare',
    short_description:
      'Compassionate, HIPAA-aligned inbound voice assistant that answers clinic lines on the first ring, captures patient symptoms and insurance details, routes urgent clinical escalations to on-call nurses, and schedules routine visits.',
    case_study_body:
      '<h3>The Challenge</h3><p>Outpatient clinics and nursing desks face overwhelming morning phone surges and after-hours patient inquiries, resulting in 15-minute hold times, abandoned calls, and overburdened clinical staff.</p><h3>The Solution</h3><p>We built a calm, empathetic AI intake assistant that greets every patient immediately, distinguishes urgent symptoms requiring live on-call nurse escalation from routine scheduling or prescription refill requests, verifies basic coverage details, and books open provider slots automatically.</p><h3>Key Safeguards</h3><ul><li><strong>Urgent Escalation Protocol:</strong> Immediately provides emergency guidance or warm-transfers acute cases to the on-call clinical desk.</li><li><strong>Zero Hold Queues:</strong> Answers unlimited concurrent patient calls during peak Monday-morning volume.</li><li><strong>Clean EHR Handoff:</strong> Delivers structured intake notes and appointment confirmations directly to clinic operations.</li></ul>',
    metrics: [
      { label: 'Patient Hold Time', value: '0s' },
      { label: 'Front-Desk Deflection', value: '72%' },
      { label: 'Clinical Intake Coverage', value: '24/7' },
    ],
    integrations: ['Twilio SIP', 'Google Calendar', 'GoHighLevel', 'n8n', 'HIPAA-Ready Webhooks'],
    cover_image_url:
      'https://images.unsplash.com/photo-1584982751601-97dcc096659c?q=80&w=1200&auto=format&fit=crop',
  },
  {
    match: (row) =>
      /^law-firm/i.test(row.slug || '') || /^law firm$/i.test((row.title || '').trim()),
    title: '24/7 Legal Client Intake & Case Qualification AI',
    industry_tag: 'Law Firm',
    short_description:
      'Always-on AI legal intake coordinator that answers prospective client calls in under 5 seconds, captures incident timelines and jurisdiction details for conflict screening, and books qualified consultations directly onto attorney calendars.',
    case_study_body:
      '<h3>The Challenge</h3><p>Law firms spend heavily on search and referral marketing, yet prospective clients who hit voicemail during court hearings or after hours immediately call the next firm on Google—while attorneys lose hours screening out-of-jurisdiction or non-viable matters.</p><h3>The Solution</h3><p>We deployed a polished legal intake voice agent that responds immediately 24/7, conducts a structured, empathetic case-intake interview (practice area, incident date, jurisdiction, and opposing party names for conflict checks), and schedules qualified prospects straight with the right attorney while logging a complete case brief to the firm’s CRM.</p><h3>Key Features &amp; Business Value</h3><ul><li><strong>Instant First-Ring Response:</strong> Captures high-value legal inquiries day, night, and weekends with zero missed leads.</li><li><strong>Conflict &amp; Eligibility Screening:</strong> Filters out-of-scope inquiries gracefully and routes qualified cases by practice area.</li><li><strong>Attorney-Ready Case Briefs:</strong> Structured call summaries, transcripts, and contact records sync automatically to Clio, Lawmatics, or HubSpot.</li></ul>',
    metrics: [
      { label: 'Inquiry Response', value: '< 5s' },
      { label: 'Attorney Time Saved', value: '9 hrs/wk' },
      { label: 'Qualified Consults', value: '3x' },
    ],
    integrations: ['Clio', 'Lawmatics', 'HubSpot', 'Calendly', 'Twilio'],
    cover_image_url:
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop',
  },
]

export const POLISHED_BLOG_COVERS_BY_SLUG: Record<string, string> = {
  'latest-developments-in-automation-news-update':
    'https://images.unsplash.com/photo-1551434678-e076c223a692?q=80&w=1200&auto=format&fit=crop',
  'ai-receptionist-business-growth-customer-service-efficiency':
    'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=1200&auto=format&fit=crop',
  'ai-automation-market-trends-2026':
    'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop',
  'algorithmic-advantage-ai-algorithm-real-estate-strategy':
    'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop',
}

export function getFallbackBlogCover(slug?: string | null, title?: string | null): string {
  const s = (slug || '').trim().toLowerCase()
  if (s && POLISHED_BLOG_COVERS_BY_SLUG[s]) {
    return POLISHED_BLOG_COVERS_BY_SLUG[s]
  }
  const combined = `${s} ${(title || '').toLowerCase()}`
  if (/real[- ]?estate|property|housing|brokerage/.test(combined)) {
    return 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop'
  }
  if (/voice|eleven|dictation|call|receptionist|phone|vapi|retell/.test(combined)) {
    return 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=1200&auto=format&fit=crop'
  }
  if (/market|trend|roi|analytics|growth|strategy/.test(combined)) {
    return 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop'
  }
  if (/health|clinic|nurse|medical|patient/.test(combined)) {
    return 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=1200&auto=format&fit=crop'
  }
  return 'https://images.unsplash.com/photo-1551434678-e076c223a692?q=80&w=1200&auto=format&fit=crop'
}

export function polishBlogContent(slug: string, raw?: string | null): string {
  const text = raw || ''
  if (!text) return ''
  let out = text.replace(/unique data\/mode lock-in/gi, 'unique data and moat lock-in')
  if (slug === 'ai-automation-market-trends-2026') {
    out = out.replace(/\b2024 and beyond\b/gi, '2026 and beyond')
  }
  return out
}

export function polishTestimonialContent(raw?: string | null): string {
  return (raw || '').replace(/\bun-qualified\b/gi, 'unqualified')
}

const LEGACY_VOICE_STEP_TITLES = new Set([
  'consultation & strategy',
  'conversation design',
  'voice agent development',
  'testing & optimization',
  'deployment & automation',
])

/**
 * Detects untouched legacy AI-voice-only process step seed rows so the public
 * site and Admin cleanup can seamlessly upgrade them to the broader systems
 * delivery process without ever touching genuine custom user-authored steps.
 */
export function isLegacyVoiceOnlyProcessStep(step: {
  title?: string | null
  description?: string | null
}): boolean {
  const title = (step.title || '').trim().toLowerCase()
  const desc = (step.description || '').trim().toLowerCase()
  if (!LEGACY_VOICE_STEP_TITLES.has(title)) return false
  return (
    desc.includes('ai voice agents') ||
    desc.includes('text-to-speech') ||
    desc.includes('simulated calls') ||
    desc.includes('phone lines') ||
    desc.includes('perfect script')
  )
}

export function isLegacyVoiceOnlyProcessSteps(
  steps?: Array<{ title?: string | null; description?: string | null }> | null
): boolean {
  if (!Array.isArray(steps) || steps.length === 0) return false
  return steps.filter(isLegacyVoiceOnlyProcessStep).length >= 3
}

export function getFallbackPortfolioCover(industryTag?: string | null): string {
  const norm = normalizeIndustryTag(industryTag).toLowerCase()
  if (norm.includes('e-commerce') || norm.includes('ecommerce') || norm.includes('shopify')) {
    return 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=1200&auto=format&fit=crop'
  }
  if (norm.includes('erp') || norm.includes('finance') || norm.includes('invoic')) {
    return 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?q=80&w=1200&auto=format&fit=crop'
  }
  if (norm.includes('infra') || norm.includes('docker') || norm.includes('self-hosted')) {
    return 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop'
  }
  if (norm.includes('revops')) {
    return 'https://images.unsplash.com/photo-1551434678-e076c223a692?q=80&w=1200&auto=format&fit=crop'
  }
  if (norm.includes('real estate')) {
    return 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop'
  }
  if (norm.includes('health')) {
    return 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=1200&auto=format&fit=crop'
  }
  if (norm.includes('law') || norm.includes('legal')) {
    return 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop'
  }
  if (norm.includes('solar')) {
    return 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?q=80&w=1200&auto=format&fit=crop'
  }
  return 'https://images.unsplash.com/photo-1556761175-b413da4baf72?q=80&w=1200&auto=format&fit=crop'
}
