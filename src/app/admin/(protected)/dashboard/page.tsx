import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth/admin'
import { getAdminSiteSettings } from '../settings/actions'
import { detectMessyLiveContent } from './cleanupActions'
import { DashboardClient, type DashboardFunnelAnalytics } from './DashboardClient'
import type { DashboardRecentBlog, DashboardRecentLead } from '@/lib/types'

export const dynamic = 'force-dynamic'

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

  const [
    portfolioRes,
    leadsRes,
    recentLeadCountRes,
    unreadLeadsRes,
    blogRes,
    draftBlogsRes,
    draftPortfolioRes,
    useCasesRes,
    servicesRes,
    testimonialsRes,
    techStackRes,
    processStepsRes,
    playgroundRes,
    seoRes,
    recentLeadsRes,
    recentBlogRes,
    settingsRes,
    leads30dRes,
    analytics30dRes,
    webhookDeliveriesRes,
    contentHealthIssues,
  ] = await Promise.all([
    supabase.from('portfolio_projects').select('*', { count: 'exact', head: true }),
    supabase.from('leads').select('*', { count: 'exact', head: true }),
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', sevenDaysAgo),
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'new'),
    supabase
      .from('blog_posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published'),
    supabase
      .from('blog_posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'draft'),
    supabase
      .from('portfolio_projects')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'draft'),
    supabase.from('use_cases').select('*', { count: 'exact', head: true }),
    supabase.from('services').select('*', { count: 'exact', head: true }),
    supabase.from('testimonials').select('*', { count: 'exact', head: true }),
    supabase.from('tech_stack').select('*', { count: 'exact', head: true }),
    supabase.from('process_steps').select('*', { count: 'exact', head: true }),
    supabase.from('playground_apps').select('*', { count: 'exact', head: true }),
    supabase.from('seo_settings').select('*', { count: 'exact', head: true }),
    supabase
      .from('leads')
      .select('id, name, email, company, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('blog_posts')
      .select('id, title, status, created_at, slug')
      .order('created_at', { ascending: false })
      .limit(5),
    getAdminSiteSettings().catch(() => ({ data: null, error: undefined })),
    // Optional telemetry queries (gracefully degraded if schema not migrated yet)
    supabase
      .from('leads')
      .select('status, created_at')
      .gte('created_at', thirtyDaysAgo)
      .limit(500),
    supabase
      .from('analytics_events')
      .select('event_name, created_at')
      .gte('created_at', thirtyDaysAgo)
      .limit(2000)
      .then((r) => (r.error ? { data: [] as Array<{ event_name: string; created_at: string }> } : r)),
    supabase
      .from('webhook_deliveries')
      .select('ok')
      .order('created_at', { ascending: false })
      .limit(30)
      .then((r) => (r.error ? { data: [] as Array<{ ok: boolean }> } : r)),
    detectMessyLiveContent(supabase),
  ])

  const queryErrors: Array<{ source: string; err: { message?: string } | null }> = [
    { source: 'Portfolio', err: portfolioRes.error },
    { source: 'Leads', err: leadsRes.error },
    { source: 'Recent Leads Count', err: recentLeadCountRes.error },
    { source: 'Unread Leads', err: unreadLeadsRes.error },
    { source: 'Blog Posts', err: blogRes.error },
    { source: 'Draft Blogs', err: draftBlogsRes.error },
    { source: 'Draft Portfolio', err: draftPortfolioRes.error },
    { source: 'Use Cases', err: useCasesRes.error },
    { source: 'Services', err: servicesRes.error },
    { source: 'Testimonials', err: testimonialsRes.error },
    { source: 'Tech Stack', err: techStackRes.error },
    { source: 'Process Steps', err: processStepsRes.error },
    { source: 'Playground', err: playgroundRes.error },
    { source: 'SEO', err: seoRes.error },
    { source: 'Recent Leads', err: recentLeadsRes.error },
    { source: 'Recent Blog', err: recentBlogRes.error },
    ...(settingsRes?.error ? [{ source: 'Settings', err: { message: settingsRes.error } }] : []),
  ]

  const errors = queryErrors
    .filter((item) => Boolean(item.err?.message))
    .map((item) => `${item.source}: ${item.err?.message}`)

  const settings = settingsRes?.data
  const configuredSecrets =
    'configuredSecrets' in (settingsRes || {})
      ? (settingsRes as { configuredSecrets?: Record<string, boolean> }).configuredSecrets
      : undefined

  const hasAiKey = Boolean(
    configuredSecrets?.openai_api_key ||
      configuredSecrets?.anthropic_api_key ||
      configuredSecrets?.gemini_api_key ||
      configuredSecrets?.openrouter_api_key ||
      process.env.OPENAI_API_KEY ||
      process.env.ANTHROPIC_API_KEY ||
      process.env.GEMINI_API_KEY ||
      process.env.OPENROUTER_API_KEY
  )
  const hasBookingLink = Boolean(
    settings?.consultation_provider === 'internal' ||
      settings?.consultation_link_upwork?.trim() ||
      settings?.consultation_link_fiverr?.trim() ||
      settings?.consultation_link_calendly?.trim()
  )

  // Build 14-day lead trend buckets + 30-day funnel counts
  const leads30d = Array.isArray(leads30dRes.data) ? leads30dRes.data : []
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
        portfolioCount: portfolioRes.count || 0,
        totalLeadsCount: leadsRes.count || 0,
        recentLeadCount: recentLeadCountRes.count || 0,
        publishedBlogsCount: blogRes.count || 0,
      }}
      moduleCounts={{
        useCases: useCasesRes.count || 0,
        services: servicesRes.count || 0,
        testimonials: testimonialsRes.count || 0,
        techStack: techStackRes.count || 0,
        processSteps: processStepsRes.count || 0,
        playground: playgroundRes.count || 0,
        seo: seoRes.count || 0,
      }}
      attention={{
        unreadLeads: unreadLeadsRes.count || 0,
        draftBlogs: draftBlogsRes.count || 0,
        draftPortfolio: draftPortfolioRes.count || 0,
        hasAiKey,
        hasBookingLink,
      }}
      analytics={analytics}
      recentLeads={(recentLeadsRes.data || []) as DashboardRecentLead[]}
      recentBlogs={(recentBlogRes.data || []) as DashboardRecentBlog[]}
      contentHealthIssues={contentHealthIssues}
      errors={errors}
    />
  )
}
