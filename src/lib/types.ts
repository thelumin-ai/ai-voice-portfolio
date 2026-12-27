export interface PortfolioMetric {
  label: string
  value: string
}

export interface PortfolioMediaFile {
  url: string
  type: 'image' | 'video' | 'audio' | 'json'
  name?: string
}

export interface PortfolioProject {
  id?: string
  slug?: string | null
  title: string
  industry_tag?: string
  short_description: string
  case_study_body?: string | null
  metrics?: PortfolioMetric[]
  integrations?: string[]
  media_files?: PortfolioMediaFile[]
  project_type?: 'webrtc' | 'audio' | 'video' | 'iframe' | string
  media_url?: string | null
  /** Write-only on admin forms; never hydrated back from DB for security. */
  api_key?: string | null
  /** True when a per-project secret API key is already saved in DB. */
  has_api_key?: boolean
  cover_image_url?: string | null
  voice_platform?: 'vapi' | 'retell' | 'elevenlabs' | string | null
  status?: 'published' | 'draft' | 'archived' | string
  is_featured?: boolean
  display_order?: number
  created_at?: string
  updated_at?: string | null
  color?: string
  borderClass?: string
}

export interface BlogPostRecord {
  id?: string
  title: string
  slug: string
  excerpt?: string | null
  content?: string
  cover_image_url?: string | null
  author?: string
  status?: string
  created_at?: string
  updated_at?: string | null
  published_at?: string | null
}

export interface UseCaseFlowStep {
  step: string
  desc: string
}

export interface UseCaseResultItem {
  stat: string
  label: string
}

export interface UseCaseExtendedContent {
  categoryTag?: string
  accent?: 'blue' | 'amber' | 'emerald' | 'violet' | 'cyan' | 'rose'
  deepDive?: {
    title: string
    paragraphs: string[]
  }
  scenarios?: Array<{
    title: string
    trigger: string
    action: string
    outcome: string
  }>
  sampleDialogue?: {
    context: string
    agentName: string
    turns: Array<{
      speaker: 'AI' | 'Caller'
      text: string
    }>
  }
  integrations?: string[]
}

export interface UseCaseRecord {
  id?: string
  industry_slug: string
  name: string
  headline: string
  subhead: string
  problem?: string
  features?: string[]
  flow?: UseCaseFlowStep[]
  results?: UseCaseResultItem[]
  cover_image_url?: string | null
  icon_name?: string | null
  voice_agent_url?: string | null
  extended_content?: UseCaseExtendedContent | null
  status?: string
  display_order?: number
  created_at?: string
  updated_at?: string | null
}

export interface TestimonialRecord {
  id?: string
  client_name: string
  company?: string | null
  content: string
  image_url?: string | null
  video_url?: string | null
  rating?: number | null
  status?: string
  display_order?: number
}

export interface ServiceRecord {
  id?: string
  title: string
  description: string
  icon_name?: string | null
  link?: string | null
  category?: string | null
  metrics?: string | null
  features?: string[]
  status?: string
  display_order?: number
}

export interface TechStackRecord {
  id?: string
  name: string
  category: string
  icon_url?: string | null
  status?: string
  display_order?: number
}

export interface ProcessStepRecord {
  id?: string
  title: string
  description: string
  icon_url?: string | null
  status?: string
  display_order?: number
}

export interface PlaygroundAppRecord {
  id?: string
  title: string
  description?: string | null
  embed_url?: string | null
  icon_name?: string | null
  status?: string
  display_order?: number
  created_at?: string
}

export interface SeoSettingRecord {
  id?: string
  page_path: string
  title: string
  description?: string | null
  keywords?: string | null
  og_image_url?: string | null
  updated_at?: string | null
}

export interface LeadRecord {
  id: string
  name?: string | null
  email?: string | null
  phone?: string | null
  company?: string | null
  message?: string | null
  status?: 'new' | 'contacted' | 'closed' | string | null
  source?: string | null
  estimated_value?: number | null
  notes?: string | null
  next_follow_up_at?: string | null
  metadata?: Record<string, unknown> | null
  created_at?: string | null
}

export interface WebhookConfig {
  id: string
  name: string
  url: string
  event: 'lead_created' | 'estimate_requested' | 'all'
  is_active: boolean
  /** Optional per-webhook HMAC signing secret (write-only in UI). */
  secret?: string
  has_secret?: boolean
  created_at: string
}

export interface WebhookDeliveryRecord {
  id: string
  webhook_id: string
  webhook_name: string
  event: string
  target_url: string
  status_code?: number | null
  ok: boolean
  attempts: number
  duration_ms?: number | null
  error_message?: string | null
  created_at: string
}

export interface AdminBranding {
  brandName: string
  brandSubtitle: string
  logoUrl: string
}

export interface SiteSettingsRecord {
  contact_email?: string
  footer_text?: string
  admin_brand_name?: string
  admin_brand_subtitle?: string
  admin_logo_url?: string
  social_links?: {
    twitter?: string
    linkedin?: string
    github?: string
    tiktok?: string
    instagram?: string
    youtube?: string
  }
  profile_image_url?: string
  consultation_provider?: 'internal' | 'upwork' | 'fiverr' | 'calendly' | string
  consultation_link_upwork?: string
  consultation_link_fiverr?: string
  consultation_link_calendly?: string
  openai_api_key?: string
  anthropic_api_key?: string
  gemini_api_key?: string
  openrouter_api_key?: string
  vapi_public_key?: string
  retell_api_key?: string
  elevenlabs_api_key?: string
}

export interface DashboardRecentLead {
  id: string
  name: string
  email: string
  company?: string | null
  status?: string | null
  source?: string | null
  estimated_value?: number | null
  created_at: string
}

export interface DashboardRecentBlog {
  id: string
  title: string
  status: string
  created_at: string
  slug: string
}
