export interface HeroContent {
  badge: string
  headline: string
  subtext: string
  cta_primary: string
  cta_secondary: string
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

export const defaultHeroContent: HeroContent = {
  badge: 'Next-Gen AI & Voice Automation',
  headline: 'AI Voice Agents & Chatbots That Call, Qualify, and Convert Leads Automatically',
  subtext:
    'I design intelligent voice systems and omni-channel automations that instantly engage leads, qualify prospects, and scale your business automatically.',
  cta_primary: 'Try a Live AI Agent',
  cta_secondary: 'Book a Consultation',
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
