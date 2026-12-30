export interface HeroProofMetric {
  icon: string
  value: string
  label: string
}

export interface HeroContent {
  badge: string
  show_badge: boolean
  headline: string
  subtext: string
  cta_primary: string
  cta_secondary: string
  proof_metrics: HeroProofMetric[]
}

export interface AboutContent {
  name: string
  title: string
  bio: string[]
  skills: string[]
  cta_text: string
  linkedin_text: string
}

export interface ProblemContent {
  headline: string
  description: string
  solution_title: string
  solution_text: string
}

export interface SectionHeadingContent {
  title_prefix: string
  title_highlight: string
  subtitle: string
}

export interface HomepageSectionsContent {
  solutions: SectionHeadingContent
  use_cases: SectionHeadingContent
  portfolio: SectionHeadingContent
  testimonials: SectionHeadingContent
  how_it_works: SectionHeadingContent
  tech_stack: SectionHeadingContent
  latest_insights: SectionHeadingContent
}

export interface EstimatorUseCaseItem {
  id: string
  label: string
  desc: string
  base: number
  icon: string
}

export interface EstimatorFeatureItem {
  id: string
  label: string
  desc: string
  cost: number
}

export interface EstimatorTimelineItem {
  id: string
  label: string
  multiplier: number
  note: string
}

export interface EstimatorContent {
  title_prefix: string
  title_highlight: string
  subtitle: string
  use_cases: EstimatorUseCaseItem[]
  features: EstimatorFeatureItem[]
  timelines: EstimatorTimelineItem[]
  proposal_heading: string
  proposal_subtext: string
  submit_label: string
  success_heading: string
  success_subtext: string
}

export interface RoiCalculatorContent {
  badge: string
  title_prefix: string
  title_highlight: string
  subtitle: string
  default_calls: number
  default_tasks: number
  default_wage: number
  working_days: number
  minutes_per_call: number
  minutes_per_task: number
  human_overhead_pct: number
  voice_cost_per_min: number
  workflow_cost_per_run: number
  overhead_note: string
  ai_cost_note: string
  cta_label: string
  cta_footnote: string
}

export interface FaqItemContent {
  question: string
  answer: string
}

export interface FaqContent {
  title_prefix: string
  title_highlight: string
  subtitle: string
  items: FaqItemContent[]
}

export interface ConsultationContent {
  headline: string
  subtext: string
  submit_label: string
  success_title: string
  success_message: string
  message_placeholder: string
}

export interface NavLinkItem {
  label: string
  href: string
}

export interface ChatbotQuickReply {
  text: string
  type: 'tech' | 'crm' | 'voice' | 'lead'
}

export interface ChromeContent {
  navbar_cta_label: string
  nav_links: NavLinkItem[]
  footer_tagline: string
  footer_solutions_heading: string
  footer_solutions_links: NavLinkItem[]
  footer_explore_heading: string
  footer_explore_links: NavLinkItem[]
  footer_cta_heading: string
  footer_cta_subtext: string
  footer_cta_label: string
  chatbot_title: string
  chatbot_subtitle: string
  chatbot_welcome_message: string
  chatbot_quick_replies: ChatbotQuickReply[]
}

export interface SubPagesContent {
  blog_title_prefix: string
  blog_title_highlight: string
  blog_subtitle: string
  blog_author_bio: string
  blog_cta_heading: string
  blog_cta_subtext: string
  blog_cta_button: string
  blog_sidebar_title: string
  blog_sidebar_text: string
  portfolio_title_prefix: string
  portfolio_title_highlight: string
  portfolio_subtitle: string
  portfolio_cta_heading: string
  portfolio_cta_subtext: string
  portfolio_cta_button: string
  playground_title_prefix: string
  playground_title_highlight: string
  playground_subtitle: string
  playground_latency_label: string
  playground_security_label: string
  playground_cta_heading: string
  playground_cta_subtext: string
  playground_cta_button: string
  playground_popup_title: string
  playground_popup_text: string
  playground_popup_button: string
  use_cases_title_prefix: string
  use_cases_title_highlight: string
  use_cases_subtitle: string
}

export interface LegalContent {
  privacy_badge: string
  privacy_title: string
  privacy_last_updated: string
  privacy_body: string
  terms_title: string
  terms_last_updated: string
  terms_body: string
}

export interface SiteContentBundle {
  hero: HeroContent
  about: AboutContent
  problem: ProblemContent
  sections: HomepageSectionsContent
  estimator: EstimatorContent
  roi: RoiCalculatorContent
  faq: FaqContent
  consultation: ConsultationContent
  chrome: ChromeContent
  pages: SubPagesContent
  legal: LegalContent
}

export const CONTENT_SETTING_KEYS = [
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
] as const

export const defaultHeroContent: HeroContent = {
  badge: 'AI Systems Architect · RevOps & Automation Engineering',
  show_badge: false,
  headline: 'End-to-End Revenue, CRM & AI Systems Built to Scale Operations',
  subtext:
    'I architect CRM pipelines, self-hosted automation infrastructure, ERP/accounting integrations, custom Shopify & web tools, and omnichannel AI agents that turn fragmented software into one reliable operating system.',
  cta_primary: 'Book a Systems Audit',
  cta_secondary: 'Explore Systems & Demos',
  proof_metrics: [
    { icon: 'Database', value: 'CRM & RevOps', label: 'HubSpot · Salesforce · Zoho' },
    { icon: 'Workflow', value: 'ERP & Sync', label: 'n8n · QuickBooks · Xero' },
    { icon: 'Layers', value: 'Self-Hosted', label: 'Docker · Supabase · Next.js' },
    { icon: 'Radio', value: 'AI Layer', label: 'Retell · ElevenLabs · Twilio' },
  ],
}

export const defaultAboutContent: AboutContent = {
  name: 'Abimbola Akinsanmi',
  title: 'AI Systems Architect & RevOps Engineer',
  bio: [
    "I'm Abimbola Akinsanmi, an AI Systems Architect, RevOps & Automation Engineer helping businesses turn disconnected CRMs, accounting software, storefronts, and communication channels into one cohesive operating system.",
    'Instead of fragile point-to-point hacks, I build clean CRM data schemas, self-hosted n8n & Docker infrastructure, QuickBooks/Xero ERP syncs, custom Shopify & Next.js tooling, and CRM-connected AI agents you fully own.',
  ],
  skills: [
    'CRM Implementation & RevOps (HubSpot, Salesforce, Zoho)',
    'Self-Hosted Infrastructure (Docker, Dokploy, n8n, Supabase)',
    'Workflow Automation & ERP Sync (QuickBooks, Xero, PostgreSQL)',
    'Shopify 2.0, Custom Web Apps & Omnichannel AI Agents',
  ],
  cta_text: 'Book a Systems Audit',
  linkedin_text: 'Connect on LinkedIn',
}

export const defaultProblemContent: ProblemContent = {
  headline: 'Disconnected Tools & Point-to-Point Hacks Break Under Growth',
  description:
    'Fragile no-code zaps, duplicate CRM records, and manual spreadsheet handoffs silently leak <strong>revenue and engineering hours</strong> every week as your operations scale.',
  solution_title: 'Systems Over Point-to-Point Hacks',
  solution_text:
    'I architect unified operating systems—built on clean CRM data schemas, staging databases, webhook HMAC security, error-retry logic, modular APIs, self-hosted stacks, and omnichannel AI agents engineered to run reliably at scale.',
}

export const defaultSectionsContent: HomepageSectionsContent = {
  solutions: {
    title_prefix: 'Core Systems &',
    title_highlight: 'Engineering Pillars',
    subtitle:
      'End-to-end RevOps, workflow automation, ERP sync, custom web engineering, self-hosted stacks, and omnichannel AI built to scale cleanly.',
  },
  use_cases: {
    title_prefix: 'Industry',
    title_highlight: 'System Blueprints',
    subtitle:
      'See how different sectors combine CRM workflows, backend automation, and omnichannel AI agents to scale operations.',
  },
  portfolio: {
    title_prefix: 'Selected Systems &',
    title_highlight: 'Interactive Demos',
    subtitle:
      'Production CRM pipelines, ERP/accounting syncs, Shopify builds, self-hosted stacks, and CRM-connected AI agents.',
  },
  testimonials: {
    title_prefix: 'Client',
    title_highlight: 'Success Stories',
    subtitle:
      "Don't just take my word for it. Hear from operations and revenue teams that scaled with unified CRM, automation, and AI systems.",
  },
  how_it_works: {
    title_prefix: 'How Our',
    title_highlight: 'Process Works',
    subtitle:
      'A structured 5-step engineering process—from systems audit and schema design to integration, reliability testing, and full-ownership handoff.',
  },
  tech_stack: {
    title_prefix: 'Powered by a',
    title_highlight: 'Full-Stack Ecosystem',
    subtitle:
      'Uniting CRM, ERP, e-commerce, self-hosted infrastructure, and omnichannel AI into one fault-tolerant stack.',
  },
  latest_insights: {
    title_prefix: 'Latest',
    title_highlight: 'Engineering Insights',
    subtitle:
      'Deep dives into RevOps data schemas, n8n & ERP sync pipelines, self-hosted infrastructure, and omnichannel AI architectures.',
  },
}

export const defaultEstimatorContent: EstimatorContent = {
  title_prefix: 'Scope Your',
  title_highlight: 'Systems Architecture',
  subtitle:
    'Answer 3 quick questions to get a transparent implementation ballpark for your CRM, automation, web, or AI stack.',
  use_cases: [
    {
      id: 'crm_revops',
      label: 'CRM Implementation & RevOps',
      icon: 'Database',
      desc: 'HubSpot, Salesforce, Zoho & GoHighLevel pipelines & routing',
      base: 2200,
    },
    {
      id: 'automation',
      label: 'Workflow & ERP / Finance Sync',
      icon: 'GitBranch',
      desc: 'n8n/Make pipelines, QuickBooks/Xero & Supabase/Postgres sync',
      base: 2000,
    },
    {
      id: 'shopify_web',
      label: 'Shopify & Custom Web Apps',
      icon: 'ShoppingCart',
      desc: 'Shopify 2.0 extensions, fitment engines & Next.js apps',
      base: 2500,
    },
    {
      id: 'omnichannel_ai',
      label: 'Omnichannel AI Agents',
      icon: 'Bot',
      desc: 'Voice, chat & SMS agents synced directly to your CRM',
      base: 1800,
    },
  ],
  features: [
    {
      id: 'selfHosted',
      label: 'Self-Hosted Docker Stack',
      desc: 'Private Ubuntu VPS with n8n, Baserow, Listmonk & Cal.com',
      cost: 650,
    },
    {
      id: 'erpSync',
      label: 'ERP & Accounting Sync',
      desc: 'Two-way invoicing and ledger sync with QuickBooks or Xero',
      cost: 550,
    },
    {
      id: 'webhookSecurity',
      label: 'Webhook HMAC & Retries',
      desc: 'Signed webhooks, staging DBs, dead-letter queues & alerts',
      cost: 400,
    },
    {
      id: 'voiceSmsLayer',
      label: 'Voice, Chat & SMS Layer',
      desc: 'Retell AI, ElevenLabs, Twilio & WhatsApp CRM execution',
      cost: 600,
    },
    {
      id: 'dashboard',
      label: 'Custom Ops Dashboard',
      desc: 'Next.js portal for live pipeline KPIs, logs & reporting',
      cost: 750,
    },
    {
      id: 'crmMigration',
      label: 'CRM Migration & Schema',
      desc: 'Clean data modeling, deduplication & zero-downtime import',
      cost: 500,
    },
  ],
  timelines: [
    { id: 'rush', label: 'Priority (1–2 weeks)', multiplier: 1.35, note: '+35% priority sprint' },
    { id: 'normal', label: 'Standard (3–4 weeks)', multiplier: 1.0, note: '' },
    { id: 'flexible', label: 'Flexible (5–8 weeks)', multiplier: 0.9, note: '10% flexible savings' },
  ],
  proposal_heading: 'Get your detailed architecture proposal',
  proposal_subtext:
    "I'll review your scope and send a tailored roadmap and exact quote within 24 hours.",
  submit_label: 'Get My Proposal →',
  success_heading: "You're all set!",
  success_subtext:
    "I'll review your requirements and send a detailed architecture proposal to your inbox within 24 hours.",
}

export const defaultRoiContent: RoiCalculatorContent = {
  badge: 'ROI & Savings Calculator',
  title_prefix: 'Stop Overpaying for',
  title_highlight: 'Manual Operations',
  subtitle:
    'See how much labor and SaaS overhead you save by unifying CRM ops, accounting syncs, self-hosted workflows, and omnichannel AI agents.',
  default_calls: 250,
  default_tasks: 100,
  default_wage: 25,
  working_days: 22,
  minutes_per_call: 3,
  minutes_per_task: 5,
  human_overhead_pct: 25,
  voice_cost_per_min: 0.18,
  workflow_cost_per_run: 0.02,
  overhead_note: 'Includes 25% human hiring overhead (taxes, software).',
  ai_cost_note: 'Calculated at $0.18/AI-voice minute & $0.02/n8n run.',
  cta_label: 'Book a Systems Audit & Save',
  cta_footnote: 'Custom CRM, workflow automation, self-hosted stack & AI systems tailored to your business.',
}

export const defaultFaqContent: FaqContent = {
  title_prefix: 'Frequently Asked',
  title_highlight: 'Questions',
  subtitle:
    'Straight engineering answers on CRM schemas, self-hosted infrastructure, integrations, security, and timelines.',
  items: [
    {
      question: 'What systems do you architect beyond AI voice agents?',
      answer:
        'Voice and messaging AI is just one front-end execution layer. I design full revenue and operations stacks: CRM implementation & RevOps, fault-tolerant n8n/Make pipelines, QuickBooks/Xero accounting automation, Shopify 2.0 Theme App Extensions, custom Next.js/Python web apps, and private self-hosted Docker stacks.',
    },
    {
      question: 'Which CRMs, ERPs, databases, and platforms do you integrate?',
      answer:
        'Every architecture connects cleanly via modular APIs and webhooks to HubSpot, Salesforce, Zoho CRM, Pipedrive, GoHighLevel, QuickBooks, Xero, Shopify, Supabase, PostgreSQL, Airtable, Cal.com, and Twilio—plus Retell AI, Vapi, ElevenLabs, and WhatsApp API.',
    },
    {
      question: 'Why choose a self-hosted stack over standard SaaS subscriptions?',
      answer:
        'Running open-source stacks (n8n, Baserow, Listmonk, Cal.com) via Docker and Dokploy on your own Ubuntu VPS eliminates per-seat and per-task SaaS bloat, removes rate-limit ceilings, and gives your organization 100% ownership of customer and financial data.',
    },
    {
      question: 'How do you prevent automations from breaking silently?',
      answer:
        'Instead of fragile point-to-point zaps, every pipeline uses normalized CRM data schemas, Supabase/PostgreSQL staging tables, HMAC webhook signature verification, idempotency keys, automated error-retry logic, and dead-letter alerting.',
    },
    {
      question: 'How long does a typical systems engagement take?',
      answer:
        'Core CRM/RevOps architectures, ERP sync pipelines, or self-hosted VPS stacks typically ship in 2 to 4 weeks. Larger custom Shopify 2.0 apps, Next.js portals, or multi-layer omnichannel AI deployments are delivered in transparent weekly milestones.',
    },
    {
      question: 'How are engagements scoped and priced?',
      answer:
        'Projects are scoped by architectural pillar—typically starting from $1,800 to $5,000+ for production builds with clean handoff documentation. All infrastructure, cloud, and API accounts stay directly under your ownership with zero hidden vendor markup.',
    },
  ],
}

export const defaultConsultationContent: ConsultationContent = {
  headline: 'Turn Fragmented Software Into One Operating System',
  subtext:
    'Book a systems audit to map your CRM & RevOps architecture, ERP/accounting sync, Shopify or custom web build, self-hosted stack, or omnichannel AI layer.',
  submit_label: 'Book a Systems Audit',
  success_title: 'Audit Request Sent!',
  success_message:
    "Thanks for reaching out. I'll review your stack and reply within 24 hours to schedule our systems audit.",
  message_placeholder:
    'Which track fits best? CRM Implementation & RevOps (HubSpot / Salesforce / Zoho), Workflow Automation & ERP / Accounting Sync, Shopify & Custom Web / App Dev, Self-Hosted Infrastructure & Docker Stacks, or Omnichannel AI Agents (Voice, Chat & SMS)...',
}

export const defaultChromeContent: ChromeContent = {
  navbar_cta_label: 'Book a Systems Audit',
  nav_links: [
    { href: '/solutions', label: 'Solutions' },
    { href: '/use-cases', label: 'Use Cases' },
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/playground', label: 'Playground' },
    { href: '/about', label: 'About' },
  ],
  footer_tagline:
    'AI Systems Architecture, RevOps & Workflow Engineering — uniting CRM pipelines, ERP sync, custom apps, and omnichannel AI.',
  footer_solutions_heading: 'Solutions',
  footer_solutions_links: [
    { href: '/solutions', label: 'All Systems & Solutions' },
    { href: '/use-cases/crm-integration', label: 'CRM, ERP & RevOps Sync' },
    { href: '/use-cases/real-estate', label: 'Real Estate Speed-to-Lead' },
    { href: '/portfolio', label: 'Shopify & Custom Apps' },
    { href: '/playground', label: 'Omnichannel AI Agents' },
  ],
  footer_explore_heading: 'Explore',
  footer_explore_links: [
    { href: '/about', label: 'About Abimbola' },
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/playground', label: 'Interactive Demos' },
    { href: '/use-cases', label: 'Use Cases' },
    { href: '/#estimator', label: 'Project Estimator' },
    { href: '/blog', label: 'Blog & Insights' },
  ],
  footer_cta_heading: 'Start Here',
  footer_cta_subtext: 'Ready to unify your operations?',
  footer_cta_label: 'Book a Systems Audit',
  chatbot_title: 'Systems Architecture Assistant',
  chatbot_subtitle: 'RevOps, Automation & AI Engineering',
  chatbot_welcome_message:
    "Hi there! I'm Abimbola's Systems Assistant.\n\nAsk me about CRM & RevOps (HubSpot, Salesforce, Zoho), n8n & QuickBooks/Xero sync, Shopify & Next.js apps, self-hosted Docker stacks, or omnichannel AI agents—or test live CRM-connected demos in /playground.",
  chatbot_quick_replies: [
    { text: 'How do you architect CRM & ERP syncs?', type: 'crm' },
    { text: 'Tell me about self-hosted Docker & n8n stacks', type: 'tech' },
    { text: 'How do AI agents sync live with CRMs?', type: 'voice' },
    { text: 'Book a systems audit', type: 'lead' },
  ],
}

export const defaultSubPagesContent: SubPagesContent = {
  blog_title_prefix: 'Insights &',
  blog_title_highlight: 'Architecture Notes',
  blog_subtitle:
    'System architectures, engineering teardowns, and production lessons across RevOps, automation, and AI.',
  blog_author_bio:
    'AI Systems Architect, RevOps & Automation Engineer specializing in CRM pipelines, self-hosted n8n/Docker infrastructure, ERP/accounting integrations, Shopify & Next.js apps, and omnichannel AI agents.',
  blog_cta_heading: 'Want a resilient system architected like this?',
  blog_cta_subtext:
    'Book a systems audit to map your CRM schema, ERP sync, self-hosted stack, or omnichannel AI execution layer.',
  blog_cta_button: 'Book a Systems Audit',
  blog_sidebar_title: 'Interactive AI Demos',
  blog_sidebar_text:
    'Test CRM-connected omnichannel AI agents and real-time tool calling in your browser.',
  portfolio_title_prefix: 'Selected Systems &',
  portfolio_title_highlight: 'Interactive Demos',
  portfolio_subtitle:
    'Open any card for an architecture preview, interactive demo, or full technical case study.',
  portfolio_cta_heading: 'Need a similar system architected for your team?',
  portfolio_cta_subtext:
    'We engineer CRM pipelines, ERP/accounting syncs, custom Shopify & web apps, self-hosted stacks, and omnichannel AI agents.',
  portfolio_cta_button: 'Book a Systems Audit',
  playground_title_prefix: 'Interactive',
  playground_title_highlight: 'AI Agent Demos',
  playground_subtitle:
    'Test omnichannel AI agents live in your browser—engineered as a CRM-connected execution layer with HMAC webhook verification, lead qualification, database persistence, and automated follow-up.',
  playground_latency_label: '~400ms',
  playground_security_label: 'HMAC Webhooks & TLS Sync',
  playground_cta_heading: 'Want this AI layer wired into your CRM & ops stack?',
  playground_cta_subtext:
    'HMAC webhook verification, Supabase persistence, CRM lead routing, and automated follow-up in 2–4 weeks.',
  playground_cta_button: 'Book a Systems Audit',
  playground_popup_title: 'Ready to Connect This to Your Stack?',
  playground_popup_text:
    "Let's wire an omnichannel AI execution layer directly into your CRM, n8n pipelines, and database.",
  playground_popup_button: 'Book a Systems Audit',
  use_cases_title_prefix: 'Industry',
  use_cases_title_highlight: 'System Blueprints',
  use_cases_subtitle:
    'Every sector has its own CRM schema, qualification logic, and operational stack. Select an industry below to explore its end-to-end automation architecture, API integrations, and omnichannel AI execution layer.',
}

export const defaultLegalContent: LegalContent = {
  privacy_badge: 'Secure & Transparent Data Practices',
  privacy_title: 'Privacy Policy',
  privacy_last_updated: 'December 2026',
  privacy_body: '',
  terms_title: 'Terms of Service',
  terms_last_updated: 'December 2026',
  terms_body: '',
}

export function mergeHeroContent(raw?: unknown): HeroContent {
  if (!raw || typeof raw !== 'object') return defaultHeroContent
  const partial = raw as Partial<HeroContent>
  const metrics = Array.isArray(partial.proof_metrics)
    ? partial.proof_metrics.map((m) => ({
        icon: typeof m?.icon === 'string' && m.icon.trim() ? m.icon.trim() : 'Sparkles',
        value: typeof m?.value === 'string' ? m.value : '',
        label: typeof m?.label === 'string' ? m.label : '',
      }))
    : defaultHeroContent.proof_metrics
  return {
    ...defaultHeroContent,
    ...partial,
    show_badge: typeof partial.show_badge === 'boolean' ? partial.show_badge : false,
    proof_metrics: metrics,
  }
}

export function mergeSectionsContent(raw?: unknown): HomepageSectionsContent {
  if (!raw || typeof raw !== 'object') return defaultSectionsContent
  const partial = raw as Partial<HomepageSectionsContent>
  return {
    solutions: { ...defaultSectionsContent.solutions, ...(partial.solutions || {}) },
    use_cases: { ...defaultSectionsContent.use_cases, ...(partial.use_cases || {}) },
    portfolio: { ...defaultSectionsContent.portfolio, ...(partial.portfolio || {}) },
    testimonials: { ...defaultSectionsContent.testimonials, ...(partial.testimonials || {}) },
    how_it_works: { ...defaultSectionsContent.how_it_works, ...(partial.how_it_works || {}) },
    tech_stack: { ...defaultSectionsContent.tech_stack, ...(partial.tech_stack || {}) },
    latest_insights: {
      ...defaultSectionsContent.latest_insights,
      ...(partial.latest_insights || {}),
    },
  }
}

export function mergeEstimatorContent(raw?: unknown): EstimatorContent {
  if (!raw || typeof raw !== 'object') return defaultEstimatorContent
  const partial = raw as Partial<EstimatorContent>
  return {
    ...defaultEstimatorContent,
    ...partial,
    use_cases:
      Array.isArray(partial.use_cases) && partial.use_cases.length > 0
        ? partial.use_cases
        : defaultEstimatorContent.use_cases,
    features: Array.isArray(partial.features)
      ? partial.features
      : defaultEstimatorContent.features,
    timelines:
      Array.isArray(partial.timelines) && partial.timelines.length > 0
        ? partial.timelines
        : defaultEstimatorContent.timelines,
  }
}

export function mergeRoiContent(raw?: unknown): RoiCalculatorContent {
  if (!raw || typeof raw !== 'object') return defaultRoiContent
  return {
    ...defaultRoiContent,
    ...(raw as Partial<RoiCalculatorContent>),
  }
}

export function mergeFaqContent(raw?: unknown): FaqContent {
  if (!raw || typeof raw !== 'object') return defaultFaqContent
  const partial = raw as Partial<FaqContent>
  return {
    ...defaultFaqContent,
    ...partial,
    items: Array.isArray(partial.items) ? partial.items : defaultFaqContent.items,
  }
}

export function mergeConsultationContent(raw?: unknown): ConsultationContent {
  if (!raw || typeof raw !== 'object') return defaultConsultationContent
  return {
    ...defaultConsultationContent,
    ...(raw as Partial<ConsultationContent>),
  }
}

export function mergeChromeContent(raw?: unknown): ChromeContent {
  if (!raw || typeof raw !== 'object') return defaultChromeContent
  const partial = raw as Partial<ChromeContent>
  return {
    ...defaultChromeContent,
    ...partial,
    nav_links:
      Array.isArray(partial.nav_links) && partial.nav_links.length > 0
        ? partial.nav_links
        : defaultChromeContent.nav_links,
    footer_solutions_links: Array.isArray(partial.footer_solutions_links)
      ? partial.footer_solutions_links
      : defaultChromeContent.footer_solutions_links,
    footer_explore_links: Array.isArray(partial.footer_explore_links)
      ? partial.footer_explore_links
      : defaultChromeContent.footer_explore_links,
    chatbot_quick_replies: Array.isArray(partial.chatbot_quick_replies)
      ? partial.chatbot_quick_replies
      : defaultChromeContent.chatbot_quick_replies,
  }
}

export function mergeSubPagesContent(raw?: unknown): SubPagesContent {
  if (!raw || typeof raw !== 'object') return defaultSubPagesContent
  return {
    ...defaultSubPagesContent,
    ...(raw as Partial<SubPagesContent>),
  }
}

export function mergeLegalContent(raw?: unknown): LegalContent {
  if (!raw || typeof raw !== 'object') return defaultLegalContent
  return {
    ...defaultLegalContent,
    ...(raw as Partial<LegalContent>),
  }
}

export const defaultSiteContentBundle: SiteContentBundle = {
  hero: defaultHeroContent,
  about: defaultAboutContent,
  problem: defaultProblemContent,
  sections: defaultSectionsContent,
  estimator: defaultEstimatorContent,
  roi: defaultRoiContent,
  faq: defaultFaqContent,
  consultation: defaultConsultationContent,
  chrome: defaultChromeContent,
  pages: defaultSubPagesContent,
  legal: defaultLegalContent,
}

export const DEFAULT_SERVICES_SEED = [
  {
    title: 'CRM Implementation & RevOps',
    description:
      'Pipeline architecture, lead routing, lifecycle automation, CRM migrations, and reporting across HubSpot, Salesforce, Zoho, Pipedrive, and GoHighLevel.',
    icon_name: 'Database',
    link: '/use-cases/crm-integration',
    status: 'published',
    display_order: 0,
  },
  {
    title: 'Workflow Automation & ERP/Finance Sync',
    description:
      'Fault-tolerant data pipelines, automated invoicing, webhook security, and two-way sync between ops and QuickBooks, Xero, Supabase, PostgreSQL, and Airtable using n8n and Make.',
    icon_name: 'Workflow',
    link: '/use-cases/finance',
    status: 'published',
    display_order: 1,
  },
  {
    title: 'E-Commerce & Shopify Engineering',
    description:
      'Custom Shopify 2.0 Theme App Extensions, real-time inventory synchronization, vehicle/product fitment search, and full-funnel store growth and marketing systems.',
    icon_name: 'ShoppingCart',
    link: '/portfolio',
    status: 'published',
    display_order: 2,
  },
  {
    title: 'Self-Hosted Infrastructure & Private Stacks',
    description:
      'Deploying open-source operational stacks (n8n, Baserow, Listmonk, Cal.com) via Docker and Dokploy on private Ubuntu VPS servers to cut SaaS spend and keep full data ownership.',
    icon_name: 'ShieldCheck',
    link: '/portfolio',
    status: 'published',
    display_order: 3,
  },
  {
    title: 'Omnichannel AI Agents (Voice, Chat & SMS)',
    description:
      'Inbound and outbound AI voice agents and messaging bots (Retell AI, Vapi, ElevenLabs, Twilio, WhatsApp API) engineered as a front-end layer synced directly to your CRM.',
    icon_name: 'Bot',
    link: '/playground',
    status: 'published',
    display_order: 4,
  },
  {
    title: 'Custom Web Apps & AI Tooling',
    description:
      'Production MVPs, internal dashboards, and custom software built with Next.js, Node.js, and Python for real-time workflows, transcription, and API orchestration.',
    icon_name: 'Code2',
    link: '/use-cases/custom-dashboards',
    status: 'published',
    display_order: 5,
  },
] as const

export const DEFAULT_TESTIMONIALS_SEED = [
  {
    client_name: 'Sarah Jenkins',
    company: 'Elevation Real Estate',
    content:
      "Abimbola rebuilt our CRM schema, connected instant lead routing in HubSpot, and layered an omnichannel AI follow-up agent on top. Every inquiry is qualified and logged cleanly—giving us a 3x jump in booked showings.",
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 0,
  },
  {
    client_name: 'Michael Chen',
    company: 'ChargeGrid Mobility',
    content:
      "His self-hosted n8n and Airtable middleware connected our live EV usage telemetry straight into automated Xero invoicing. We eliminated 20+ hours of weekly spreadsheet reconciliation with zero billing errors.",
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 1,
  },
  {
    client_name: 'David Rodriguez',
    company: 'Apex Auto & Parts',
    content:
      "The custom Shopify 2.0 Theme App Extension and n8n-to-Supabase inventory sync transformed our storefront. Customers get instant vehicle fitment search while catalog stock updates in real time.",
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 2,
  },
  {
    client_name: 'Emily Watson',
    company: 'TechFlow SaaS',
    content:
      "Migrating to a self-hosted Docker stack (n8n, Baserow, Listmonk, and Cal.com) cut our recurring SaaS bills by over 60% while giving our ops team complete ownership of webhooks, retries, and customer data.",
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 3,
  },
  {
    client_name: 'James Carter',
    company: 'Carter Legal Group',
    content:
      'From clean Salesforce intake schemas to our CRM-connected AI voice and SMS layer, every consultation request is verified, persisted to our database, and routed to the right attorney automatically.',
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 4,
  },
  {
    client_name: 'Anita Patel',
    company: 'Global Logistics Inc',
    content:
      'Abimbola engineered fault-tolerant QuickBooks and ERP syncs paired with a Next.js operations portal. HMAC-verified webhooks and retry queues mean nothing falls through the cracks anymore.',
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 5,
  },
] as const

export const DEFAULT_PROCESS_STEPS_SEED = [
  {
    title: 'Discovery & Systems Audit',
    description:
      'We map your current CRM, accounting, storefront, and operational workflows to pinpoint manual bottlenecks, data silos, and the highest-ROI systems to build first.',
    icon_url: 'Database',
    status: 'published',
    display_order: 0,
  },
  {
    title: 'Architecture & Data Schema Design',
    description:
      'Before building a single automation, we design clean CRM data schemas, staging databases, and modular API contracts so your operations scale without fragile workarounds.',
    icon_url: 'Layers',
    status: 'published',
    display_order: 1,
  },
  {
    title: 'Core Engineering & Integrations',
    description:
      'We engineer fault-tolerant n8n/Make pipelines, QuickBooks/Xero ERP syncs, custom Shopify or Next.js apps, and CRM-connected AI agents with HMAC security and retry logic.',
    icon_url: 'Workflow',
    status: 'published',
    display_order: 2,
  },
  {
    title: 'End-to-End QA & Reliability Testing',
    description:
      'Every webhook, sync rule, edge case, and AI workflow is stress-tested in staging against realistic data payloads so nothing breaks silently once live.',
    icon_url: 'ShieldCheck',
    status: 'published',
    display_order: 3,
  },
  {
    title: 'Deployment, Handoff & Full Ownership',
    description:
      'We deploy to your cloud or self-hosted Docker stack with alerting, clear runbooks, and team walkthroughs—leaving you with 100% ownership of your systems and data.',
    icon_url: 'Rocket',
    status: 'published',
    display_order: 4,
  },
] as const

export const DEFAULT_TECH_STACK_SEED = [
  // CRM & RevOps Platforms
  { name: 'HubSpot', category: 'CRM & RevOps Platforms', icon_url: '', status: 'published', display_order: 0 },
  { name: 'Salesforce', category: 'CRM & RevOps Platforms', icon_url: '', status: 'published', display_order: 1 },
  { name: 'Zoho CRM', category: 'CRM & RevOps Platforms', icon_url: '', status: 'published', display_order: 2 },
  { name: 'GoHighLevel', category: 'CRM & RevOps Platforms', icon_url: '', status: 'published', display_order: 3 },
  // Workflow & ERP / Finance Sync
  { name: 'n8n', category: 'Workflow & ERP Sync', icon_url: '', status: 'published', display_order: 4 },
  { name: 'Make.com', category: 'Workflow & ERP Sync', icon_url: '', status: 'published', display_order: 5 },
  { name: 'QuickBooks', category: 'Workflow & ERP Sync', icon_url: '', status: 'published', display_order: 6 },
  { name: 'Xero', category: 'Workflow & ERP Sync', icon_url: '', status: 'published', display_order: 7 },
  // E-Commerce, Data & Web Engineering
  { name: 'Shopify', category: 'E-Commerce, Data & Web', icon_url: '', status: 'published', display_order: 8 },
  { name: 'Supabase', category: 'E-Commerce, Data & Web', icon_url: '', status: 'published', display_order: 9 },
  { name: 'Next.js', category: 'E-Commerce, Data & Web', icon_url: '', status: 'published', display_order: 10 },
  { name: 'PostgreSQL', category: 'E-Commerce, Data & Web', icon_url: '', status: 'published', display_order: 11 },
  // Self-Hosted Infrastructure
  { name: 'Docker', category: 'Self-Hosted Infrastructure', icon_url: '', status: 'published', display_order: 12 },
  { name: 'Dokploy', category: 'Self-Hosted Infrastructure', icon_url: '', status: 'published', display_order: 13 },
  { name: 'Baserow', category: 'Self-Hosted Infrastructure', icon_url: '', status: 'published', display_order: 14 },
  { name: 'Cal.com', category: 'Self-Hosted Infrastructure', icon_url: '', status: 'published', display_order: 15 },
  // Omnichannel AI Agents
  { name: 'Retell AI', category: 'Omnichannel AI Agents', icon_url: '', status: 'published', display_order: 16 },
  { name: 'ElevenLabs', category: 'Omnichannel AI Agents', icon_url: '', status: 'published', display_order: 17 },
  { name: 'Twilio', category: 'Omnichannel AI Agents', icon_url: '', status: 'published', display_order: 18 },
  { name: 'Vapi.ai', category: 'Omnichannel AI Agents', icon_url: '', status: 'published', display_order: 19 },
] as const
