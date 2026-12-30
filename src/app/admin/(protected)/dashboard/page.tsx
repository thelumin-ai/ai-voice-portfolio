import { redirect } from 'next/navigation'
import { getAdminNewLeadsCount, requireAdmin } from '@/lib/auth/admin'
import {
  evaluateMessyLiveContent,
  getPortfolioBodyCheckCandidateIds,
  REAL_ESTATE_TYPO_BLOG_SLUG,
} from '@/lib/admin/contentHealth'
import { DashboardClient, type DashboardFunnelAnalytics } from './DashboardClient'
import type { DashboardRecentBlog, DashboardRecentLead, UseCaseRecord } from '@/lib/types'

export const dynamic = 'force-dynamic'

const DASHBOARD_SETTING_KEYS = [
  'openai_api_key',
  'anthropic_api_key',
  'gemini_api_key',
  'openrouter_api_key',
  'consultation_provider',
  'consultation_link_upwork',
  'consultation_link_fiverr',
  'consultation_link_calendly',
  'about_content',
  'social_links',
  'footer_text',
] as const

function getRecentCutoffIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

export default async function DashboardPage() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    redirect('/admin/login')
  }
  const supabase = auth.supabase
  const sevenDaysAgo = getRecentCutoffIso(7)
  const thirtyDaysAgo = getRecentCutoffIso(30)

  // Single-pass lightweight queries: each table is queried once and reused for
  // KPI counts, recent previews, and content-health diagnostics (no full blog Markdown
  // or portfolio rich-HTML bodies downloaded on dashboard load).
  const [
    portfolioRes,
    blogsRes,
    useCasesRes,
    playgroundRes,
    testimonialsRes,
    processStepsRes,
    servicesRes,
    techStackRes,
    seoRes,
    leadsCountRes,
    unreadLeadsRes,
    recentLeadsRes,
    leads30dRes,
    settingsRes,
    analytics30dRes,
    webhookDeliveriesRes,
  ] = await Promise.all([
    supabase
      .from('portfolio_projects')
      .select(
        'id, slug, title, status, industry_tag, short_description, cover_image_url, integrations, media_files'
      ),
    supabase
      .from('blog_posts')
      .select('id, slug, title, status, created_at, excerpt, author, cover_image_url')
      .order('created_at', { ascending: false }),
    supabase
      .from('use_cases')
      .select('id, industry_slug, name, headline, subhead, problem, features, flow, results'),
    supabase.from('playground_apps').select('id, title'),
    supabase.from('testimonials').select('id, client_name, content'),
    supabase
      .from('process_steps')
      .select('id, title, description, display_order')
      .order('display_order', { ascending: true }),
    supabase.from('services').select('id', { count: 'exact', head: true }),
    supabase.from('tech_stack').select('id', { count: 'exact', head: true }),
    supabase.from('seo_settings').select('id', { count: 'exact', head: true }),
    supabase.from('leads').select('id', { count: 'exact', head: true }),
    getAdminNewLeadsCount(),
    supabase
      .from('leads')
      .select('id, name, email, company, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('leads')
      .select('status, created_at')
      .gte('created_at', thirtyDaysAgo)
      .limit(500),
    supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', [...DASHBOARD_SETTING_KEYS]),
    // Optional telemetry queries (gracefully degraded if schema not migrated yet)
    supabase
      .from('analytics_events')
      .select('event_name, created_at')
      .gte('created_at', thirtyDaysAgo)
      .limit(2000)
      .then((r) =>
        r.error ? { data: [] as Array<{ event_name: string; created_at: string }> } : r
      ),
    supabase
      .from('webhook_deliveries')
      .select('ok')
      .order('created_at', { ascending: false })
      .limit(30)
      .then((r) => (r.error ? { data: [] as Array<{ ok: boolean }> } : r)),
  ])

  const portfolioRows = portfolioRes.data || []
  const blogRows = blogsRes.data || []
  const useCaseRows = (useCasesRes.data || []) as Partial<UseCaseRecord>[]
  const playgroundRows = playgroundRes.data || []
  const testimonialRows = testimonialsRes.data || []
  const processStepRows = processStepsRes.data || []
  const settingsRows = settingsRes.data || []
  const leads30d = Array.isArray(leads30dRes.data) ? leads30dRes.data : []

  // Targeted follow-up checks ONLY when actually needed (avoids transferring large HTML/Markdown blobs)
  const bodyCandidateIds = getPortfolioBodyCheckCandidateIds(portfolioRows)
  const hasRealEstateSlug = blogRows.some(
    (b) => (b.slug || '').trim() === REAL_ESTATE_TYPO_BLOG_SLUG
  )
  const needsExact7dLeadCount = leads30d.length >= 500

  const [bodyCheckRes, typoBlogRes, exact7dLeadsRes] = await Promise.all([
    bodyCandidateIds.length > 0
      ? supabase
          .from('portfolio_projects')
          .select('id, case_study_body')
          .in('id', bodyCandidateIds)
      : Promise.resolve({ data: [] as Array<{ id: string; case_study_body?: string | null }> }),
    hasRealEstateSlug
      ? supabase
          .from('blog_posts')
          .select('id')
          .eq('slug', REAL_ESTATE_TYPO_BLOG_SLUG)
          .ilike('content', '%data/mode lock-in%')
          .maybeSingle()
      : Promise.resolve({ data: null }),
    needsExact7dLeadCount
      ? supabase
          .from('leads')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', sevenDaysAgo)
      : Promise.resolve({ count: null, error: null }),
  ])

  const emptyCaseStudyIds = new Set<string>(
    (bodyCheckRes.data || []).filter((r) => !r.case_study_body?.trim()).map((r) => r.id)
  )

  const contentHealthIssues = evaluateMessyLiveContent({
    useCases: useCaseRows,
    portfolio: portfolioRows,
    emptyCaseStudyIds,
    playgroundApps: playgroundRows,
    blogs: blogRows,
    hasRealEstateBlogBodyTypo: Boolean(typoBlogRes.data),
    testimonials: testimonialRows,
    settingsRows,
    processSteps: processStepRows,
  })

  const queryErrors: Array<{ source: string; err: { message?: string } | null }> = [
    { source: 'Portfolio', err: portfolioRes.error },
    { source: 'Blog Posts', err: blogsRes.error },
    { source: 'Use Cases', err: useCasesRes.error },
    { source: 'Playground', err: playgroundRes.error },
    { source: 'Testimonials', err: testimonialsRes.error },
    { source: 'Process Steps', err: processStepsRes.error },
    { source: 'Services', err: servicesRes.error },
    { source: 'Tech Stack', err: techStackRes.error },
    { source: 'SEO', err: seoRes.error },
    { source: 'Leads', err: leadsCountRes.error },
    ...(unreadLeadsRes.error
      ? [{ source: 'Unread Leads', err: { message: unreadLeadsRes.error } }]
      : []),
    { source: 'Recent Leads', err: recentLeadsRes.error },
    { source: 'Settings', err: settingsRes.error },
    ...(exact7dLeadsRes.error ? [{ source: 'Recent Leads Count', err: exact7dLeadsRes.error }] : []),
  ]

  const errors = queryErrors
    .filter((item) => Boolean(item.err?.message))
    .map((item) => `${item.source}: ${item.err?.message}`)

  // Derive settings readiness flags from the single site_settings fetch
  const settingVal = (key: string): string => {
    const found = settingsRows.find((r) => r.setting_key === key)?.setting_value
    return typeof found === 'string' ? found.trim() : String(found || '').trim()
  }

  const hasAiKey = Boolean(
    settingVal('openai_api_key') ||
      settingVal('anthropic_api_key') ||
      settingVal('gemini_api_key') ||
      settingVal('openrouter_api_key') ||
      process.env.OPENAI_API_KEY ||
      process.env.ANTHROPIC_API_KEY ||
      process.env.GEMINI_API_KEY ||
      process.env.OPENROUTER_API_KEY
  )
  const consultationProvider = settingVal('consultation_provider') || 'internal'
  const hasBookingLink = Boolean(
    consultationProvider === 'internal' ||
      settingVal('consultation_link_upwork') ||
      settingVal('consultation_link_fiverr') ||
      settingVal('consultation_link_calendly')
  )

  // Derive counts & previews in memory from single-pass rows
  const draftPortfolioCount = portfolioRows.filter((p) => p.status === 'draft').length
  const publishedBlogsCount = blogRows.filter((b) => b.status === 'published').length
  const draftBlogsCount = blogRows.filter((b) => b.status === 'draft').length
  const recentBlogs: DashboardRecentBlog[] = blogRows.slice(0, 5).map((b) => ({
    id: b.id,
    title: b.title,
    status: b.status,
    created_at: b.created_at,
    slug: b.slug,
  }))

  const recentLeadCount = needsExact7dLeadCount
    ? exact7dLeadsRes.count || 0
    : leads30d.filter((l) => typeof l.created_at === 'string' && l.created_at >= sevenDaysAgo).length

  // Build 14-day lead trend buckets + 30-day funnel counts
  const analytics30d = Array.isArray(analytics30dRes.data) ? analytics30dRes.data : []
  const deliveries = Array.isArray(webhookDeliveriesRes.data) ? webhookDeliveriesRes.data : []

  const eventCounts = analytics30d.reduce<Record<string, number>>((acc, row) => {
    const key = row.event_name || ''
    if (key) acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  const today = new Date()
  const dailyLeadTrend: Array<{ date: string; count: number }> = []
  const trendMap = new Map<string, number>()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
    const key = d.toISOString().slice(0, 10)
    trendMap.set(key, 0)
    dailyLeadTrend.push({ date: key, count: 0 })
  }
  for (const row of leads30d) {
    const dayKey = typeof row.created_at === 'string' ? row.created_at.slice(0, 10) : ''
    if (dayKey && trendMap.has(dayKey)) {
      trendMap.set(dayKey, (trendMap.get(dayKey) || 0) + 1)
    }
  }
  for (const bucket of dailyLeadTrend) {
    bucket.count = trendMap.get(bucket.date) || 0
  }

  const closed30d = leads30d.filter((l) => l.status === 'closed').length
  const contacted30d = leads30d.filter((l) => l.status === 'contacted').length
  const webhookSuccessCount = deliveries.filter((d) => d.ok).length

  const analytics: DashboardFunnelAnalytics = {
    voiceCalls30d: eventCounts['playground_call_started'] || 0,
    estimatorAndRoi30d:
      (eventCounts['estimator_completed'] || 0) + (eventCounts['roi_calculated'] || 0),
    leads30d: leads30d.length,
    contacted30d,
    closed30d,
    caseStudyViews30d: eventCounts['case_study_viewed'] || 0,
    dailyLeadTrend,
    webhookTotal: deliveries.length,
    webhookSuccessRate:
      deliveries.length > 0 ? Math.round((webhookSuccessCount / deliveries.length) * 100) : null,
  }

  const todayLabel = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })

  return (
    <DashboardClient
      adminEmail={auth.user?.email || ''}
      todayLabel={todayLabel}
      stats={{
        portfolioCount: portfolioRows.length,
        totalLeadsCount: leadsCountRes.count || 0,
        recentLeadCount,
        publishedBlogsCount,
      }}
      moduleCounts={{
        useCases: useCaseRows.length,
        services: servicesRes.count || 0,
        testimonials: testimonialRows.length,
        techStack: techStackRes.count || 0,
        processSteps: processStepRows.length,
        playground: playgroundRows.length,
        seo: seoRes.count || 0,
      }}
      attention={{
        unreadLeads: unreadLeadsRes.count || 0,
        draftBlogs: draftBlogsCount,
        draftPortfolio: draftPortfolioCount,
        hasAiKey,
        hasBookingLink,
      }}
      analytics={analytics}
      recentLeads={(recentLeadsRes.data || []) as DashboardRecentLead[]}
      recentBlogs={recentBlogs}
      contentHealthIssues={contentHealthIssues}
      errors={errors}
    />
  )
}
