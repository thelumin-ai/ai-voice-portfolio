import 'server-only'
import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { parseVoiceAgentInput, type VoicePlatformHint } from '@/lib/voiceAgentUrl'
import { sanitizeRichHtml } from '@/lib/sanitizeHtml'
import { buildPortfolioSlug } from '@/lib/slug'
import { CACHE_TAGS } from '@/lib/data/cacheTags'
import {
  CONTENT_SETTING_KEYS,
  defaultAboutContent,
  defaultProblemContent,
  defaultSiteContentBundle,
  mergeChromeContent,
  mergeConsultationContent,
  mergeEstimatorContent,
  mergeFaqContent,
  mergeHeroContent,
  mergeLegalContent,
  mergeRoiContent,
  mergeSectionsContent,
  mergeSubPagesContent,
  type AboutContent,
  type ChromeContent,
  type ConsultationContent,
  type EstimatorContent,
  type FaqContent,
  type HeroContent,
  type HomepageSectionsContent,
  type LegalContent,
  type ProblemContent,
  type RoiCalculatorContent,
  type SubPagesContent,
} from '@/lib/content/defaults'
import type {
  BlogPostRecord,
  PlaygroundAppRecord,
  PortfolioProject,
  ProcessStepRecord,
  SeoSettingRecord,
  ServiceRecord,
  SiteSettingsRecord,
  TechStackRecord,
  TestimonialRecord,
  UseCaseExtendedContent,
  UseCaseRecord,
} from '@/lib/types'

const PUBLIC_SETTING_AND_CONTENT_KEYS = [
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
  ...CONTENT_SETTING_KEYS,
] as const

export interface SiteAndContentBundle {
  settings: SiteSettingsRecord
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

const fetchSiteAndContentBundleCached = unstable_cache(
  async (): Promise<SiteAndContentBundle> => {
    const defaults: SiteAndContentBundle = {
      settings: {
        contact_email: '',
        footer_text: '',
        admin_brand_name: '',
        admin_brand_subtitle: '',
        admin_logo_url: '',
        social_links: {
          twitter: '',
          linkedin: '',
          github: '',
          tiktok: '',
          instagram: '',
          youtube: '',
        },
        profile_image_url: '',
        consultation_provider: 'internal',
        consultation_link_upwork: '',
        consultation_link_fiverr: '',
        consultation_link_calendly: '',
        vapi_public_key: '',
      },
      ...defaultSiteContentBundle,
    }

    try {
      // Strictly limited to PUBLIC_SETTING_AND_CONTENT_KEYS (never queries private API keys).
      // Uses service-role client when available so newly added public content keys render even before RLS SQL is re-applied.
      const supabase = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createServerSupabaseAdminClient()
        : createPublicClient()
      const { data, error } = await supabase
        .from('site_settings')
        .select('setting_key, setting_value')
        .in('setting_key', [...PUBLIC_SETTING_AND_CONTENT_KEYS])

      if (error || !data) return defaults

      const settings: SiteSettingsRecord = {
        ...defaults.settings,
        social_links: {
          twitter: '',
          linkedin: '',
          github: '',
          tiktok: '',
          instagram: '',
          youtube: '',
        },
      }
      let hero = defaultSiteContentBundle.hero
      let about = defaultAboutContent
      let problem = defaultProblemContent
      let sections = defaultSiteContentBundle.sections
      let estimator = defaultSiteContentBundle.estimator
      let roi = defaultSiteContentBundle.roi
      let faq = defaultSiteContentBundle.faq
      let consultation = defaultSiteContentBundle.consultation
      let chrome = defaultSiteContentBundle.chrome
      let pages = defaultSiteContentBundle.pages
      let legal = defaultSiteContentBundle.legal

      for (const row of data) {
        const val = row.setting_value
        switch (row.setting_key) {
          case 'contact_email':
            settings.contact_email = String(val || '')
            break
          case 'footer_text':
            settings.footer_text = String(val || '')
            break
          case 'admin_brand_name':
            settings.admin_brand_name = String(val || '')
            break
          case 'admin_brand_subtitle':
            settings.admin_brand_subtitle = String(val || '')
            break
          case 'admin_logo_url':
            settings.admin_logo_url = String(val || '')
            break
          case 'social_links':
            if (val && typeof val === 'object') {
              settings.social_links = {
                ...settings.social_links,
                ...(val as Record<string, string>),
              }
            }
            break
          case 'profile_image_url':
            settings.profile_image_url = String(val || '')
            break
          case 'consultation_provider': {
            const p = String(val || 'internal')
            settings.consultation_provider =
              p === 'upwork' || p === 'fiverr' || p === 'calendly' || p === 'internal'
                ? p
                : 'internal'
            break
          }
          case 'consultation_link_upwork':
            settings.consultation_link_upwork = String(val || '')
            break
          case 'consultation_link_fiverr':
            settings.consultation_link_fiverr = String(val || '')
            break
          case 'consultation_link_calendly':
            settings.consultation_link_calendly = String(val || '')
            break
          case 'vapi_public_key':
            settings.vapi_public_key = String(val || '')
            break
          case 'hero_content':
            hero = mergeHeroContent(val)
            break
          case 'about_content':
            if (val && typeof val === 'object') {
              about = { ...defaultAboutContent, ...(val as Partial<AboutContent>) }
            }
            break
          case 'problem_content':
            if (val && typeof val === 'object') {
              problem = { ...defaultProblemContent, ...(val as Partial<ProblemContent>) }
            }
            break
          case 'sections_content':
            sections = mergeSectionsContent(val)
            break
          case 'estimator_content':
            estimator = mergeEstimatorContent(val)
            break
          case 'roi_content':
            roi = mergeRoiContent(val)
            break
          case 'faq_content':
            faq = mergeFaqContent(val)
            break
          case 'consultation_content':
            consultation = mergeConsultationContent(val)
            break
          case 'chrome_content':
            chrome = mergeChromeContent(val)
            break
          case 'pages_content':
            pages = mergeSubPagesContent(val)
            break
          case 'legal_content':
            legal = mergeLegalContent(val)
            break
        }
      }

      return {
        settings,
        hero,
        about,
        problem,
        sections,
        estimator,
        roi,
        faq,
        consultation,
        chrome,
        pages,
        legal,
      }
    } catch {
      return defaults
    }
  },
  ['public-site-and-content-bundle'],
  { revalidate: 60, tags: [CACHE_TAGS.siteSettings, CACHE_TAGS.content] }
)

export const getPublicSiteAndContent = cache(async () => fetchSiteAndContentBundleCached())

export const getPublicSiteSettings = cache(async (): Promise<{ data: SiteSettingsRecord }> => {
  const bundle = await getPublicSiteAndContent()
  return { data: bundle.settings }
})

export const getPublicContentSettings = cache(async () => {
  const bundle = await getPublicSiteAndContent()
  return {
    hero: bundle.hero,
    about: bundle.about,
    problem: bundle.problem,
    sections: bundle.sections,
    estimator: bundle.estimator,
    roi: bundle.roi,
    faq: bundle.faq,
    consultation: bundle.consultation,
    chrome: bundle.chrome,
    pages: bundle.pages,
    legal: bundle.legal,
  }
})

const fetchSeoByPathCached = unstable_cache(
  async (pagePath: string): Promise<SeoSettingRecord | null> => {
    try {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from('seo_settings')
        .select('id, page_path, title, description, keywords, og_image_url, updated_at')
        .eq('page_path', pagePath)
        .maybeSingle()

      if (error || !data) return null
      return data as SeoSettingRecord
    } catch {
      return null
    }
  },
  ['public-seo-by-path'],
  { revalidate: 300, tags: [CACHE_TAGS.seo] }
)

export const getPublicSeoByPath = cache(async (pagePath: string) =>
  fetchSeoByPathCached(pagePath)
)

function sanitizePublicPortfolioRow(project: Record<string, unknown>): PortfolioProject {
  const projectType = typeof project.project_type === 'string' ? project.project_type : undefined
  const rawMediaUrl = typeof project.media_url === 'string' ? project.media_url : null
  const rawVoicePlatform = typeof project.voice_platform === 'string' ? project.voice_platform : null
  const rawApiKey = typeof project.api_key === 'string' ? project.api_key : null

  const isVoiceEmbed = projectType === 'webrtc' || projectType === 'iframe'
  let sanitizedMediaUrl = rawMediaUrl
  let sanitizedPlatform = rawVoicePlatform
  // Never leak secret Retell or ElevenLabs API keys; only Vapi public keys are client-safe
  let sanitizedApiKey = rawVoicePlatform === 'vapi' ? rawApiKey : null

  if (isVoiceEmbed && rawMediaUrl) {
    const hint: VoicePlatformHint =
      rawVoicePlatform === 'elevenlabs' ||
      rawVoicePlatform === 'retell' ||
      rawVoicePlatform === 'vapi'
        ? rawVoicePlatform
        : 'auto'
    const parsed = parseVoiceAgentInput(rawMediaUrl, hint)
    if (parsed.platform === 'vapi' && parsed.agentId) {
      sanitizedMediaUrl = parsed.agentId
      sanitizedPlatform = 'vapi'
      sanitizedApiKey = rawApiKey || parsed.publicKey || null
    } else if (parsed.platform === 'elevenlabs' && parsed.agentId) {
      sanitizedMediaUrl = parsed.agentId
      sanitizedPlatform = 'elevenlabs'
      sanitizedApiKey = null
    } else if (parsed.platform === 'retell' && !parsed.isShareUrl && parsed.agentId) {
      sanitizedMediaUrl = parsed.agentId
      sanitizedPlatform = 'retell'
      sanitizedApiKey = null
    }
  }

  const normalized = {
    ...project,
    slug: buildPortfolioSlug({
      slug: typeof project.slug === 'string' ? project.slug : null,
      title: typeof project.title === 'string' ? project.title : null,
      id: typeof project.id === 'string' ? project.id : null,
    }),
    media_url: sanitizedMediaUrl,
    voice_platform: sanitizedPlatform,
    api_key: sanitizedApiKey,
    ...(typeof project.case_study_body === 'string'
      ? { case_study_body: sanitizeRichHtml(project.case_study_body) }
      : {}),
  }

  return normalized as unknown as PortfolioProject
}

async function queryPublicPortfolio(options: {
  includeBody: boolean
  limit?: number
  featuredFirst?: boolean
}): Promise<PortfolioProject[]> {
  const baseColumns = [
    'id',
    'title',
    'industry_tag',
    'short_description',
    ...(options.includeBody ? ['case_study_body'] : []),
    'metrics',
    'integrations',
    'media_files',
    'project_type',
    'media_url',
    'cover_image_url',
    'voice_platform',
    'status',
    'is_featured',
    'display_order',
    'created_at',
  ]

  const trySelect = async (
    client: ReturnType<typeof createPublicClient>,
    columns: string[]
  ) => {
    let q = client
      .from('portfolio_projects')
      .select(columns.join(', '))
      .eq('status', 'published')

    if (options.featuredFirst) {
      q = q.order('is_featured', { ascending: false })
    }
    q = q.order('display_order', { ascending: true })

    if (options.limit && options.limit > 0) {
      q = q.limit(options.limit)
    }
    return q
  }

  try {
    const adminClient = createServerSupabaseAdminClient()
    // Try with slug + updated_at + api_key first; fall back cleanly if new columns aren't migrated yet
    let res = await trySelect(adminClient, [...baseColumns, 'slug', 'updated_at', 'api_key'])
    if (res.error && /column .* does not exist/i.test(res.error.message || '')) {
      res = await trySelect(adminClient, [...baseColumns, 'api_key'])
    }
    if (!res.error && res.data) {
      return (res.data as unknown as Array<Record<string, unknown>>).map(
        sanitizePublicPortfolioRow
      )
    }

    // Fallback to public anon client without api_key
    const publicClient = createPublicClient()
    let fb = await trySelect(publicClient, [...baseColumns, 'slug', 'updated_at'])
    if (fb.error && /column .* does not exist/i.test(fb.error.message || '')) {
      fb = await trySelect(publicClient, baseColumns)
    }
    if (!fb.error && fb.data) {
      return (fb.data as unknown as Array<Record<string, unknown>>).map((row) =>
        sanitizePublicPortfolioRow({ ...row, api_key: null })
      )
    }

    return []
  } catch {
    return []
  }
}

const fetchPortfolioCached = unstable_cache(
  async (includeBody: boolean, limit: number, featuredFirst: boolean) =>
    queryPublicPortfolio({
      includeBody,
      limit: limit > 0 ? limit : undefined,
      featuredFirst,
    }),
  ['public-portfolio-projects'],
  { revalidate: 60, tags: [CACHE_TAGS.portfolio] }
)

export const getPublicPortfolioProjects = cache(
  async (options?: { includeBody?: boolean; limit?: number; featuredFirst?: boolean }) =>
    fetchPortfolioCached(
      options?.includeBody ?? true,
      options?.limit ?? 0,
      options?.featuredFirst ?? false
    )
)

export const getPublicPortfolioProjectBySlug = cache(
  async (slug: string): Promise<PortfolioProject | null> => {
    const normalized = slug.trim().toLowerCase()
    if (!normalized) return null
    const all = await getPublicPortfolioProjects({ includeBody: true })
    return (
      all.find(
        (p) =>
          (p.slug || '').toLowerCase() === normalized ||
          (p.id || '').toLowerCase() === normalized
      ) || null
    )
  }
)

const fetchPublishedBlogIndexCached = unstable_cache(
  async (): Promise<BlogPostRecord[]> => {
    try {
      const supabase = createPublicClient()
      const nowIso = new Date().toISOString()

      // Support scheduled publishing (`published_at <= now()` or null)
      let res = await supabase
        .from('blog_posts')
        .select('id, title, slug, excerpt, cover_image_url, author, published_at, created_at, updated_at')
        .eq('status', 'published')
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .order('published_at', { ascending: false, nullsFirst: false })

      if (res.error && /column .*updated_at.* does not exist/i.test(res.error.message || '')) {
        res = await supabase
          .from('blog_posts')
          .select('id, title, slug, excerpt, cover_image_url, author, published_at, created_at')
          .eq('status', 'published')
          .or(`published_at.is.null,published_at.lte.${nowIso}`)
          .order('published_at', { ascending: false, nullsFirst: false }) as typeof res
      }

      if (res.error || !res.data) return []
      return res.data as BlogPostRecord[]
    } catch {
      return []
    }
  },
  ['public-blog-index'],
  { revalidate: 300, tags: [CACHE_TAGS.blog] }
)

export const getPublicPublishedBlogIndex = cache(async () => ({
  data: await fetchPublishedBlogIndexCached(),
}))

const fetchBlogPostBySlugCached = unstable_cache(
  async (slug: string): Promise<BlogPostRecord | null> => {
    try {
      const supabase = createPublicClient()
      const nowIso = new Date().toISOString()
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .maybeSingle()

      if (error || !data) return null
      return data as BlogPostRecord
    } catch {
      return null
    }
  },
  ['public-blog-by-slug'],
  { revalidate: 300, tags: [CACHE_TAGS.blog] }
)

export const getPublicBlogPostBySlug = cache(async (slug: string) => ({
  data: await fetchBlogPostBySlugCached(slug),
}))

/**
 * Server-only (NOT a Server Action) lookup for hidden/draft use-case slugs so
 * public pages respect admin unpublishing without exposing an unauthenticated endpoint.
 */
const fetchHiddenUseCaseSlugsCached = unstable_cache(
  async (): Promise<string[]> => {
    try {
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return []
      const supabase = createServerSupabaseAdminClient()
      const { data, error } = await supabase
        .from('use_cases')
        .select('industry_slug')
        .neq('status', 'published')

      if (error || !data) return []
      return data
        .map((row) => (typeof row.industry_slug === 'string' ? row.industry_slug.trim() : ''))
        .filter(Boolean)
    } catch {
      return []
    }
  },
  ['public-hidden-use-case-slugs'],
  { revalidate: 300, tags: [CACHE_TAGS.useCases] }
)

export const getPublicHiddenUseCaseSlugs = cache(async (): Promise<Set<string>> => {
  const list = await fetchHiddenUseCaseSlugsCached()
  return new Set(list)
})

const fetchUseCaseRichOverridesCached = unstable_cache(
  async (): Promise<Record<string, UseCaseExtendedContent>> => {
    try {
      const supabase = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createServerSupabaseAdminClient()
        : createPublicClient()
      const { data, error } = await supabase
        .from('site_settings')
        .select('setting_value')
        .eq('setting_key', 'use_case_rich_overrides')
        .maybeSingle()

      if (error || !data?.setting_value || typeof data.setting_value !== 'object') {
        return {}
      }
      return data.setting_value as Record<string, UseCaseExtendedContent>
    } catch {
      return {}
    }
  },
  ['public-use-case-rich-overrides'],
  { revalidate: 300, tags: [CACHE_TAGS.useCases] }
)

const fetchPublishedUseCasesCached = unstable_cache(
  async (summaryOnly: boolean): Promise<UseCaseRecord[]> => {
    try {
      const supabase = createPublicClient()
      const cols = summaryOnly
        ? 'id, industry_slug, name, headline, subhead, cover_image_url, icon_name, display_order'
        : '*'
      const [{ data, error }, overrides] = await Promise.all([
        supabase
          .from('use_cases')
          .select(cols)
          .eq('status', 'published')
          .order('display_order', { ascending: true }),
        summaryOnly ? Promise.resolve({} as Record<string, UseCaseExtendedContent>) : fetchUseCaseRichOverridesCached(),
      ])

      if (error || !data) return []
      return (data as unknown as UseCaseRecord[]).map((row) => {
        const slug = row.industry_slug?.trim()
        const override = slug ? overrides[slug] : undefined
        if (!override) return row
        return {
          ...row,
          extended_content: { ...(row.extended_content || {}), ...override },
        }
      })
    } catch {
      return []
    }
  },
  ['public-use-cases'],
  { revalidate: 300, tags: [CACHE_TAGS.useCases] }
)

export const getPublicPublishedUseCases = cache(async (summaryOnly = false) => ({
  data: await fetchPublishedUseCasesCached(summaryOnly),
}))

const fetchUseCaseBySlugCached = unstable_cache(
  async (slug: string): Promise<UseCaseRecord | null> => {
    try {
      const supabase = createPublicClient()
      const [{ data, error }, overrides] = await Promise.all([
        supabase
          .from('use_cases')
          .select('*')
          .eq('industry_slug', slug)
          .eq('status', 'published')
          .maybeSingle(),
        fetchUseCaseRichOverridesCached(),
      ])

      if (error || !data) return null
      const record = data as UseCaseRecord
      const override = overrides[slug]
      if (!override) return record
      return {
        ...record,
        extended_content: { ...(record.extended_content || {}), ...override },
      }
    } catch {
      return null
    }
  },
  ['public-use-case-by-slug'],
  { revalidate: 300, tags: [CACHE_TAGS.useCases] }
)

export const getPublicUseCaseBySlug = cache(async (slug: string) => ({
  data: await fetchUseCaseBySlugCached(slug),
}))

const fetchPublishedUseCaseSlugsCached = unstable_cache(
  async (): Promise<
    Array<{ industry_slug: string; updated_at?: string | null; created_at?: string | null }>
  > => {
    try {
      const supabase = createPublicClient()
      let res = await supabase
        .from('use_cases')
        .select('industry_slug, updated_at, created_at')
        .eq('status', 'published')
        .order('display_order', { ascending: true })

      if (res.error && /column .*updated_at.* does not exist/i.test(res.error.message || '')) {
        res = (await supabase
          .from('use_cases')
          .select('industry_slug, created_at')
          .eq('status', 'published')
          .order('display_order', { ascending: true })) as typeof res
      }

      if (res.error || !res.data) return []
      return res.data
    } catch {
      return []
    }
  },
  ['public-use-case-slugs'],
  { revalidate: 300, tags: [CACHE_TAGS.useCases] }
)

export const getPublicPublishedUseCaseSlugs = cache(async () =>
  fetchPublishedUseCaseSlugsCached()
)

const fetchPublishedPlaygroundAppsCached = unstable_cache(
  async (): Promise<PlaygroundAppRecord[]> => {
    try {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from('playground_apps')
        .select('*')
        .eq('status', 'published')
        .order('display_order', { ascending: true })

      if (error || !data) return []

      // Only query legacy icon fallback map if any row lacks icon_name
      const needsFallback = data.some(
        (row) => !(row as { icon_name?: string | null }).icon_name
      )
      let iconMap: Record<string, string> = {}
      if (needsFallback) {
        const { data: mapRow } = await supabase
          .from('site_settings')
          .select('setting_value')
          .eq('setting_key', 'playground_app_icons')
          .maybeSingle()
        if (mapRow?.setting_value && typeof mapRow.setting_value === 'object') {
          iconMap = mapRow.setting_value as Record<string, string>
        }
      }

      return data.map((row) => ({
        ...row,
        icon_name: (row as { icon_name?: string | null }).icon_name || iconMap[row.id] || '',
      })) as PlaygroundAppRecord[]
    } catch {
      return []
    }
  },
  ['public-playground-apps'],
  { revalidate: 300, tags: [CACHE_TAGS.playground] }
)

export const getPublicPublishedPlaygroundApps = cache(async () => ({
  data: await fetchPublishedPlaygroundAppsCached(),
}))

const fetchPublishedServicesCached = unstable_cache(
  async (): Promise<ServiceRecord[]> => {
    try {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from('services')
        .select('id, title, description, icon_name, link, status, display_order')
        .eq('status', 'published')
        .order('display_order', { ascending: true })

      if (error) {
        // Retry without `link` if pre-migration schema
        const retry = await supabase
          .from('services')
          .select('id, title, description, icon_name, status, display_order')
          .eq('status', 'published')
          .order('display_order', { ascending: true })
        return (retry.data || []) as ServiceRecord[]
      }
      return (data || []) as ServiceRecord[]
    } catch {
      return []
    }
  },
  ['public-services'],
  { revalidate: 300, tags: [CACHE_TAGS.services] }
)

export const getPublicPublishedServices = cache(async () => ({
  data: await fetchPublishedServicesCached(),
}))

const fetchPublishedTestimonialsCached = unstable_cache(
  async (): Promise<TestimonialRecord[]> => {
    try {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from('testimonials')
        .select('id, client_name, company, content, image_url, video_url, rating, status, display_order')
        .eq('status', 'published')
        .order('display_order', { ascending: true })

      if (error || !data) return []
      return data as TestimonialRecord[]
    } catch {
      return []
    }
  },
  ['public-testimonials'],
  { revalidate: 300, tags: [CACHE_TAGS.testimonials] }
)

export const getPublicPublishedTestimonials = cache(async () => ({
  data: await fetchPublishedTestimonialsCached(),
}))

const fetchPublishedProcessStepsCached = unstable_cache(
  async (): Promise<ProcessStepRecord[]> => {
    try {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from('process_steps')
        .select('id, title, description, icon_url, status, display_order')
        .eq('status', 'published')
        .order('display_order', { ascending: true })

      if (error || !data) return []
      return data as ProcessStepRecord[]
    } catch {
      return []
    }
  },
  ['public-process-steps'],
  { revalidate: 300, tags: [CACHE_TAGS.processSteps] }
)

export const getPublicPublishedProcessSteps = cache(async () => ({
  data: await fetchPublishedProcessStepsCached(),
}))

const fetchPublishedTechStackCached = unstable_cache(
  async (): Promise<TechStackRecord[]> => {
    try {
      const supabase = createPublicClient()
      const { data, error } = await supabase
        .from('tech_stack')
        .select('id, name, category, icon_url, status, display_order')
        .eq('status', 'published')
        .order('display_order', { ascending: true })

      if (error || !data) return []
      return data as TechStackRecord[]
    } catch {
      return []
    }
  },
  ['public-tech-stack'],
  { revalidate: 300, tags: [CACHE_TAGS.techStack] }
)

export const getPublicPublishedTechStack = cache(async () => ({
  data: await fetchPublishedTechStackCached(),
}))
