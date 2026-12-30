'use client'

import { useCallback, useMemo, useState, useTransition } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  Calculator,
  Calendar,
  DollarSign,
  ExternalLink,
  FileText,
  Heading,
  HelpCircle,
  LayoutTemplate,
  Plus,
  RotateCcw,
  SaveAll,
  Shield,
  Trash2,
  Type,
  User,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { AdminConfirmDialog } from '@/components/admin/AdminStates'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { CURATED_ICON_CHOICES } from '@/lib/icons'
import {
  defaultAboutContent,
  defaultChromeContent,
  defaultConsultationContent,
  defaultEstimatorContent,
  defaultFaqContent,
  defaultHeroContent,
  defaultLegalContent,
  defaultProblemContent,
  defaultRoiContent,
  defaultSectionsContent,
  defaultSubPagesContent,
  type SiteContentBundle,
} from '@/lib/content/defaults'
import {
  updateAboutContent,
  updateChromeContent,
  updateConsultationContent,
  updateEstimatorContent,
  updateFaqContent,
  updateHeroContent,
  updateLegalContent,
  updateProblemContent,
  updateRoiContent,
  updateSectionsContent,
  updateSubPagesContent,
} from './actions'
function TabLoadingSkeleton() {
  return (
    <div className="adm-surface adm-card-pad space-y-4 animate-pulse" aria-busy="true">
      <div className="h-5 w-48 rounded bg-adm-surface-2" />
      <div className="h-4 w-72 max-w-full rounded bg-adm-surface-2/70" />
      <div className="space-y-3 pt-2">
        <div className="h-11 rounded-lg bg-adm-surface-2/60" />
        <div className="h-24 rounded-lg bg-adm-surface-2/60" />
        <div className="h-11 rounded-lg bg-adm-surface-2/60" />
      </div>
    </div>
  )
}

const SectionsTab = dynamic(
  () => import('./tabs/SectionsTab').then((m) => m.SectionsTab),
  { loading: TabLoadingSkeleton }
)
const EstimatorTab = dynamic(
  () => import('./tabs/EstimatorTab').then((m) => m.EstimatorTab),
  { loading: TabLoadingSkeleton }
)
const RoiTab = dynamic(
  () => import('./tabs/RoiTab').then((m) => m.RoiTab),
  { loading: TabLoadingSkeleton }
)
const FaqTab = dynamic(
  () => import('./tabs/FaqTab').then((m) => m.FaqTab),
  { loading: TabLoadingSkeleton }
)
const ConsultationTab = dynamic(
  () => import('./tabs/ConsultationTab').then((m) => m.ConsultationTab),
  { loading: TabLoadingSkeleton }
)
const ChromeTab = dynamic(
  () => import('./tabs/ChromeTab').then((m) => m.ChromeTab),
  { loading: TabLoadingSkeleton }
)
const PagesTab = dynamic(
  () => import('./tabs/PagesTab').then((m) => m.PagesTab),
  { loading: TabLoadingSkeleton }
)
const LegalTab = dynamic(
  () => import('./tabs/LegalTab').then((m) => m.LegalTab),
  { loading: TabLoadingSkeleton }
)

const tabs = [
  { id: 'hero', label: 'Hero & Metrics', hint: 'Headline, CTAs & proof bar', liveHref: '/', icon: Type },
  { id: 'problem', label: 'Problem', hint: 'Pain point & value prop', liveHref: '/', icon: AlertTriangle },
  { id: 'sections', label: 'Section Headings', hint: '7 list section headers', liveHref: '/solutions', icon: Heading },
  { id: 'estimator', label: 'Estimator', hint: 'Quote steps & prices', liveHref: '/#estimator', icon: DollarSign },
  { id: 'roi', label: 'ROI Calculator', hint: 'Sliders & cost model', liveHref: '/#roi-calculator', icon: Calculator },
  { id: 'about', label: 'About', hint: 'Profile, bio & skills', liveHref: '/about', icon: User },
  { id: 'faq', label: 'FAQ', hint: 'Q&A + Google schema', liveHref: '/#faq', icon: HelpCircle },
  { id: 'consultation', label: 'Consultation', hint: 'Bottom form & CTA copy', liveHref: '/#consultation', icon: Calendar },
  { id: 'chrome', label: 'Nav, Footer & Chat', hint: 'Global site chrome', liveHref: '/', icon: LayoutTemplate },
  { id: 'pages', label: 'Sub-Pages', hint: 'Blog, Portfolio & Playground', liveHref: '/blog', icon: FileText },
  { id: 'legal', label: 'Privacy & Terms', hint: 'Legal & policy pages', liveHref: '/privacy', icon: Shield },
] as const

type TabId = (typeof tabs)[number]['id']

interface ContentFormProps {
  initialContent: SiteContentBundle
}

export default function ContentForm({ initialContent }: ContentFormProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabId>('hero')
  const [resetConfirmTab, setResetConfirmTab] = useState<TabId | null>(null)
  const [isPending, startTransition] = useTransition()
  const toast = useAdminToast()

  const [draft, setDraft] = useState<SiteContentBundle>(initialContent)
  const [saved, setSaved] = useState<SiteContentBundle>(initialContent)
  const [newSkill, setNewSkill] = useState('')

  // Memoize per-section dirty state independently with referential short-circuiting so
  // typing in one tab never re-serializes unrelated tabs (such as 100KB legal docs).
  const isHeroDirty = useMemo(
    () => draft.hero !== saved.hero && JSON.stringify(draft.hero) !== JSON.stringify(saved.hero),
    [draft.hero, saved.hero]
  )
  const isProblemDirty = useMemo(
    () =>
      draft.problem !== saved.problem &&
      JSON.stringify(draft.problem) !== JSON.stringify(saved.problem),
    [draft.problem, saved.problem]
  )
  const isSectionsDirty = useMemo(
    () =>
      draft.sections !== saved.sections &&
      JSON.stringify(draft.sections) !== JSON.stringify(saved.sections),
    [draft.sections, saved.sections]
  )
  const isEstimatorDirty = useMemo(
    () =>
      draft.estimator !== saved.estimator &&
      JSON.stringify(draft.estimator) !== JSON.stringify(saved.estimator),
    [draft.estimator, saved.estimator]
  )
  const isRoiDirty = useMemo(
    () => draft.roi !== saved.roi && JSON.stringify(draft.roi) !== JSON.stringify(saved.roi),
    [draft.roi, saved.roi]
  )
  const isAboutDirty = useMemo(
    () =>
      draft.about !== saved.about && JSON.stringify(draft.about) !== JSON.stringify(saved.about),
    [draft.about, saved.about]
  )
  const isFaqDirty = useMemo(
    () => draft.faq !== saved.faq && JSON.stringify(draft.faq) !== JSON.stringify(saved.faq),
    [draft.faq, saved.faq]
  )
  const isConsultationDirty = useMemo(
    () =>
      draft.consultation !== saved.consultation &&
      JSON.stringify(draft.consultation) !== JSON.stringify(saved.consultation),
    [draft.consultation, saved.consultation]
  )
  const isChromeDirty = useMemo(
    () =>
      draft.chrome !== saved.chrome &&
      JSON.stringify(draft.chrome) !== JSON.stringify(saved.chrome),
    [draft.chrome, saved.chrome]
  )
  const isPagesDirty = useMemo(
    () =>
      draft.pages !== saved.pages && JSON.stringify(draft.pages) !== JSON.stringify(saved.pages),
    [draft.pages, saved.pages]
  )
  const isLegalDirty = useMemo(
    () =>
      draft.legal !== saved.legal && JSON.stringify(draft.legal) !== JSON.stringify(saved.legal),
    [draft.legal, saved.legal]
  )

  const dirtyMap: Record<TabId, boolean> = useMemo(
    () => ({
      hero: isHeroDirty,
      problem: isProblemDirty,
      sections: isSectionsDirty,
      estimator: isEstimatorDirty,
      roi: isRoiDirty,
      about: isAboutDirty,
      faq: isFaqDirty,
      consultation: isConsultationDirty,
      chrome: isChromeDirty,
      pages: isPagesDirty,
      legal: isLegalDirty,
    }),
    [
      isHeroDirty,
      isProblemDirty,
      isSectionsDirty,
      isEstimatorDirty,
      isRoiDirty,
      isAboutDirty,
      isFaqDirty,
      isConsultationDirty,
      isChromeDirty,
      isPagesDirty,
      isLegalDirty,
    ]
  )

  const saveSingleSection = useCallback(
    async (section: TabId): Promise<{ error?: string; success?: boolean } | undefined> => {
      switch (section) {
        case 'hero':
          return updateHeroContent(draft.hero)
        case 'problem':
          return updateProblemContent(draft.problem)
        case 'sections':
          return updateSectionsContent(draft.sections)
        case 'estimator':
          return updateEstimatorContent(draft.estimator)
        case 'roi':
          return updateRoiContent(draft.roi)
        case 'about':
          return updateAboutContent(draft.about)
        case 'faq':
          return updateFaqContent(draft.faq)
        case 'consultation':
          return updateConsultationContent(draft.consultation)
        case 'chrome':
          return updateChromeContent(draft.chrome)
        case 'pages':
          return updateSubPagesContent(draft.pages)
        case 'legal':
          return updateLegalContent(draft.legal)
      }
    },
    [draft]
  )

  const handleSave = useCallback(
    (section: TabId) => {
      startTransition(async () => {
        const result = await saveSingleSection(section)
        if (result?.error) {
          toast.error(result.error)
        } else {
          setSaved((prev) => ({ ...prev, [section]: draft[section] }))
          const label = tabs.find((t) => t.id === section)?.label || 'Content'
          toast.success(`${label} saved and published`)
          router.refresh()
        }
      })
    },
    [draft, router, saveSingleSection, toast]
  )

  const dirtyTabs = tabs.filter((t) => dirtyMap[t.id]).map((t) => t.id)

  const handleSaveAll = useCallback(() => {
    const targets = tabs.filter((t) => dirtyMap[t.id]).map((t) => t.id)
    if (targets.length === 0) return
    startTransition(async () => {
      const failed: string[] = []
      const succeeded: TabId[] = []
      for (const sec of targets) {
        const res = await saveSingleSection(sec)
        if (res?.error) {
          const lbl = tabs.find((t) => t.id === sec)?.label || sec
          failed.push(`${lbl}: ${res.error}`)
        } else {
          succeeded.push(sec)
        }
      }
      if (succeeded.length > 0) {
        setSaved((prev) => {
          const next = { ...prev }
          for (const sec of succeeded) {
            next[sec] = draft[sec] as never
          }
          return next
        })
        router.refresh()
      }
      if (failed.length > 0) {
        toast.error(failed[0])
      } else if (succeeded.length === 1) {
        const lbl = tabs.find((t) => t.id === succeeded[0])?.label || 'Content'
        toast.success(`${lbl} saved and published`)
      } else {
        toast.success(`Saved all ${succeeded.length} modified sections`)
      }
    })
  }, [dirtyMap, draft, router, saveSingleSection, toast])

  const anyDirty = dirtyTabs.length > 0
  const activeTabMeta = tabs.find((t) => t.id === activeTab) || tabs[0]
  const activeTabLabel = activeTabMeta.label

  const handlePrimarySave = useCallback(() => {
    if (dirtyTabs.length > 1) {
      handleSaveAll()
      return
    }
    if (dirtyTabs.length === 1) {
      handleSave(dirtyTabs[0])
      return
    }
    handleSave(activeTab)
  }, [activeTab, dirtyTabs, handleSave, handleSaveAll])

  const primarySubmitLabel =
    dirtyTabs.length > 1
      ? `Save All (${dirtyTabs.length} tabs)`
      : dirtyTabs.length === 1 && dirtyTabs[0] !== activeTab
      ? `Save ${tabs.find((t) => t.id === dirtyTabs[0])?.label || 'Changes'}`
      : `Save ${activeTabLabel}`

  const primarySubmittingLabel =
    dirtyTabs.length > 1 ? 'Saving all changes...' : `Saving ${activeTabLabel}...`

  const handleConfirmReset = () => {
    if (!resetConfirmTab) return
    const defaultsByTab: SiteContentBundle = {
      hero: defaultHeroContent,
      problem: defaultProblemContent,
      sections: defaultSectionsContent,
      estimator: defaultEstimatorContent,
      roi: defaultRoiContent,
      about: defaultAboutContent,
      faq: defaultFaqContent,
      consultation: defaultConsultationContent,
      chrome: defaultChromeContent,
      pages: defaultSubPagesContent,
      legal: defaultLegalContent,
    }
    setDraft((prev) => ({ ...prev, [resetConfirmTab]: defaultsByTab[resetConfirmTab] }))
    setResetConfirmTab(null)
    toast.info('Section reset to defaults — click Save to apply.')
  }

  const { hero, about, problem } = draft

  return (
    <div className="space-y-6 pb-8">
      {/* Mobile / Tablet Horizontal Scrollable Tabs (< lg) */}
      <div
        role="tablist"
        aria-label="Homepage and site sections"
        className="lg:hidden adm-surface p-1.5 flex items-center gap-1.5 overflow-x-auto custom-scrollbar"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          const tabDirty = dirtyMap[tab.id]
          return (
            <button
              key={tab.id}
              id={`content-tab-mobile-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`content-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-adm-accent text-adm-accent-fg shadow-xs'
                  : 'text-adm-muted hover:text-adm-text hover:bg-adm-surface-2'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tabDirty && (
                <span
                  aria-label="Unsaved changes"
                  className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-amber-200' : 'bg-amber-500'}`}
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Desktop 2-Column CMS Studio Layout */}
      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-6 items-start">
        {/* Sticky Left Section Navigation Rail (Desktop >= lg) */}
        <aside className="hidden lg:block sticky top-4 space-y-3">
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="Homepage and site sections"
            className="adm-surface p-2 space-y-0.5"
          >
            <div className="px-2.5 pt-1 pb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-adm-subtle">
                Page Sections
              </span>
              {dirtyTabs.length > 0 && (
                <span className="rounded-full bg-adm-warn-bg border border-adm-warn-border px-1.5 py-0.5 text-[10px] font-semibold text-adm-warn-text adm-num">
                  {dirtyTabs.length} unsaved
                </span>
              )}
            </div>
            {tabs.map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              const tabDirty = dirtyMap[tab.id]
              return (
                <button
                  key={tab.id}
                  id={`content-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`content-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all ${
                    active
                      ? 'bg-adm-accent-soft text-adm-accent'
                      : 'text-adm-muted hover:text-adm-text hover:bg-adm-surface-2/80'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-adm-accent"
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                      {tab.label}
                    </div>
                    <div className="text-[10px] text-adm-subtle truncate">{tab.hint}</div>
                  </div>
                  {tabDirty && (
                    <span
                      aria-label="Unsaved changes"
                      title="Unsaved changes"
                      className="h-2 w-2 rounded-full bg-amber-500 shrink-0"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <Link
            href={activeTabMeta.liveHref}
            target="_blank"
            rel="noopener noreferrer"
            className="adm-surface px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-medium text-adm-muted hover:text-adm-text hover:border-adm-accent/40 transition-colors"
          >
            <span className="truncate">View live {activeTabLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-adm-accent" />
          </Link>
        </aside>

        {/* Active Section Editor Panel */}
        <div
          key={activeTab}
          id={`content-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`content-tab-${activeTab}`}
          className="min-w-0 transition-opacity duration-150 space-y-5"
        >
        {activeTab === 'hero' && (
          <div className="adm-surface adm-card-pad space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-adm-border pb-3">
              <h2 className="text-base font-semibold text-adm-text">Hero Section &amp; Proof Metrics</h2>
              <span className="adm-hint">Above-the-fold headline, CTAs &amp; proof bar</span>
            </div>

            <div className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <label htmlFor="hero-show-badge" className="text-sm font-semibold text-adm-text cursor-pointer">
                      Hero Badge Pill
                    </label>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        hero.show_badge
                          ? 'bg-adm-success-bg border-adm-success-border text-adm-success-text'
                          : 'bg-adm-surface border-adm-border text-adm-muted'
                      }`}
                    >
                      {hero.show_badge ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <p className="adm-hint">
                    Show or hide the status pill above the main hero headline.
                  </p>
                </div>
                <button
                  id="hero-show-badge"
                  type="button"
                  role="switch"
                  aria-checked={Boolean(hero.show_badge)}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      hero: { ...hero, show_badge: !hero.show_badge },
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    hero.show_badge
                      ? 'bg-adm-accent border-adm-accent'
                      : 'bg-adm-surface border-adm-border'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                      hero.show_badge ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="hero-badge" className="adm-label">
                  Badge Text
                </label>
                <input
                  id="hero-badge"
                  value={hero.badge}
                  onChange={(e) => setDraft({ ...draft, hero: { ...hero, badge: e.target.value } })}
                  className="adm-input"
                  placeholder={defaultHeroContent.badge}
                />
                {!hero.show_badge && (
                  <p className="adm-hint">
                    Currently hidden on the homepage. Your text stays saved here—flip the switch above anytime to show it again.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="hero-headline" className="adm-label">
                Headline
              </label>
              <textarea
                id="hero-headline"
                value={hero.headline}
                onChange={(e) => setDraft({ ...draft, hero: { ...hero, headline: e.target.value } })}
                className="adm-input"
                rows={3}
                placeholder={defaultHeroContent.headline}
              />
              <p className="adm-hint">Main H1 headline displayed on the landing page.</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="hero-subtext" className="adm-label">
                Subtext
              </label>
              <textarea
                id="hero-subtext"
                value={hero.subtext}
                onChange={(e) => setDraft({ ...draft, hero: { ...hero, subtext: e.target.value } })}
                className="adm-input"
                rows={3}
                placeholder={defaultHeroContent.subtext}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="hero-cta-primary" className="adm-label">
                  Primary CTA Label
                </label>
                <input
                  id="hero-cta-primary"
                  value={hero.cta_primary}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...hero, cta_primary: e.target.value } })
                  }
                  className="adm-input"
                  placeholder={defaultHeroContent.cta_primary}
                />
                <p className="adm-hint">
                  Routes to your active booking link when the label mentions book/audit/call, otherwise /playground.
                </p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="hero-cta-secondary" className="adm-label">
                  Secondary CTA Label
                </label>
                <input
                  id="hero-cta-secondary"
                  value={hero.cta_secondary}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...hero, cta_secondary: e.target.value } })
                  }
                  className="adm-input"
                  placeholder={defaultHeroContent.cta_secondary}
                />
                <p className="adm-hint">
                  Routes to /playground when primary CTA is booking, otherwise your consultation link.
                </p>
              </div>
            </div>

            {/* Proof Metrics Strip */}
            <div className="space-y-3 pt-4 border-t border-adm-border">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-adm-text">
                    Above-the-Fold Proof Metrics ({hero.proof_metrics.length})
                  </h3>
                  <p className="adm-hint">
                    The 4 stat badges shown directly underneath the hero CTA buttons.
                  </p>
                </div>
                {hero.proof_metrics.length < 6 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        hero: {
                          ...hero,
                          proof_metrics: [
                            ...hero.proof_metrics,
                            { icon: 'Sparkles', value: '99.9%', label: 'Uptime SLA' },
                          ],
                        },
                      })
                    }
                  >
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    Add Metric
                  </Button>
                )}
              </div>

              <div className="space-y-2.5">
                {hero.proof_metrics.map((metric, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                  >
                    <div className="sm:col-span-3 space-y-1">
                      <label className="adm-label">Icon</label>
                      <select
                        value={metric.icon}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            hero: {
                              ...hero,
                              proof_metrics: hero.proof_metrics.map((m, i) =>
                                i === idx ? { ...m, icon: e.target.value } : m
                              ),
                            },
                          })
                        }
                        className="adm-input"
                      >
                        {CURATED_ICON_CHOICES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.label} ({c.name})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <label className="adm-label">Metric Value</label>
                      <input
                        value={metric.value}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            hero: {
                              ...hero,
                              proof_metrics: hero.proof_metrics.map((m, i) =>
                                i === idx ? { ...m, value: e.target.value } : m
                              ),
                            },
                          })
                        }
                        className="adm-input"
                        placeholder="< 500ms"
                      />
                    </div>
                    <div className="sm:col-span-5 space-y-1">
                      <label className="adm-label">Caption Label</label>
                      <input
                        value={metric.label}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            hero: {
                              ...hero,
                              proof_metrics: hero.proof_metrics.map((m, i) =>
                                i === idx ? { ...m, label: e.target.value } : m
                              ),
                            },
                          })
                        }
                        className="adm-input"
                        placeholder="Turn Latency"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Remove metric ${metric.label || idx + 1}`}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            hero: {
                              ...hero,
                              proof_metrics: hero.proof_metrics.filter((_, i) => i !== idx),
                            },
                          })
                        }
                        className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Hero Proof Metrics Preview */}
            {hero.proof_metrics.length > 0 && (
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-adm-subtle">
                    Live Proof Bar Preview
                  </span>
                  <span className="text-[10px] text-adm-subtle">Updates as you type</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {hero.proof_metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col items-center text-center rounded-lg border border-adm-border/60 bg-adm-surface p-2.5"
                    >
                      <div className="inline-flex items-center gap-1.5 text-sm font-bold text-adm-text">
                        <DynamicLucideIcon
                          name={m.icon}
                          fallback="Sparkles"
                          className="w-3.5 h-3.5 text-adm-accent shrink-0"
                        />
                        <span className="truncate">{m.value || '—'}</span>
                      </div>
                      <span className="text-[11px] text-adm-muted mt-0.5 truncate max-w-full">
                        {m.label || 'Caption'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setResetConfirmTab('hero')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Hero to defaults
            </button>
          </div>
        )}

        {activeTab === 'problem' && (
          <div className="adm-surface adm-card-pad space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-adm-border pb-3">
              <h2 className="text-base font-semibold text-adm-text">Problem Section Content</h2>
              <span className="adm-hint">Value proposition &amp; pain points</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="problem-headline" className="adm-label">
                Headline
              </label>
              <textarea
                id="problem-headline"
                value={problem.headline}
                onChange={(e) =>
                  setDraft({ ...draft, problem: { ...problem, headline: e.target.value } })
                }
                className="adm-input"
                rows={2}
                placeholder={defaultProblemContent.headline}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="problem-desc" className="adm-label">
                Description
              </label>
              <textarea
                id="problem-desc"
                value={problem.description}
                onChange={(e) =>
                  setDraft({ ...draft, problem: { ...problem, description: e.target.value } })
                }
                className="adm-input"
                rows={3}
                placeholder={defaultProblemContent.description}
              />
              <p className="adm-hint">Supports basic &lt;strong&gt; emphasis tags.</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="problem-solution-title" className="adm-label">
                Solution Title
              </label>
              <input
                id="problem-solution-title"
                value={problem.solution_title}
                onChange={(e) =>
                  setDraft({ ...draft, problem: { ...problem, solution_title: e.target.value } })
                }
                className="adm-input"
                placeholder={defaultProblemContent.solution_title}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="problem-solution-text" className="adm-label">
                Solution Description
              </label>
              <textarea
                id="problem-solution-text"
                value={problem.solution_text}
                onChange={(e) =>
                  setDraft({ ...draft, problem: { ...problem, solution_text: e.target.value } })
                }
                className="adm-input"
                rows={3}
                placeholder={defaultProblemContent.solution_text}
              />
            </div>

            <button
              type="button"
              onClick={() => setResetConfirmTab('problem')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Problem section to defaults
            </button>
          </div>
        )}

        {activeTab === 'sections' && (
          <SectionsTab
            value={draft.sections}
            onChange={(sections) => setDraft({ ...draft, sections })}
            onRequestReset={() => setResetConfirmTab('sections')}
          />
        )}

        {activeTab === 'estimator' && (
          <EstimatorTab
            value={draft.estimator}
            onChange={(estimator) => setDraft({ ...draft, estimator })}
            onRequestReset={() => setResetConfirmTab('estimator')}
          />
        )}

        {activeTab === 'roi' && (
          <RoiTab
            value={draft.roi}
            onChange={(roi) => setDraft({ ...draft, roi })}
            onRequestReset={() => setResetConfirmTab('roi')}
          />
        )}

        {activeTab === 'about' && (
          <div className="adm-surface adm-card-pad space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-adm-border pb-3">
              <h2 className="text-base font-semibold text-adm-text">About Section Content</h2>
              <span className="adm-hint">Personal profile &amp; capabilities</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="about-name" className="adm-label">
                  Full Name
                </label>
                <input
                  id="about-name"
                  value={about.name}
                  onChange={(e) =>
                    setDraft({ ...draft, about: { ...about, name: e.target.value } })
                  }
                  className="adm-input"
                  placeholder={defaultAboutContent.name}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="about-title" className="adm-label">
                  Professional Title
                </label>
                <input
                  id="about-title"
                  value={about.title}
                  onChange={(e) =>
                    setDraft({ ...draft, about: { ...about, title: e.target.value } })
                  }
                  className="adm-input"
                  placeholder={defaultAboutContent.title}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="adm-label">Bio Paragraphs</span>
              <div className="space-y-3">
                {about.bio.map((para, i) => (
                  <div key={i} className="flex gap-2">
                    <textarea
                      value={para}
                      onChange={(e) => {
                        const updated = [...about.bio]
                        updated[i] = e.target.value
                        setDraft({ ...draft, about: { ...about, bio: updated } })
                      }}
                      className="adm-input flex-1"
                      rows={3}
                      placeholder={`Paragraph ${i + 1}`}
                    />
                    {about.bio.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Remove paragraph ${i + 1}`}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            about: {
                              ...about,
                              bio: about.bio.filter((_, idx) => idx !== i),
                            },
                          })
                        }
                        className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setDraft({ ...draft, about: { ...about, bio: [...about.bio, ''] } })
                  }
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Add paragraph
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="adm-label">Skills &amp; Expertise</span>
              <div className="flex flex-wrap gap-2">
                {about.skills.map((skill, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 bg-adm-surface-2 border border-adm-border text-adm-text px-3 py-1 rounded-lg text-sm"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${skill}`}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          about: {
                            ...about,
                            skills: about.skills.filter((_, idx) => idx !== i),
                          },
                        })
                      }
                      className="text-adm-muted hover:text-adm-danger-text transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newSkill.trim()) {
                      e.preventDefault()
                      setDraft({
                        ...draft,
                        about: { ...about, skills: [...about.skills, newSkill.trim()] },
                      })
                      setNewSkill('')
                    }
                  }}
                  className="adm-input flex-1"
                  placeholder="Type a skill and press Enter..."
                />
                <Button
                  type="button"
                  onClick={() => {
                    if (newSkill.trim()) {
                      setDraft({
                        ...draft,
                        about: { ...about, skills: [...about.skills, newSkill.trim()] },
                      })
                      setNewSkill('')
                    }
                  }}
                  className="shrink-0"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="about-cta" className="adm-label">
                  CTA Button Text
                </label>
                <input
                  id="about-cta"
                  value={about.cta_text}
                  onChange={(e) =>
                    setDraft({ ...draft, about: { ...about, cta_text: e.target.value } })
                  }
                  className="adm-input"
                  placeholder={defaultAboutContent.cta_text}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="about-linkedin" className="adm-label">
                  LinkedIn Button Text
                </label>
                <input
                  id="about-linkedin"
                  value={about.linkedin_text}
                  onChange={(e) =>
                    setDraft({ ...draft, about: { ...about, linkedin_text: e.target.value } })
                  }
                  className="adm-input"
                  placeholder={defaultAboutContent.linkedin_text}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setResetConfirmTab('about')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset About to defaults
            </button>
          </div>
        )}

        {activeTab === 'faq' && (
          <FaqTab
            value={draft.faq}
            onChange={(faq) => setDraft({ ...draft, faq })}
            onRequestReset={() => setResetConfirmTab('faq')}
          />
        )}

        {activeTab === 'consultation' && (
          <ConsultationTab
            value={draft.consultation}
            onChange={(consultation) => setDraft({ ...draft, consultation })}
            onRequestReset={() => setResetConfirmTab('consultation')}
          />
        )}

        {activeTab === 'chrome' && (
          <ChromeTab
            value={draft.chrome}
            onChange={(chrome) => setDraft({ ...draft, chrome })}
            onRequestReset={() => setResetConfirmTab('chrome')}
          />
        )}

        {activeTab === 'pages' && (
          <PagesTab
            value={draft.pages}
            onChange={(pages) => setDraft({ ...draft, pages })}
            onRequestReset={() => setResetConfirmTab('pages')}
          />
        )}

        {activeTab === 'legal' && (
          <LegalTab
            value={draft.legal}
            onChange={(legal) => setDraft({ ...draft, legal })}
            onRequestReset={() => setResetConfirmTab('legal')}
          />
        )}
        </div>
      </div>

      {/* Shared Sticky Save Bar with Cmd/Ctrl+S, Multi-Tab Save All & Unsaved Guard */}
      <AdminStickyFormBar
        isSubmitting={isPending}
        isDirty={anyDirty}
        submitLabel={primarySubmitLabel}
        submittingLabel={primarySubmittingLabel}
        onSubmitClick={handlePrimarySave}
        onSaveShortcut={handlePrimarySave}
        leftSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            {dirtyTabs.length > 0 ? (
              <>
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                <span className="font-medium text-adm-text">
                  {dirtyTabs.length === 1
                    ? `Unsaved edits in ${tabs.find((t) => t.id === dirtyTabs[0])?.label || activeTabLabel}`
                    : `Unsaved edits across ${dirtyTabs.length} tabs`}
                </span>
                <span className="hidden sm:inline text-adm-subtle">• ⌘S / Ctrl+S to save all</span>
              </>
            ) : (
              <span className="text-adm-muted">
                Editing <strong className="text-adm-text">{activeTabLabel}</strong> • ⌘S to save
              </span>
            )}
            {dirtyTabs.length > 1 && dirtyMap[activeTab] && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleSave(activeTab)}
                className="h-7 px-2.5 text-xs"
              >
                <SaveAll className="w-3.5 h-3.5 mr-1.5" />
                Save only {activeTabLabel}
              </Button>
            )}
          </div>
        }
      />

      <AdminConfirmDialog
        open={Boolean(resetConfirmTab)}
        title={`Reset ${tabs.find((t) => t.id === resetConfirmTab)?.label || 'section'} to defaults?`}
        description="This replaces your current fields in this tab with the default starter copy. You can still review before clicking Save."
        confirmLabel="Reset Fields"
        destructive
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmTab(null)}
      />
    </div>
  )
}
