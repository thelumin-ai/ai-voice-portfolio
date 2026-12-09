'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileEdit,
  FileText,
  FolderKanban,
  KeyRound,
  Layers,
  LayoutGrid,
  ListOrdered,
  MessageSquare,
  Mic,
  Palette,
  PlayCircle,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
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
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import {
  AdminEmptyState,
  AdminErrorBanner,
  AdminStatusBadge,
} from '@/components/admin/AdminStates'
import { Button } from '@/components/ui/button'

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
  errors: string[]
}

function formatSafeDate(raw: string | null | undefined): string {
  if (!raw) return '—'
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString()
}

export function DashboardClient({
  stats,
  moduleCounts,
  attention,
  analytics,
  recentLeads,
  recentBlogs,
  errors,
}: DashboardClientProps) {
  const [customizing, setCustomizing] = useState(false)
  const {
    preferences,
    moveWidget,
    toggleWidgetVisibility,
    resetDashboardWidgets,
  } = useAdminPreferences()

  const hiddenSet = new Set(preferences.hiddenWidgets)
  const visibleWidgets = preferences.widgetOrder.filter((id) => !hiddenSet.has(id))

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

  const kpiCards: Array<{
    label: string
    value: number
    icon: LucideIcon
    href: string
  }> = [
    {
      label: 'Portfolio Projects',
      value: stats.portfolioCount,
      icon: FolderKanban,
      href: '/admin/portfolio',
    },
    {
      label: 'Total Leads',
      value: stats.totalLeadsCount,
      icon: Users,
      href: '/admin/lead-tracker',
    },
    {
      label: 'New Leads (7d)',
      value: stats.recentLeadCount,
      icon: TrendingUp,
      href: '/admin/lead-tracker',
    },
    {
      label: 'Published Posts',
      value: stats.publishedBlogsCount,
      icon: FileText,
      href: '/admin/blog',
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
      description: 'Hero, About & Problem text',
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
  }> = [
    { label: 'Use Cases', count: moduleCounts.useCases, icon: Layers, href: '/admin/use-cases' },
    { label: 'Services', count: moduleCounts.services, icon: Briefcase, href: '/admin/services' },
    {
      label: 'Testimonials',
      count: moduleCounts.testimonials,
      icon: MessageSquare,
      href: '/admin/testimonials',
    },
    { label: 'Tech Stack', count: moduleCounts.techStack, icon: Wrench, href: '/admin/tech-stack' },
    {
      label: 'Process Steps',
      count: moduleCounts.processSteps,
      icon: ListOrdered,
      href: '/admin/process-steps',
    },
    {
      label: 'Playground',
      count: moduleCounts.playground,
      icon: PlayCircle,
      href: '/admin/playground',
    },
    { label: 'SEO Routes', count: moduleCounts.seo, icon: Search, href: '/admin/seo' },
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
                  className="group adm-surface p-5 hover:border-adm-accent/50 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-adm-accent/25 bg-adm-accent-soft text-adm-accent">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-adm-subtle group-hover:text-adm-accent transition-colors" />
                  </div>
                  <p className="text-3xl font-bold text-adm-text">{stat.value}</p>
                  <p className="text-sm text-adm-muted mt-1">{stat.label}</p>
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
          <section key="content-modules" aria-label="Content Modules" className="adm-surface adm-card-pad">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-adm-text">Content Modules</h2>
              <span className="adm-hint">Live database record counts</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {modules.map((mod) => {
                const Icon = mod.icon
                return (
                  <Link
                    key={mod.label}
                    href={mod.href}
                    className="group flex flex-col items-center p-3.5 bg-adm-surface-2/50 border border-adm-border rounded-xl hover:border-adm-accent/50 hover:bg-adm-surface-2 transition-all text-center"
                  >
                    <Icon className="h-4 w-4 text-adm-subtle group-hover:text-adm-accent mb-2 transition-colors" />
                    <span className="text-2xl font-bold text-adm-text">{mod.count}</span>
                    <span className="text-xs text-adm-muted mt-1">{mod.label}</span>
                  </Link>
                )
              })}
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
      <AdminPageHeader
        title="Dashboard"
        description="Overview of your portfolio metrics, inbound leads, and content modules."
        actions={
          <>
            <Button
              type="button"
              variant={customizing ? 'default' : 'outline'}
              onClick={() => setCustomizing((prev) => !prev)}
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              {customizing ? 'Done Customizing' : 'Customize Widgets'}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/portfolio/new">
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Project
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/blog/new">
                <PlusCircle className="h-4 w-4 mr-2" />
                New Post
              </Link>
            </Button>
          </>
        }
      />

      {errors.length > 0 && (
        <AdminErrorBanner
          title="Some dashboard metrics failed to load"
          message={errors.join(' • ')}
        />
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
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          <div className="lg:col-span-7 adm-surface adm-card-pad space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-adm-accent" />
                <h2 className="text-sm font-semibold text-adm-text">
                  30-Day Conversion Funnel
                </h2>
              </div>
              <Link
                href="/admin/lead-tracker"
                className="text-xs font-medium text-adm-accent hover:underline"
              >
                Open CRM →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-adm-muted">
                  <Mic className="w-3.5 h-3.5 text-adm-accent" />
                  <span>Voice Demos</span>
                </div>
                <p className="text-2xl font-bold text-adm-text mt-1 tabular-nums">
                  {analytics.voiceCalls30d}
                </p>
              </div>
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-3">
                <p className="text-[11px] font-medium text-adm-muted">ROI / Estimator</p>
                <p className="text-2xl font-bold text-adm-text mt-1 tabular-nums">
                  {analytics.estimatorAndRoi30d}
                </p>
              </div>
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-3">
                <p className="text-[11px] font-medium text-adm-muted">Leads (30d)</p>
                <p className="text-2xl font-bold text-adm-accent mt-1 tabular-nums">
                  {analytics.leads30d}
                </p>
              </div>
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-3">
                <p className="text-[11px] font-medium text-adm-muted">Closed / Won</p>
                <p className="text-2xl font-bold text-adm-success-text mt-1 tabular-nums">
                  {analytics.closed30d}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 adm-surface adm-card-pad flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-adm-text">14-Day Lead Velocity</h2>
              <Link
                href="/admin/webhooks"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-adm-muted hover:text-adm-text"
              >
                <Webhook className="w-3.5 h-3.5 text-adm-accent" />
                {analytics.webhookSuccessRate !== null
                  ? `Webhooks ${analytics.webhookSuccessRate}% OK`
                  : 'Webhooks'}
              </Link>
            </div>

            {(() => {
              const maxCount = Math.max(
                1,
                ...analytics.dailyLeadTrend.map((d) => d.count)
              )
              return (
                <div
                  className="flex items-end gap-1.5 h-16 pt-2"
                  aria-label="Daily leads over the last 14 days"
                >
                  {analytics.dailyLeadTrend.map((bucket) => {
                    const pct = bucket.count === 0 ? 8 : Math.max(18, Math.round((bucket.count / maxCount) * 100))
                    return (
                      <div
                        key={bucket.date}
                        title={`${bucket.date}: ${bucket.count} lead${bucket.count === 1 ? '' : 's'}`}
                        className="flex-1 flex flex-col items-center justify-end h-full"
                      >
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full rounded-t-sm transition-all ${
                            bucket.count > 0 ? 'bg-adm-accent' : 'bg-adm-border/60'
                          }`}
                        />
                      </div>
                    )
                  })}
                </div>
              )
            })()}

            <div className="flex items-center justify-between text-[11px] text-adm-subtle">
              <span>{analytics.dailyLeadTrend[0]?.date.slice(5)}</span>
              <span>
                {analytics.caseStudyViews30d > 0
                  ? `${analytics.caseStudyViews30d} case study views (30d)`
                  : 'Today'}
              </span>
            </div>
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
