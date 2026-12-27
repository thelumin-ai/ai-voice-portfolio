export interface HeroProofMetric {
  icon: string
  value: string
  label: string
}

export interface HeroContent {
  badge: string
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
  badge: 'Next-Gen AI & Voice Automation',
  headline: 'AI Voice Agents & Chatbots That Call, Qualify, and Convert Leads Automatically',
  subtext:
    'I design intelligent voice systems and omni-channel automations that instantly engage leads, qualify prospects, and scale your business automatically.',
  cta_primary: 'Try a Live AI Agent',
  cta_secondary: 'Book a Consultation',
  proof_metrics: [
    { icon: 'Clock', value: '< 500ms', label: 'Turn Latency' },
    { icon: 'Radio', value: '3 Engines', label: 'Vapi · Retell · ElevenLabs' },
    { icon: 'CalendarCheck', value: '24/7', label: 'Booking & CRM Sync' },
    { icon: 'ShieldCheck', value: '14 Days', label: 'Typical Go-Live' },
  ],
}

export const defaultAboutContent: AboutContent = {
  name: 'Abimbola Akinsanmi',
  title: 'Business Automation & AI Voice Expert',
  bio: [
    "I build AI voice systems that book 15–30+ qualified appointments per month without you hiring SDRs. I'm Abimbola Akinsanmi, a Business Automation Expert specializing in AI Voice Systems, CRM/ERP integrations, and scalable AI Automation frameworks.",
    'My mission is to replace chaos with control, replace missed calls with human-sounding AI conversations, and replace manual work with seamless, self-operating AI systems that help companies grow faster while spending less.',
  ],
  skills: [
    'Conversational Voice AI Design',
    'Self-Hosted n8n Infrastructure',
    'CRM & ERP Integrations',
    'Custom Visibility Dashboards',
  ],
  cta_text: 'Hire Me',
  linkedin_text: 'Connect on LinkedIn',
}

export const defaultProblemContent: ProblemContent = {
  headline: 'Most Businesses Lose Leads Because They Respond Too Late',
  description:
    "The likelihood of qualifying a lead drops <strong>400%</strong> if they aren't called within the first 5 minutes. Human sales teams sleep, take breaks, and get overwhelmed.",
  solution_title: 'The Solution: AI Voice & Chat Automations',
  solution_text:
    'Deploy systems that never sleep. Our AI agents respond to leads in seconds across voice and text, sound completely human, handle objections, and book qualified meetings directly to your calendar, 24/7/365.',
}

export const defaultSectionsContent: HomepageSectionsContent = {
  solutions: {
    title_prefix: 'Enterprise-Grade',
    title_highlight: 'AI Automations',
    subtitle:
      'We build robust, scalable AI voice systems that seamlessly integrate with your existing infrastructure to drive measurable ROI.',
  },
  use_cases: {
    title_prefix: 'Industry-Specific',
    title_highlight: 'Deployments',
    subtitle:
      'See how different sectors utilize our AI voice agents to automate calls and dominate their markets.',
  },
  portfolio: {
    title_prefix: "Systems I've",
    title_highlight: 'Built',
    subtitle: 'Real-world AI voice architectures driving measurable revenue for my clients.',
  },
  testimonials: {
    title_prefix: 'Client',
    title_highlight: 'Success Stories',
    subtitle:
      "Don't just take my word for it. Hear from the businesses that have transformed their operations with my AI voice systems.",
  },
  how_it_works: {
    title_prefix: 'How We Build',
    title_highlight: 'Your System',
    subtitle:
      'A battle-tested process to deploy enterprise AI voice automation in under 14 days.',
  },
  tech_stack: {
    title_prefix: 'Powered by the',
    title_highlight: 'Best Tools on Earth',
    subtitle:
      'We wire together industry-leading platforms to create robust, low-latency, and highly intelligent systems.',
  },
  latest_insights: {
    title_prefix: 'Latest',
    title_highlight: 'Engineering Insights',
    subtitle:
      'Deep dives into voice AI latency optimization, SIP telephony, and production workflow architectures.',
  },
}

export const defaultEstimatorContent: EstimatorContent = {
  title_prefix: 'Get Your',
  title_highlight: 'Project Estimate',
  subtitle:
    'Answer 3 quick questions to get a transparent implementation ballpark for your AI voice architecture.',
  use_cases: [
    {
      id: 'inbound',
      label: 'Inbound AI Receptionist',
      icon: 'PhoneCall',
      desc: 'Answer calls 24/7, book appointments, handle FAQs',
      base: 1500,
    },
    {
      id: 'outbound',
      label: 'Outbound Lead Calling',
      icon: 'Mic',
      desc: 'Auto-call leads in <5s, qualify, and set meetings',
      base: 2400,
    },
    {
      id: 'support',
      label: 'Customer Support AI',
      icon: 'Bot',
      desc: 'Resolve Tier-1 tickets, escalate complex issues',
      base: 1800,
    },
    {
      id: 'automation',
      label: 'Workflow Automation',
      icon: 'GitBranch',
      desc: 'CRM sync, n8n/Make flows, custom API pipelines',
      base: 2000,
    },
  ],
  features: [
    {
      id: 'crm',
      label: 'CRM Integration',
      desc: 'Bi-directional sync with HubSpot, Salesforce, or GoHighLevel',
      cost: 450,
    },
    {
      id: 'calendar',
      label: 'Calendar Booking',
      desc: 'Real-time Calendly / Google Calendar slot booking',
      cost: 300,
    },
    {
      id: 'sms',
      label: 'SMS & Email Follow-up',
      desc: 'Automated post-call confirmations and nurture sequences',
      cost: 250,
    },
    {
      id: 'multilang',
      label: 'Multi-Language',
      desc: 'Support in Spanish, French, or additional languages',
      cost: 600,
    },
    {
      id: 'dashboard',
      label: 'Analytics Dashboard',
      desc: 'Live call metrics, transcripts, and conversion tracking',
      cost: 750,
    },
    {
      id: 'hotTransfer',
      label: 'Live Warm Transfer',
      desc: 'SIP warm-transfer qualified callers to your team with context',
      cost: 350,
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
    "I'll review your requirements and send a detailed proposal to your inbox within 24 hours.",
}

export const defaultRoiContent: RoiCalculatorContent = {
  badge: 'ROI & Savings Calculator',
  title_prefix: 'Stop Overpaying for',
  title_highlight: 'Manual Operations',
  subtitle:
    'See exactly how much you can save by replacing manual receptionists, data entry, and follow-ups with high-converting AI Voice Agents and automated CRM workflows.',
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
  ai_cost_note: 'Calculated at $0.18/voice-minute & $0.02/make-n8n run.',
  cta_label: 'Automate My Operations & Save',
  cta_footnote: '100% customized voice agent & CRM systems tailored for your business.',
}

export const defaultFaqContent: FaqContent = {
  title_prefix: 'Frequently Asked',
  title_highlight: 'Questions',
  subtitle:
    'Straight engineering answers on latency, integrations, security, and rollout timelines.',
  items: [
    {
      question: 'How realistic and fast are your AI voice agents?',
      answer:
        'Production deployments run on sub-500ms turn-taking pipelines using Vapi, Retell AI, or ElevenLabs Conversational AI with Deepgram streaming ASR and natural voice synthesis. Agents handle barge-in interruptions, filler pacing, and warm handoffs seamlessly.',
    },
    {
      question: 'Which CRMs, calendars, and phone systems can you integrate?',
      answer:
        'Every system connects natively via webhooks and APIs to GoHighLevel, HubSpot, Salesforce, Follow Up Boss, Google Calendar, Calendly, Cal.com, Shopify, and custom ERP/PostgreSQL backends—plus Twilio, Telnyx, or existing SIP trunks.',
    },
    {
      question: 'How long does it take to launch a production voice AI system?',
      answer:
        'A focused inbound receptionist or speed-to-lead outbound agent typically launches in 10 to 14 days, including conversation design, tool-calling integration, call stress-testing, and live call monitoring.',
    },
    {
      question: 'Can the AI transfer a live caller to my team mid-conversation?',
      answer:
        'Yes. Warm SIP transfers pass a concise caller summary and qualification score to your rep before bridging the line, with automatic fallback routing or voicemail capture if no human is available.',
    },
    {
      question: 'How are call data, recordings, and compliance handled?',
      answer:
        'Calls run over encrypted TLS/SRTP transport with configurable call-recording disclosures, PII redaction options, zero-retention LLM endpoints where required, and architecture patterns suitable for HIPAA-ready and SOC2-aligned environments.',
    },
    {
      question: 'What does an AI voice automation engagement typically cost?',
      answer:
        'One-time architecture and deployment projects typically range from $1,500 to $5,000+ depending on call flows, CRM integrations, and multi-language requirements. Ongoing carrier/LLM usage is billed directly through your own provider accounts with zero hidden markup.',
    },
  ],
}

export const defaultConsultationContent: ConsultationContent = {
  headline: 'Stop Missing Revenue Opportunities',
  subtext:
    'Book a discovery call to map out exactly how AI voice agents and smart chatbots can instantly follow up, qualify leads, and pack your calendar.',
  submit_label: 'Request Strategy Session',
  success_title: 'Message Sent!',
  success_message:
    "Thanks for reaching out. I'll get back to you within 24 hours to schedule our strategy session.",
  message_placeholder:
    'Tell me about your current bottlenecks, call volume, or CRM stack...',
}

export const defaultChromeContent: ChromeContent = {
  navbar_cta_label: 'Book Consultation',
  nav_links: [
    { href: '/', label: 'Home' },
    { href: '/playground', label: 'Playground' },
    { href: '/use-cases', label: 'Use Cases' },
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/#solutions', label: 'Solutions' },
    { href: '/#estimator', label: 'Estimator' },
    { href: '/blog', label: 'Blog' },
  ],
  footer_tagline:
    'Designing intelligent voice systems that instantly call leads, qualify prospects, and schedule appointments automatically.',
  footer_solutions_heading: 'Solutions',
  footer_solutions_links: [
    { href: '/use-cases/customer-support', label: 'Inbound Calling' },
    { href: '/use-cases/sales', label: 'Outbound Systems' },
    { href: '/use-cases/real-estate', label: 'Lead Qualification' },
    { href: '/use-cases/scheduling', label: 'Appointment Booking' },
  ],
  footer_explore_heading: 'Explore',
  footer_explore_links: [
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/playground', label: 'Voice Playground' },
    { href: '/use-cases', label: 'Use Cases' },
    { href: '/blog', label: 'Blog & Insights' },
    { href: '/#about', label: 'About' },
  ],
  footer_cta_heading: 'Start Here',
  footer_cta_subtext: 'Ready to automate your calls?',
  footer_cta_label: 'Book a Consultation',
  chatbot_title: 'AI Automation Assistant',
  chatbot_subtitle: 'Voice & Workflow Engineering',
  chatbot_welcome_message:
    "Hi there! I'm your AI Automation Assistant.\n\nAsk me anything about AI Voice Agents (ElevenLabs, Vapi, Retell), n8n/Make.com workflows, CRM integrations, timelines, or pricing—or try live agents in /playground.",
  chatbot_quick_replies: [
    { text: 'How do voice agents sync with n8n & Make?', type: 'tech' },
    { text: 'Can you integrate with GoHighLevel or HubSpot?', type: 'crm' },
    { text: 'Compare ElevenLabs, Vapi & Retell for my use case', type: 'voice' },
    { text: 'Book an automation audit', type: 'lead' },
  ],
}

export const defaultSubPagesContent: SubPagesContent = {
  blog_title_prefix: 'Insights &',
  blog_title_highlight: 'Case Studies',
  blog_subtitle:
    'Architectures, engineering teardowns, and production lessons from AI voice deployments.',
  blog_author_bio:
    'AI Voice Automation Engineer specializing in low-latency Vapi, Retell AI, and ElevenLabs voice systems, SIP telephony, and end-to-end CRM integrations.',
  blog_cta_heading: 'Want to deploy a voice AI system like this?',
  blog_cta_subtext:
    'Test live AI phone agents in your browser or book a free architecture call to scope your exact workflow, call latency, and CRM integration.',
  blog_cta_button: 'Book a Free Strategy Call',
  blog_sidebar_title: 'Live Voice Sandbox',
  blog_sidebar_text:
    'Hear real-time AI voice latency and tool calling in your browser.',
  portfolio_title_prefix: 'All',
  portfolio_title_highlight: 'Projects',
  portfolio_subtitle:
    'Open any card for a live preview or jump straight to the dedicated case study.',
  portfolio_cta_heading: 'Need a similar system built for your team?',
  portfolio_cta_subtext:
    'We architect, train, and deploy production voice agents integrated directly into your telephony and CRM in 1–3 weeks.',
  portfolio_cta_button: 'Book Strategy Call',
  playground_title_prefix: 'Talk to an',
  playground_title_highlight: 'AI Voice Agent',
  playground_subtitle:
    'Experience ultra-low latency voice AI across ElevenLabs, Vapi, and Retell directly in your browser. Select an agent below to start talking.',
  playground_latency_label: '~400ms',
  playground_security_label: 'TLS / HIPAA-Ready Architecture',
  playground_cta_heading: 'Want this agent connected to your CRM & phone lines?',
  playground_cta_subtext:
    'Custom scripts, instant lead callbacks, and live calendar booking in 1–3 weeks.',
  playground_cta_button: 'Book Strategy Call',
  playground_popup_title: 'Impressed by the Demo?',
  playground_popup_text:
    "Let's integrate an AI voice agent like this directly into your phone lines and CRM.",
  playground_popup_button: 'Book Consultation',
  use_cases_title_prefix: 'Dedicated',
  use_cases_title_highlight: 'AI Voice Use Cases',
  use_cases_subtitle:
    'Every industry and phone workflow has its own caller psychology, qualification logic, and CRM stack. Select a use case below to explore its full architecture, real call scenarios, and sample conversation transcript.',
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
    title: 'Inbound Customer Support AI',
    description:
      'Deploy 24/7 voice agents that handle Tier-1 support, check order statuses via API, and intelligently route complex issues to human agents.',
    icon_name: 'Headphones',
    link: '/use-cases/customer-support',
    status: 'published',
    display_order: 0,
  },
  {
    title: 'Outbound Sales & Qualification',
    description:
      'High-volume AI dialers that call leads within 5 seconds of form submission, qualify them against your criteria, and book appointments.',
    icon_name: 'PhoneOutgoing',
    link: '/use-cases/sales',
    status: 'published',
    display_order: 1,
  },
  {
    title: 'Interactive Voice Response (IVR) 2.0',
    description:
      'Replace frustrating phone menus with conversational AI that understands natural language and solves problems instantly.',
    icon_name: 'MessageSquare',
    link: '/use-cases/ivr',
    status: 'published',
    display_order: 2,
  },
  {
    title: 'Automated Appointment Scheduling',
    description:
      'AI agents that call prospects, find a time that works for everyone, and book directly into your Google Calendar or Calendly.',
    icon_name: 'Calendar',
    link: '/use-cases/scheduling',
    status: 'published',
    display_order: 3,
  },
  {
    title: 'CRM & ERP Integrations',
    description:
      'Seamlessly connect AI voice agents to your existing CRM, ERP, or helpdesk systems for real-time data sync and workflow automation.',
    icon_name: 'Database',
    link: '/use-cases/crm-integration',
    status: 'published',
    display_order: 4,
  },
  {
    title: 'Multi-Language Support',
    description:
      'Communicate with your global audience effortlessly. Our agents fluidly switch between over 30 languages in real-time.',
    icon_name: 'Globe',
    link: '/use-cases/multi-language',
    status: 'published',
    display_order: 5,
  },
  {
    title: 'Custom AI Dashboards',
    description:
      'Get real-time visibility into your agent performance, view call transcripts, and analyze sentiment with custom analytics dashboards.',
    icon_name: 'BarChart',
    link: '/use-cases/custom-dashboards',
    status: 'published',
    display_order: 6,
  },
] as const

export const DEFAULT_TESTIMONIALS_SEED = [
  {
    client_name: 'Sarah Jenkins',
    company: 'Elevation Real Estate',
    content:
      "Before Abimbola's AI voice agent, our reps spent 6 hours a day dialing unqualified leads. Now, the AI calls every new lead within 5 seconds, qualifies them, and books them straight to our Calendly. We've seen a 300% increase in connected calls.",
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 0,
  },
  {
    client_name: 'Michael Chen',
    company: 'SunPower Solutions',
    content:
      "We deployed the outbound pre-qualification agent for our solar campaigns. It handles 500+ calls daily without breaking a sweat, handling objections like 'not interested' with crisp rebuttals. It feels like we hired an army of SDRs.",
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 1,
  },
  {
    client_name: 'David Rodriguez',
    company: 'Apex Home Services',
    content:
      "Missed calls used to mean lost revenue for our plumbing business. The inbound 24/7 AI agent Abimbola built now answers every single call, gets the customer's issue, and dispatches the right tech. It paid for itself in week one.",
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
      "Our tier-1 support was overwhelmed. The AI voice router now handles all 'where is my order' and 'reset password' queries automatically, passing only complex issues to our human agents. Incredible latency and natural voice.",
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
      'The intake automation system is flawless. The AI conducts a natural discovery call with potential clients, extracting key legal details before scheduling a consultation with our attorneys.',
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
      'We needed a scalable way to confirm delivery schedules. The AI agent makes hundreds of outbound confirmation calls daily and updates our ERP in real-time. A masterpiece of automation.',
    rating: 5,
    image_url:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    status: 'published',
    display_order: 5,
  },
] as const

export const DEFAULT_PROCESS_STEPS_SEED = [
  {
    title: 'Consultation & Strategy',
    description:
      'We analyze your current sales process, identify bottlenecks, and map out where AI voice agents will have the biggest ROI.',
    icon_url: 'MessageSquare',
    status: 'published',
    display_order: 0,
  },
  {
    title: 'Conversation Design',
    description:
      'Crafting the perfect script, objection handling protocols, and dynamic variable routing so the AI sounds human and persuasive.',
    icon_url: 'Headphones',
    status: 'published',
    display_order: 1,
  },
  {
    title: 'Voice Agent Development',
    description:
      'Building the core intelligence using LLMs, text-to-speech engines, and connecting it to our ultra-low latency WebRTC infrastructure.',
    icon_url: 'Cpu',
    status: 'published',
    display_order: 2,
  },
  {
    title: 'Testing & Optimization',
    description:
      'Rigorous stress testing with hundreds of simulated calls to ensure flawless performance and zero hallucinations.',
    icon_url: 'Zap',
    status: 'published',
    display_order: 3,
  },
  {
    title: 'Deployment & Automation',
    description:
      'Connecting the agent to your CRM, calendar, and phone lines. The system goes live and starts handling calls automatically.',
    icon_url: 'Rocket',
    status: 'published',
    display_order: 4,
  },
] as const

export const DEFAULT_TECH_STACK_SEED = [
  // Voice & Chat Infrastructure
  { name: 'Vapi.ai', category: 'Voice & Chat Infrastructure', icon_url: '', status: 'published', display_order: 0 },
  { name: 'Retell AI', category: 'Voice & Chat Infrastructure', icon_url: '', status: 'published', display_order: 1 },
  { name: 'ElevenLabs', category: 'Voice & Chat Infrastructure', icon_url: '', status: 'published', display_order: 2 },
  { name: 'Twilio', category: 'Voice & Chat Infrastructure', icon_url: '', status: 'published', display_order: 3 },
  { name: 'LiveKit', category: 'Voice & Chat Infrastructure', icon_url: '', status: 'published', display_order: 4 },
  // Automation Engines
  { name: 'Make.com', category: 'Automation Engines', icon_url: '', status: 'published', display_order: 5 },
  { name: 'n8n', category: 'Automation Engines', icon_url: '', status: 'published', display_order: 6 },
  { name: 'Zapier', category: 'Automation Engines', icon_url: '', status: 'published', display_order: 7 },
  { name: 'Custom Webhooks', category: 'Automation Engines', icon_url: '', status: 'published', display_order: 8 },
  // Voice & Text Generation
  { name: 'ElevenLabs', category: 'Voice & Text Generation', icon_url: '', status: 'published', display_order: 9 },
  { name: 'GPT-5 / GPT-4.1', category: 'Voice & Text Generation', icon_url: '', status: 'published', display_order: 10 },
  { name: 'Deepgram', category: 'Voice & Text Generation', icon_url: '', status: 'published', display_order: 11 },
  { name: 'Claude Sonnet', category: 'Voice & Text Generation', icon_url: '', status: 'published', display_order: 12 },
  // Core Intelligence
  { name: 'OpenAI Assistants', category: 'Core Intelligence', icon_url: '', status: 'published', display_order: 13 },
  { name: 'RAG Workflows', category: 'Core Intelligence', icon_url: '', status: 'published', display_order: 14 },
  { name: 'LangChain', category: 'Core Intelligence', icon_url: '', status: 'published', display_order: 15 },
  // CRM & Integrations
  { name: 'GoHighLevel', category: 'CRM & Integrations', icon_url: '', status: 'published', display_order: 16 },
  { name: 'HubSpot', category: 'CRM & Integrations', icon_url: '', status: 'published', display_order: 17 },
  { name: 'Google Calendar', category: 'CRM & Integrations', icon_url: '', status: 'published', display_order: 18 },
  { name: 'Slack', category: 'CRM & Integrations', icon_url: '', status: 'published', display_order: 19 },
] as const
