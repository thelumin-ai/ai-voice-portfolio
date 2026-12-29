'use client'

import React, { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  FileText,
  FolderKanban,
  KeyRound,
  Layers,
  LayoutGrid,
  ListOrdered,
  Loader2,
  MessageSquare,
  Mic,
  Palette,
  PlayCircle,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
  Webhook,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { DashboardRecentBlog, DashboardRecentLead } from '@/lib/types'
import {
  DASHBOARD_WIDGET_META,
  type DashboardWidgetId,
} from '@/lib/admin/preferences'
import { useAdminPreferences } from '@/components/admin/AdminPreferencesContext'
import {
  ConversionFunnelGraphic,
  HeroWaveformGraphic,
  InteractiveDonutChart,
  KpiSparkline,
  LeadVelocityAreaChart,
} from '@/components/admin/AdminCharts'
import {
  AdminEmptyState,
  AdminErrorBanner,
  AdminStatusBadge,
} from '@/components/admin/AdminStates'
import { Button } from '@/components/ui/button'
import { useAdminToast } from '@/components/admin/AdminToast'
import { polishAllMessyContent, type ContentHealthIssue } from './cleanupActions'

export interface DashboardFunnelAnalytics {
  voiceCalls30d: number
  estimatorAndRoi30d: number
  leads30d: number
  contacted30d: number
  closed30d: number
  caseStudyViews30d: number
  dailyLeadTrend: Array<{ date: string; count: number }>
  webhookTotal: number
  webhookSuccessRate: number | null
}

interface DashboardClientProps {
  adminEmail?: string
  todayLabel?: string
  stats: {
    portfolioCount: number
    totalLeadsCount: number
    recentLeadCount: number
    publishedBlogsCount: number
  }
  moduleCounts: {
    useCases: number
    services: number
    testimonials: number
    techStack: number
    processSteps: number
    playground: number
    seo: number
  }
  attention?: {
    unreadLeads: number
    draftBlogs: number
    draftPortfolio: number
    hasAiKey: boolean
    hasBookingLink: boolean
  }
  analytics?: DashboardFunnelAnalytics
  recentLeads: DashboardRecentLead[]
  recentBlogs: DashboardRecentBlog[]
  contentHealthIssues?: ContentHealthIssue[]
  errors: string[]
}

function formatSafeDate(raw: string | null | undefined): string {
  if (!raw) return '—'
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString()
}

export function DashboardClient({
  adminEmail,
  todayLabel,
  stats,
  moduleCounts,
  attention,
  analytics,
  recentLeads,
  recentBlogs,
  contentHealthIssues = [],
  errors,
}: DashboardClientProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [customizing, setCustomizing] = useState(false)
  const [isPolishing, startPolishing] = useTransition()
  const [remainingHealthIssues, setRemainingHealthIssues] =
    useState<ContentHealthIssue[]>(contentHealthIssues)

  const handleAutoPolish = () => {
    startPolishing(async () => {
      const res = await polishAllMessyContent()
      if (res.error) {
        toast.error(res.error)
      } else {
        setRemainingHealthIssues([])
        toast.success(
          res.updatedCount
            ? `Polished ${res.updatedCount} messy record${res.updatedCount === 1 ? '' : 's'} across your live site!`
            : 'All live content is already clean!'
        )
        router.refresh()
      }
    })
  }
  const {
    preferences,
    moveWidget,
    toggleWidgetVisibility,
    resetDashboardWidgets,
  } = useAdminPreferences()

  const hiddenSet = new Set(preferences.hiddenWidgets)
  const visibleWidgets = preferences.widgetOrder.filter((id) => !hiddenSet.has(id))
  const firstName = adminEmail
    ? adminEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : ''
  const totalDrafts = (attention?.draftBlogs || 0) + (attention?.draftPortfolio || 0)
  const winRate30d =
    analytics && analytics.leads30d > 0
      ? Math.round((analytics.closed30d / analytics.leads30d) * 100)
      : null

  const attentionItems: Array<{
    id: string
    label: string
    cta: string
    href: string
    tone: 'warn' | 'info'
    icon: LucideIcon
  }> = []

  if (attention) {
    if (attention.unreadLeads > 0) {
      attentionItems.push({
        id: 'unread-leads',
        label: `${attention.unreadLeads} new lead${attention.unreadLeads === 1 ? '' : 's'} waiting for follow-up`,
        cta: 'Open Leads',
        href: '/admin/lead-tracker?status=new',
        tone: 'warn',
        icon: Users,
      })
    }
    if (attention.draftBlogs > 0) {
      attentionItems.push({
        id: 'draft-blogs',
        label: `${attention.draftBlogs} draft blog post${attention.draftBlogs === 1 ? '' : 's'} ready to review`,
        cta: 'Review Drafts',
        href: '/admin/blog',
        tone: 'info',
        icon: FileText,
      })
    }
    if (attention.draftPortfolio > 0) {
      attentionItems.push({
        id: 'draft-portfolio',
        label: `${attention.draftPortfolio} draft portfolio project${attention.draftPortfolio === 1 ? '' : 's'}`,
        cta: 'Review Projects',
        href: '/admin/portfolio',
        tone: 'info',
        icon: FolderKanban,
      })
    }
    if (!attention.hasAiKey) {
      attentionItems.push({
        id: 'missing-ai-key',
        label: 'Connect an OpenAI, Claude, Gemini, or OpenRouter key for AI Blog Studio',
        cta: 'Add Key',
        href: '/admin/settings#ai-voice-keys',
        tone: 'info',
        icon: KeyRound,
      })
    }
    if (!attention.hasBookingLink) {
      attentionItems.push({
        id: 'missing-booking',
        label: 'Add your Calendly, Upwork, or Fiverr booking URL',
        cta: 'Configure',
        href: '/admin/settings#consultation-booking',
        tone: 'warn',
        icon: AlertCircle,
      })
    }
  }

  const trend7d = analytics?.dailyLeadTrend.slice(-7).map((d) => d.count) || [0, 0, 0, 0, 0, 0, 0]
  const trend14d = analytics?.dailyLeadTrend.map((d) => d.count) || [0, 0, 0, 0, 0, 0]
  const cumulativeLeadsSpark = trend14d.reduce<number[]>((acc, val) => {
    const prev = acc.length > 0 ? acc[acc.length - 1] : Math.max(0, stats.totalLeadsCount - (analytics?.leads30d || 0))
    acc.push(prev + val)
    return acc
  }, [])

  const kpiCards: Array<{
    label: string
    value: number
    sublabel: string
    icon: LucideIcon
    href: string
    highlight?: boolean
    accentColor: string
    orbClass: string
    spark: number[]
  }> = [
    {
      label: 'Portfolio Projects',
      value: stats.portfolioCount,
      sublabel:
        attention?.draftPortfolio
          ? `${attention.draftPortfolio} draft${attention.draftPortfolio === 1 ? '' : 's'}`
          : 'All live',
      icon: FolderKanban,
      href: '/admin/portfolio',
      accentColor: '#3b82f6',
      orbClass: 'from-blue-500/25 via-blue-500/10 to-cyan-500/15 text-blue-400 border-blue-500/30',
      spark: [
        Math.max(0, stats.portfolioCount - 3),
        Math.max(0, stats.portfolioCount - 2),
        Math.max(0, stats.portfolioCount - 2),
        Math.max(0, stats.portfolioCount - 1),
        Math.max(0, stats.portfolioCount - 1),
        stats.portfolioCount,
      ],
    },
    {
      label: 'Total Leads',
      value: stats.totalLeadsCount,
      sublabel:
        attention?.unreadLeads
          ? `${attention.unreadLeads} awaiting reply`
          : 'Inbox caught up',
      icon: Users,
      href: '/admin/lead-tracker',
      highlight: Boolean(attention?.unreadLeads),
      accentColor: '#8b5cf6',
      orbClass: 'from-violet-500/25 via-violet-500/10 to-fuchsia-500/15 text-violet-400 border-violet-500/30',
      spark: cumulativeLeadsSpark.length >= 2 ? cumulativeLeadsSpark : [0, stats.totalLeadsCount],
    },
    {
      label: 'New Leads (7d)',
      value: stats.recentLeadCount,
      sublabel: analytics ? `${analytics.leads30d} in last 30d` : 'Rolling 7-day window',
      icon: TrendingUp,
      href: '/admin/lead-tracker',
      accentColor: '#10b981',
      orbClass: 'from-emerald-500/25 via-emerald-500/10 to-teal-500/15 text-emerald-400 border-emerald-500/30',
      spark: trend7d,
    },
    {
      label: 'Published Posts',
      value: stats.publishedBlogsCount,
      sublabel:
        attention?.draftBlogs
          ? `${attention.draftBlogs} draft${attention.draftBlogs === 1 ? '' : 's'} in progress`
          : 'No pending drafts',
      icon: FileText,
      href: '/admin/blog',
      accentColor: '#f59e0b',
      orbClass: 'from-amber-500/25 via-amber-500/10 to-orange-500/15 text-amber-400 border-amber-500/30',
      spark: [
        Math.max(0, stats.publishedBlogsCount - 2),
        Math.max(0, stats.publishedBlogsCount - 2),
        Math.max(0, stats.publishedBlogsCount - 1),
        Math.max(0, stats.publishedBlogsCount - 1),
        stats.publishedBlogsCount,
        stats.publishedBlogsCount,
      ],
    },
  ]

  const quickActions: Array<{
    label: string
    description: string
    href: string
    icon: LucideIcon
  }> = [
    {
      label: 'Add Project',
      description: 'Publish new portfolio work',
      href: '/admin/portfolio/new',
      icon: FolderKanban,
    },
    {
      label: 'Write Blog Post',
      description: 'Draft with Markdown or AI News Studio',
      href: '/admin/blog/new',
      icon: FileText,
    },
    {
      label: 'Add Voice Agent',
      description: 'Embed Vapi, Retell, or ElevenLabs demo',
      href: '/admin/playground/new',
      icon: PlayCircle,
    },
    {
      label: 'Edit Site Copy',
      description: 'Hero, headings, pricing, ROI, FAQ & chrome',
      href: '/admin/content',
      icon: FileEdit,
    },
    {
      label: 'Review Leads',
      description: 'Update status or export CSV',
      href: '/admin/lead-tracker',
      icon: Users,
    },
    {
      label: 'Branding & Keys',
      description: 'Logo, social links & AI/Voice keys',
      href: '/admin/settings#admin-branding',
      icon: Palette,
    },
  ]

  const modules: Array<{
    label: string
    count: number
    icon: LucideIcon
    href: string
    color: string
  }> = [
    { label: 'Use Cases', count: moduleCounts.useCases, icon: Layers, href: '/admin/use-cases', color: '#3b82f6' },
    { label: 'Services', count: moduleCounts.services, icon: Briefcase, href: '/admin/services', color: '#8b5cf6' },
    {
      label: 'Testimonials',
      count: moduleCounts.testimonials,
      icon: MessageSquare,
      href: '/admin/testimonials',
      color: '#10b981',
    },
    { label: 'Tech Stack', count: moduleCounts.techStack, icon: Wrench, href: '/admin/tech-stack', color: '#06b6d4' },
    {
      label: 'Process Steps',
      count: moduleCounts.processSteps,
      icon: ListOrdered,
      href: '/admin/process-steps',
      color: '#f59e0b',
    },
    {
      label: 'Playground',
      count: moduleCounts.playground,
      icon: PlayCircle,
      href: '/admin/playground',
      color: '#ec4899',
    },
    { label: 'SEO Routes', count: moduleCounts.seo, icon: Search, href: '/admin/seo', color: '#6366f1' },
  ]

  const contentDonutSlices = [
    { label: 'Portfolio', value: stats.portfolioCount, color: '#3b82f6' },
    { label: 'Blog Posts', value: stats.publishedBlogsCount, color: '#f59e0b' },
    { label: 'Voice Agents', value: moduleCounts.playground, color: '#ec4899' },
    { label: 'Services', value: moduleCounts.services, color: '#8b5cf6' },
    { label: 'Use Cases', value: moduleCounts.useCases, color: '#06b6d4' },
    { label: 'Reviews', value: moduleCounts.testimonials, color: '#10b981' },
  ]

  const renderWidget = (widgetId: DashboardWidgetId) => {
    switch (widgetId) {
      case 'kpi-stats':
        return (
          <section key="kpi-stats" aria-label="Key Metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpiCards.map((stat) => {
              const Icon = stat.icon
              return (
                <Link
                  key={stat.label}
                  href={stat.href}
                  className="group adm-visual-card p-5 flex flex-col justify-between gap-4"
                >
                  {/* Subtle top-right colored ambient aura */}
                  <div
                    className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-35"
                    style={{ backgroundColor: stat.accentColor }}
                    aria-hidden="true"
                  />

                  <div className="relative flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center shadow-sm ${stat.orbClass}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-adm-subtle group-hover:text-adm-text group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>

                  <div className="relative flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-3xl font-bold tracking-tight text-adm-text adm-num leading-none">
                        {stat.value.toLocaleString()}
                      </p>
                      <p className="text-xs font-medium text-adm-muted mt-2">{stat.label}</p>
                      <p
                        className={`text-[11px] font-medium mt-0.5 truncate ${
                          stat.highlight ? 'text-adm-warn-text' : 'text-adm-subtle'
                        }`}
                      >
                        {stat.sublabel}
                      </p>
                    </div>
                    <KpiSparkline
                      values={stat.spark}
                      stroke={stat.accentColor}
                      className="w-20 h-10 shrink-0"
                    />
                  </div>
                </Link>
              )
            })}
          </section>
        )

      case 'quick-actions':
        return (
          <section key="quick-actions" aria-label="Quick Actions" className="adm-surface adm-card-pad">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-adm-text">Quick Actions</h2>
              <span className="adm-hint">Tip: Press ⌘K anywhere for instant jump</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <Link
                    key={action.label}
                    href={action.href}
                    className="group flex items-start gap-3 rounded-xl border border-adm-border bg-adm-surface-2/50 p-3.5 hover:border-adm-accent/50 hover:bg-adm-surface-2 transition-all"
                  >
                    <div className="h-9 w-9 rounded-lg bg-adm-accent-soft text-adm-accent flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-adm-text group-hover:text-adm-accent transition-colors">
                        {action.label}
                      </p>
                      <p className="text-xs text-adm-muted mt-0.5 truncate">
                        {action.description}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )

      case 'content-modules':
        return (
          <section
            key="content-modules"
            aria-label="Content Ecosystem & Modules"
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            {/* Visual Donut Breakdown */}
            <div className="lg:col-span-5 adm-surface-elevated adm-card-pad space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-adm-text">Content Ecosystem</h2>
                  <p className="text-xs text-adm-subtle mt-0.5">
                    Hover any ring slice to inspect module share
                  </p>
                </div>
                <Link
                  href="/admin/content"
                  className="text-xs font-medium text-adm-accent hover:underline shrink-0"
                >
                  Edit Copy →
                </Link>
              </div>
              <InteractiveDonutChart slices={contentDonutSlices} centerLabel="Live Assets" />
            </div>

            {/* Color-Coded Visual Module Tiles */}
            <div className="lg:col-span-7 adm-surface-elevated adm-card-pad flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-adm-text">CMS Modules</h2>
                  <p className="text-xs text-adm-subtle mt-0.5">
                    Jump directly into any live database collection
                  </p>
                </div>
                <span className="text-[11px] font-medium text-adm-subtle adm-num">
                  {modules.reduce((sum, m) => sum + m.count, 0)} records
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {modules.map((mod) => {
                  const Icon = mod.icon
                  return (
                    <Link
                      key={mod.label}
                      href={mod.href}
                      className="group relative overflow-hidden flex flex-col justify-between p-3.5 bg-adm-surface-2/50 border border-adm-border rounded-xl hover:border-adm-accent/50 hover:bg-adm-surface-2 hover:-translate-y-0.5 transition-all"
                    >
                      <div
                        className="absolute inset-x-0 top-0 h-[2px] opacity-70 group-hover:opacity-100 transition-opacity"
                        style={{ backgroundColor: mod.color }}
                      />
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center"
                          style={{
                            backgroundColor: `${mod.color}20`,
                            color: mod.color,
                          }}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-adm-subtle opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div>
                        <span className="text-2xl font-bold text-adm-text adm-num leading-none">
                          {mod.count}
                        </span>
                        <p className="text-xs text-adm-muted mt-1 truncate">{mod.label}</p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          </section>
        )

      case 'recent-leads':
        return (
          <section key="recent-leads" aria-label="Recent Leads" className="adm-surface adm-card-pad min-w-0 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-adm-text">Recent Leads</h2>
              <Link
                href="/admin/lead-tracker"
                className="text-xs font-medium text-adm-accent hover:underline"
              >
                View all →
              </Link>
            </div>
            {recentLeads.length === 0 ? (
              <div className="text-center py-8 my-auto">
                <Users className="h-8 w-8 text-adm-subtle mx-auto mb-2" />
                <p className="text-sm text-adm-muted">
                  No leads yet. Visitors who submit your contact form will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentLeads.map((lead) => {
                  const displayName = lead.name?.trim() || 'Unknown'
                  return (
                    <Link
                      key={lead.id}
                      href={`/admin/lead-tracker?lead=${encodeURIComponent(lead.id)}`}
                      className="group flex items-center justify-between gap-3 p-3 bg-adm-surface-2/50 border border-adm-border rounded-xl hover:border-adm-accent/40 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-full bg-adm-accent-soft border border-adm-accent/25 flex items-center justify-center shrink-0">
                          <span className="text-xs font-bold text-adm-accent">
                            {displayName.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-adm-text group-hover:text-adm-accent transition-colors truncate">
                            {displayName}
                            {lead.company ? (
                              <span className="text-xs font-normal text-adm-muted">
                                {' '}
                                • {lead.company}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-adm-muted truncate">
                            {lead.email || '—'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {lead.status && <AdminStatusBadge status={lead.status} />}
                        <span className="text-xs text-adm-subtle hidden sm:flex items-center gap-1 whitespace-nowrap">
                          <Clock className="h-3 w-3" />
                          {formatSafeDate(lead.created_at)}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </section>
        )

      case 'recent-posts':
        return (
          <section key="recent-posts" aria-label="Recent Blog Posts" className="adm-surface adm-card-pad min-w-0 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-adm-text">Recent Blog Posts</h2>
              <Link
                href="/admin/blog"
                className="text-xs font-medium text-adm-accent hover:underline"
              >
                View all →
              </Link>
            </div>
            {recentBlogs.length === 0 ? (
              <div className="text-center py-8 my-auto">
                <FileText className="h-8 w-8 text-adm-subtle mx-auto mb-2" />
                <p className="text-sm text-adm-muted">
                  No blog posts yet. Create your first post to start sharing insights.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentBlogs.map((post) => (
                  <Link
                    key={post.id}
                    href={`/admin/blog/${post.id}`}
                    className="flex items-center justify-between gap-3 p-3 bg-adm-surface-2/50 border border-adm-border rounded-xl hover:border-adm-accent/40 transition-all group"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-adm-text truncate group-hover:text-adm-accent transition-colors">
                        {post.title || 'Untitled Post'}
                      </p>
                      <p className="text-xs text-adm-subtle mt-0.5">
                        {formatSafeDate(post.created_at)}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <AdminStatusBadge status={post.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )
    }
  }

  // Pair recent-leads & recent-posts side-by-side when adjacent for balanced desktop layout
  const renderedWidgets: React.ReactNode[] = []
  for (let i = 0; i < visibleWidgets.length; i++) {
    const curr = visibleWidgets[i]
    const next = visibleWidgets[i + 1]
    const isPaired =
      (curr === 'recent-leads' && next === 'recent-posts') ||
      (curr === 'recent-posts' && next === 'recent-leads')

    if (isPaired && next) {
      renderedWidgets.push(
        <div key={`${curr}-${next}`} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderWidget(curr)}
          {renderWidget(next)}
        </div>
      )
      i++
    } else {
      renderedWidgets.push(renderWidget(curr))
    }
  }

  return (
    <div className="space-y-6">
      {/* Executive Voice AI Command Hero Banner */}
      <section className="adm-hero-banner p-5 sm:p-6">
        <HeroWaveformGraphic className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-64 sm:w-80 h-28 opacity-25 dark:opacity-35 hidden sm:block" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-adm-success-border bg-adm-success-bg px-2.5 py-0.5 font-semibold text-adm-success-text hover:opacity-90 transition-opacity"
              >
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-60" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
                </span>
                Site Live
                <ExternalLink className="w-3 h-3" />
              </a>

              {todayLabel && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-adm-border bg-adm-surface-2/80 px-2.5 py-0.5 text-[11px] font-medium text-adm-muted">
                  <Clock className="w-3 h-3 text-adm-subtle" />
                  {todayLabel}
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-adm-text">
                {firstName ? `Welcome back, ${firstName}` : 'Executive Command Center'}
              </h1>
              <p className="text-sm text-adm-muted mt-1 max-w-xl">
                Real-time pulse of your AI voice demos, inbound lead funnel, and live site ecosystem.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
              <Link
                href="/admin/lead-tracker?status=new"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium transition-colors ${
                  attention?.unreadLeads
                    ? 'border-adm-warn-border bg-adm-warn-bg text-adm-warn-text'
                    : 'border-adm-border bg-adm-surface/80 text-adm-muted hover:text-adm-text'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span className="adm-num">
                  {attention?.unreadLeads
                    ? `${attention.unreadLeads} unread lead${attention.unreadLeads === 1 ? '' : 's'}`
                    : 'Inbox zero'}
                </span>
              </Link>

              <Link
                href="/admin/playground"
                className="inline-flex items-center gap-1.5 rounded-full border border-adm-border bg-adm-surface/80 px-2.5 py-1 font-medium text-adm-muted hover:text-adm-text transition-colors"
              >
                <Mic className="w-3.5 h-3.5 text-adm-accent" />
                <span className="adm-num">{moduleCounts.playground} Voice Agents</span>
              </Link>

              {totalDrafts > 0 && (
                <Link
                  href="/admin/blog"
                  className="inline-flex items-center gap-1.5 rounded-full border border-adm-border bg-adm-surface/80 px-2.5 py-1 font-medium text-adm-muted hover:text-adm-text transition-colors"
                >
                  <FileEdit className="w-3.5 h-3.5 text-adm-accent" />
                  <span className="adm-num">
                    {totalDrafts} draft{totalDrafts === 1 ? '' : 's'}
                  </span>
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant={customizing ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCustomizing((prev) => !prev)}
            >
              <SlidersHorizontal className="h-4 w-4 mr-1.5" />
              {customizing ? 'Done Customizing' : 'Customize'}
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/portfolio/new">
                <PlusCircle className="h-4 w-4 mr-1.5" />
                Add Project
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/admin/blog/new">
                <PlusCircle className="h-4 w-4 mr-1.5" />
                New Post
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {errors.length > 0 && (
        <AdminErrorBanner
          title="Some dashboard metrics failed to load"
          message={errors.join(' • ')}
        />
      )}

      {remainingHealthIssues.length > 0 && (
        <section
          aria-label="Content quality cleanup"
          className="rounded-2xl border border-adm-accent/35 bg-adm-accent-soft/50 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-sm font-bold text-adm-text">
              <Sparkles className="w-4 h-4 text-adm-accent shrink-0" />
              <span>
                {remainingHealthIssues.length} content section
                {remainingHealthIssues.length === 1 ? '' : 's'} can be auto-filled &amp; polished in
                your database
              </span>
            </div>
            <ul className="text-xs text-adm-muted space-y-1 pl-6 list-disc">
              {remainingHealthIssues.map((issue) => (
                <li key={issue.id}>
                  <strong className="text-adm-text">{issue.area}:</strong> {issue.summary}
                </li>
              ))}
            </ul>
          </div>
          <Button
            type="button"
            disabled={isPolishing}
            onClick={handleAutoPolish}
            className="shrink-0"
          >
            {isPolishing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Polishing Live Content...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Fix &amp; Fill All Messy Sections
              </>
            )}
          </Button>
        </section>
      )}

      {/* Actionable Needs Attention & Workspace Health Strip */}
      {attention && (
        <section
          aria-label="Workspace readiness"
          className="adm-surface p-4 flex flex-col gap-2.5"
        >
          {attentionItems.length === 0 ? (
            <div className="flex items-center gap-2.5 text-sm text-adm-success-text">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="font-medium">
                Workspace healthy — no unread leads, pending drafts, or missing integrations.
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-adm-muted">
                  Needs Attention ({attentionItems.length})
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {attentionItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={`group flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs transition-colors ${
                        item.tone === 'warn'
                          ? 'border-adm-warn-border bg-adm-warn-bg text-adm-warn-text'
                          : 'border-adm-border bg-adm-surface-2/60 text-adm-text hover:border-adm-accent/40'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate font-medium">{item.label}</span>
                      </span>
                      <span className="font-semibold whitespace-nowrap shrink-0 group-hover:underline">
                        {item.cta} →
                      </span>
                    </Link>
                  )
                })}
              </div>
            </>
          )}
        </section>
      )}

      {customizing && (
        <div className="adm-surface adm-card-pad space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-adm-border pb-3">
            <div>
              <h2 className="text-sm font-semibold text-adm-text">
                Customize Dashboard Layout
              </h2>
              <p className="adm-hint">
                Reorder sections or toggle visibility. Saved automatically in your browser.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetDashboardWidgets}
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Reset Default Layout
            </Button>
          </div>

          <div className="space-y-2">
            {preferences.widgetOrder.map((widgetId, idx) => {
              const meta = DASHBOARD_WIDGET_META[widgetId]
              const isHidden = hiddenSet.has(widgetId)
              return (
                <div
                  key={widgetId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-adm-border bg-adm-surface-2/50 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-adm-text">{meta.label}</p>
                    <p className="text-xs text-adm-muted">{meta.description}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={idx === 0}
                      aria-label={`Move ${meta.label} up`}
                      onClick={() => moveWidget(widgetId, 'up')}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={idx === preferences.widgetOrder.length - 1}
                      aria-label={`Move ${meta.label} down`}
                      onClick={() => moveWidget(widgetId, 'down')}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant={isHidden ? 'outline' : 'secondary'}
                      size="sm"
                      onClick={() => toggleWidgetVisibility(widgetId)}
                      className="min-w-[94px]"
                    >
                      {isHidden ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5 mr-1.5" />
                          Hidden
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 mr-1.5" />
                          Visible
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Conversion Funnel & 14-Day Lead Velocity Strip */}
      {analytics && (
        <section
          aria-label="30-day funnel and lead velocity"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <div className="lg:col-span-7 adm-surface-elevated adm-card-pad space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-adm-accent-soft text-adm-accent flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-adm-text flex items-center gap-2">
                    30-Day Conversion Funnel
                    {winRate30d !== null && (
                      <span className="rounded-full border border-adm-success-border bg-adm-success-bg px-2 py-0.5 text-[10px] font-semibold text-adm-success-text adm-num">
                        {winRate30d}% close rate
                      </span>
                    )}
                  </h2>
                </div>
              </div>
              <Link
                href="/admin/lead-tracker"
                className="text-xs font-medium text-adm-accent hover:underline"
              >
                Open CRM →
              </Link>
            </div>

            <ConversionFunnelGraphic
              stages={[
                {
                  label: 'Voice Demos',
                  sublabel: 'Live AI calls',
                  value: analytics.voiceCalls30d,
                  color: '#3b82f6',
                  glowClass: 'bg-blue-500/20',
                },
                {
                  label: 'ROI / Estimator',
                  sublabel: 'Interactive tools',
                  value: analytics.estimatorAndRoi30d,
                  color: '#8b5cf6',
                  glowClass: 'bg-violet-500/20',
                },
                {
                  label: 'Leads (30d)',
                  sublabel: `${analytics.contacted30d} contacted`,
                  value: analytics.leads30d,
                  color: '#06b6d4',
                  glowClass: 'bg-cyan-500/20',
                },
                {
                  label: 'Closed / Won',
                  sublabel: 'Converted deals',
                  value: analytics.closed30d,
                  color: '#10b981',
                  glowClass: 'bg-emerald-500/20',
                },
              ]}
            />
          </div>

          <div className="lg:col-span-5 adm-surface-elevated adm-card-pad flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-adm-text">14-Day Lead Velocity</h2>
              </div>
              <Link
                href="/admin/webhooks"
                className="inline-flex items-center gap-1.5 rounded-full border border-adm-border bg-adm-surface-2/80 px-2.5 py-0.5 text-[11px] font-medium text-adm-muted hover:text-adm-text transition-colors"
              >
                <Webhook className="w-3 h-3 text-adm-accent" />
                {analytics.webhookSuccessRate !== null
                  ? `Webhooks ${analytics.webhookSuccessRate}%`
                  : 'Webhooks'}
              </Link>
            </div>

            <LeadVelocityAreaChart data={analytics.dailyLeadTrend} />

            {analytics.caseStudyViews30d > 0 && (
              <div className="flex items-center justify-between pt-2 border-t border-adm-border text-[11px] text-adm-subtle">
                <span>Case study page engagement (30d)</span>
                <span className="font-semibold text-adm-text adm-num">
                  {analytics.caseStudyViews30d.toLocaleString()} views
                </span>
              </div>
            )}
          </div>
        </section>
      )}

      {visibleWidgets.length === 0 ? (
        <div className="adm-surface adm-card-pad">
          <AdminEmptyState
            icon={LayoutGrid}
            title="All dashboard widgets are hidden"
            description="Restore the default dashboard widget layout or toggle individual widgets back on."
            action={
              <Button type="button" size="sm" onClick={resetDashboardWidgets}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore Default Widgets
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-6">{renderedWidgets}</div>
      )}
    </div>
  )
}
