'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {
  AlertTriangle,
  Briefcase,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileEdit,
  FileText,
  FolderOpen,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  PanelLeft,
  PlayCircle,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react'
import type { AdminBranding } from '@/lib/types'
import { AdminPreferencesProvider, useAdminPreferences } from '@/components/admin/AdminPreferencesContext'
import { AdminToastProvider } from '@/components/admin/AdminToast'
import { Dialog, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from '@/components/ui/dialog'
import { AdminSidebar } from './AdminSidebar'
import { logout } from '../login/actions'

const AdminAppearanceDrawer = dynamic(
  () =>
    import('@/components/admin/AdminAppearanceDrawer').then((m) => m.AdminAppearanceDrawer),
  { ssr: false }
)

const AdminCommandPalette = dynamic(
  () => import('@/components/admin/AdminCommandPalette').then((m) => m.AdminCommandPalette),
  { ssr: false }
)

interface AdminShellProps {
  userEmail: string
  branding: AdminBranding
  newLeadsCount?: number
  missingJwtAdminRole?: boolean
  hasServiceRole?: boolean
  children: React.ReactNode
}

interface RouteMeta {
  prefix: string
  title: string
  liveHref: string
  liveLabel: string
  newLabel?: string
  editLabel?: string
}

const ROUTE_META: RouteMeta[] = [
  { prefix: '/admin/dashboard', title: 'Dashboard', liveHref: '/', liveLabel: 'View Site' },
  { prefix: '/admin/content', title: 'Content Editor', liveHref: '/', liveLabel: 'View Homepage' },
  {
    prefix: '/admin/portfolio',
    title: 'Portfolio',
    liveHref: '/portfolio',
    liveLabel: 'View Portfolio',
    newLabel: 'New Project',
    editLabel: 'Edit Project',
  },
  {
    prefix: '/admin/services',
    title: 'Services',
    liveHref: '/#solutions',
    liveLabel: 'View Services',
    newLabel: 'New Service',
    editLabel: 'Edit Service',
  },
  {
    prefix: '/admin/use-cases',
    title: 'Use Cases',
    liveHref: '/use-cases',
    liveLabel: 'View Use Cases',
    newLabel: 'New Use Case',
    editLabel: 'Edit Use Case',
  },
  {
    prefix: '/admin/testimonials',
    title: 'Testimonials',
    liveHref: '/#testimonials',
    liveLabel: 'View Reviews',
    newLabel: 'New Review',
    editLabel: 'Edit Review',
  },
  {
    prefix: '/admin/tech-stack',
    title: 'Tech Stack',
    liveHref: '/#tech-stack',
    liveLabel: 'View Stack',
    newLabel: 'New Tool',
    editLabel: 'Edit Tool',
  },
  {
    prefix: '/admin/process-steps',
    title: 'Process Steps',
    liveHref: '/#how-it-works',
    liveLabel: 'View Process',
    newLabel: 'New Step',
    editLabel: 'Edit Step',
  },
  {
    prefix: '/admin/playground',
    title: 'Playground',
    liveHref: '/playground',
    liveLabel: 'View Playground',
    newLabel: 'New Agent',
    editLabel: 'Edit Agent',
  },
  {
    prefix: '/admin/blog',
    title: 'Blog & Insights',
    liveHref: '/blog',
    liveLabel: 'View Blog',
    newLabel: 'New Post',
    editLabel: 'Edit Post',
  },
  { prefix: '/admin/media', title: 'Media Library', liveHref: '/portfolio', liveLabel: 'View Portfolio' },
  { prefix: '/admin/lead-tracker', title: 'Lead Tracker', liveHref: '/#consultation', liveLabel: 'View Form' },
  { prefix: '/admin/webhooks', title: 'Webhooks', liveHref: '/', liveLabel: 'View Site' },
  {
    prefix: '/admin/seo',
    title: 'SEO & Meta',
    liveHref: '/',
    liveLabel: 'View Site',
    newLabel: 'New Rule',
    editLabel: 'Edit Rule',
  },
  { prefix: '/admin/settings', title: 'Settings', liveHref: '/', liveLabel: 'View Site' },
]

function getRouteContext(pathname: string): {
  meta: RouteMeta
  subLabel: string | null
} {
  const meta =
    ROUTE_META.find(
      (entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`)
    ) || {
      prefix: '/admin/dashboard',
      title: 'Admin Workspace',
      liveHref: '/',
      liveLabel: 'View Site',
    }

  if (pathname === meta.prefix) {
    return { meta, subLabel: null }
  }

  const remainder = pathname.slice(meta.prefix.length + 1)
  if (remainder === 'new') {
    return { meta, subLabel: meta.newLabel || 'New' }
  }
  return { meta, subLabel: meta.editLabel || 'Edit' }
}

const QUICK_CREATE_ITEMS = [
  { label: 'Portfolio Project', desc: 'Case study & voice demo', href: '/admin/portfolio/new', icon: FolderOpen },
  { label: 'Blog Article', desc: 'Markdown or AI News Studio', href: '/admin/blog/new', icon: FileText },
  { label: 'Playground Agent', desc: 'Vapi, Retell, or ElevenLabs', href: '/admin/playground/new', icon: PlayCircle },
  { label: 'Service Offering', desc: 'Homepage solution card', href: '/admin/services/new', icon: Briefcase },
  { label: 'Use Case Page', desc: 'Industry vertical deployment', href: '/admin/use-cases/new', icon: Layers },
  { label: 'Client Testimonial', desc: 'Review & star rating', href: '/admin/testimonials/new', icon: MessageSquare },
  { label: 'SEO Route Rule', desc: 'Meta title, tags & OG image', href: '/admin/seo/new', icon: Globe },
]

function AdminShellInner({
  userEmail,
  branding,
  newLeadsCount = 0,
  missingJwtAdminRole = false,
  hasServiceRole = false,
  children,
}: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [createMenuOpen, setCreateMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const createMenuRef = useRef<HTMLDivElement>(null)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const [prevPathname, setPrevPathname] = useState(pathname)
  const { preferences, toggleMode, toggleSidebarCollapsed } = useAdminPreferences()

  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    setMobileMenuOpen(false)
    setCreateMenuOpen(false)
    setProfileMenuOpen(false)
  }

  // Close top-bar popovers on outside click or Escape
  useEffect(() => {
    if (!createMenuOpen && !profileMenuOpen) return
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (createMenuOpen && createMenuRef.current && !createMenuRef.current.contains(target)) {
        setCreateMenuOpen(false)
      }
      if (profileMenuOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCreateMenuOpen(false)
        setProfileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [createMenuOpen, profileMenuOpen])

  // Global keyboard shortcuts: Cmd/Ctrl+K opens Command Palette, Cmd/Ctrl+B toggles sidebar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((prev) => !prev)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null
        const isEditable =
          target?.tagName === 'INPUT' ||
          target?.tagName === 'TEXTAREA' ||
          target?.isContentEditable
        if (!isEditable) {
          e.preventDefault()
          toggleSidebarCollapsed()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleSidebarCollapsed])

  const { meta, subLabel } = getRouteContext(pathname)
  const sidebarTooltipLabel = preferences.sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'

  return (
    <div
      className="admin-root flex h-screen bg-adm-bg text-adm-text font-sans overflow-hidden"
      data-mode={preferences.mode}
      data-accent={preferences.accent}
      data-density={preferences.density}
    >
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-adm-accent focus:text-adm-accent-fg focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Persistent Sidebar / Compact Icon Rail on Tablet & Desktop (>= 768px) */}
      <aside className="hidden md:flex shrink-0">
        <AdminSidebar
          branding={branding}
          collapsed={preferences.sidebarCollapsed}
          newLeadsCount={newLeadsCount}
          onOpenCommandPalette={() => setCommandOpen(true)}
        />
      </aside>

      {/* Mobile Slide-Over Drawer (< 768px) */}
      <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogPortal>
          <DialogOverlay className="z-[100] bg-black/65 md:hidden" />
          <DialogPrimitive.Content
            data-mode={preferences.mode}
            data-accent={preferences.accent}
            data-density={preferences.density}
            className="admin-root fixed inset-y-0 left-0 z-[101] h-full md:hidden focus:outline-none"
          >
            <DialogTitle className="sr-only">Admin navigation</DialogTitle>
            <DialogDescription className="sr-only">
              Navigate across admin dashboard sections and settings.
            </DialogDescription>
            <AdminSidebar
              branding={branding}
              collapsed={false}
              newLeadsCount={newLeadsCount}
              onOpenCommandPalette={() => {
                setMobileMenuOpen(false)
                setCommandOpen(true)
              }}
              onNavigate={() => setMobileMenuOpen(false)}
              onClose={() => setMobileMenuOpen(false)}
            />
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 border-b border-adm-border bg-adm-surface/95 backdrop-blur-md flex items-center justify-between px-3 sm:px-5 shrink-0 gap-3 relative z-20">
          <div className="flex items-center gap-2 min-w-0">
            {/* Mobile (< 768px) sidebar button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close sidebar' : 'Open sidebar'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 focus:outline-none focus:ring-2 focus:ring-adm-accent/40 transition-colors"
            >
              <PanelLeft className="h-[18px] w-[18px]" />
            </button>

            {/* Desktop & Tablet (>= 768px) sidebar toggle button with instant pill tooltip */}
            <div className="relative hidden md:inline-flex items-center group">
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label={sidebarTooltipLabel}
                aria-expanded={!preferences.sidebarCollapsed}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 focus:outline-none focus:ring-2 focus:ring-adm-accent/40 transition-colors"
              >
                <PanelLeft className="h-[18px] w-[18px]" />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50 rounded-md bg-adm-text text-adm-bg px-2.5 py-1 text-xs font-medium shadow-lg whitespace-nowrap opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:scale-100 transition-all duration-150"
              >
                {sidebarTooltipLabel}
              </span>
            </div>

            <div className="h-4 w-px bg-adm-border mx-0.5 hidden sm:block" />

            {/* Structured Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="min-w-0 flex items-center gap-1.5 text-sm">
              {meta.prefix !== '/admin/dashboard' && (
                <>
                  <Link
                    href="/admin/dashboard"
                    className="hidden sm:inline text-xs font-medium text-adm-muted hover:text-adm-text transition-colors shrink-0"
                  >
                    Dashboard
                  </Link>
                  <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-adm-subtle shrink-0" />
                </>
              )}

              {subLabel ? (
                <>
                  <Link
                    href={meta.prefix}
                    className="text-sm font-medium text-adm-muted hover:text-adm-text transition-colors truncate"
                  >
                    {meta.title}
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5 text-adm-subtle shrink-0" />
                  <span className="text-sm font-semibold text-adm-text truncate">{subLabel}</span>
                </>
              ) : (
                <>
                  <span className="text-sm font-semibold text-adm-text truncate">{meta.title}</span>
                  {meta.prefix === '/admin/dashboard' && (
                    <>
                      <span className="hidden md:inline text-adm-subtle">/</span>
                      <span className="hidden md:inline text-xs font-medium text-adm-muted truncate">
                        {branding.brandSubtitle}
                      </span>
                    </>
                  )}
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open quick search and actions"
              title="Quick jump & create (Ctrl+K / ⌘K)"
              className="inline-flex items-center gap-2 rounded-lg border border-adm-border bg-adm-surface-2/60 px-2.5 py-1.5 text-xs text-adm-muted transition-colors hover:text-adm-text hover:bg-adm-surface-2"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">Quick jump...</span>
              <kbd className="hidden md:inline-flex items-center rounded border border-adm-border bg-adm-surface px-1 py-0.5 text-[10px] font-medium text-adm-subtle">
                ⌘K
              </kbd>
            </button>

            {/* Quick + New Dropdown */}
            <div ref={createMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setCreateMenuOpen((o) => !o)
                  setProfileMenuOpen(false)
                }}
                aria-expanded={createMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 rounded-lg bg-adm-accent hover:bg-adm-accent-hover text-adm-accent-fg px-2.5 py-1.5 text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">New</span>
                <ChevronDown className="h-3 w-3 opacity-80 hidden sm:inline" />
              </button>

              {createMenuOpen && (
                <div
                  role="menu"
                  aria-label="Quick create"
                  className="adm-popover absolute right-0 mt-2 w-64 p-1.5 z-50"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-adm-subtle">
                    Quick Create
                  </div>
                  {QUICK_CREATE_ITEMS.map((item) => {
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setCreateMenuOpen(false)}
                        className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-adm-surface-2"
                      >
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-adm-accent-soft text-adm-accent">
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-adm-text">{item.label}</div>
                          <div className="text-[11px] text-adm-subtle truncate">{item.desc}</div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Contextual Live Page Link */}
            <Link
              href={meta.liveHref}
              target="_blank"
              rel="noopener noreferrer"
              title={`${meta.liveLabel} (opens in new tab)`}
              aria-label={meta.liveLabel}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-adm-border bg-adm-surface-2/60 p-2 md:px-2.5 md:py-1.5 text-xs font-medium text-adm-muted transition-colors hover:text-adm-text hover:bg-adm-surface-2"
            >
              <span className="hidden md:inline">{meta.liveLabel}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </Link>

            <button
              type="button"
              onClick={toggleMode}
              aria-label={preferences.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={preferences.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-adm-border bg-adm-surface-2/60 text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
            >
              {preferences.mode === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Interactive Account & Workspace Menu */}
            <div ref={profileMenuRef} className="relative pl-1 sm:pl-2 border-l border-adm-border">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((o) => !o)
                  setCreateMenuOpen(false)
                }}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="Account and workspace menu"
                className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-adm-surface-2"
              >
                <div className="w-7 h-7 rounded-full bg-adm-accent-soft border border-adm-accent/30 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-adm-accent">
                    {userEmail ? userEmail.charAt(0).toUpperCase() : 'A'}
                  </span>
                </div>
                <span className="text-xs font-medium text-adm-muted hidden xl:block truncate max-w-[160px]">
                  {userEmail}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-adm-subtle hidden sm:block" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="adm-popover absolute right-0 mt-2 w-64 p-1.5 z-50"
                >
                  <div className="px-2.5 py-2 border-b border-adm-border mb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-adm-text truncate">
                        {branding.brandName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-adm-success-bg border border-adm-success-border px-1.5 py-0.5 text-[10px] font-semibold text-adm-success-text shrink-0">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        Admin
                      </span>
                    </div>
                    <p className="text-[11px] text-adm-subtle truncate mt-0.5">{userEmail}</p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false)
                      setAppearanceOpen(true)
                    }}
                    className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <Palette className="h-3.5 w-3.5 text-adm-accent" />
                    <span>Customize Appearance</span>
                  </button>

                  <Link
                    href="/admin/settings"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <Settings className="h-3.5 w-3.5 text-adm-muted" />
                    <span>Site Settings &amp; Keys</span>
                  </Link>

                  <Link
                    href={meta.liveHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-adm-muted" />
                    <span>{meta.liveLabel}</span>
                  </Link>

                  <div className="my-1 border-t border-adm-border" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      setProfileMenuOpen(false)
                      await logout()
                    }}
                    className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-adm-danger-text hover:bg-adm-danger-bg transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          id="admin-main-content"
          tabIndex={-1}
          className="adm-canvas flex-1 overflow-y-auto custom-scrollbar focus:outline-none pb-20 md:pb-6"
          style={{ padding: 'var(--adm-pad)' }}
        >
          <div className="max-w-6xl mx-auto space-y-6 pb-14 md:pb-4">
            {missingJwtAdminRole && (
              <div
                role="alert"
                className="rounded-xl border border-adm-warn-border bg-adm-warn-bg p-4 text-xs sm:text-sm text-adm-warn-text flex items-start gap-3"
              >
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-1.5 min-w-0">
                  <p className="font-semibold">
                    {hasServiceRole
                      ? 'Supabase Admin Role Missing on Session JWT (Media Uploads Affected)'
                      : 'Supabase Admin Role Missing — Database Reads & Saves Blocked by RLS'}
                  </p>
                  <p className="opacity-95 leading-relaxed">
                    Your Supabase Auth account ({userEmail || 'current user'}) does not currently have{' '}
                    <code className="font-mono px-1 py-0.5 rounded bg-black/10 dark:bg-white/10">
                      app_metadata.role = &quot;admin&quot;
                    </code>{' '}
                    in its active session JWT. Run this in your Supabase SQL Editor, then{' '}
                    <strong>Sign Out and Sign Back In</strong>:
                  </p>
                  <pre className="mt-1 p-2.5 rounded-lg bg-black/10 dark:bg-black/30 font-mono text-[11px] overflow-x-auto select-all">
{`UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
WHERE lower(email) = '${(userEmail || 'your-admin-email@example.com').toLowerCase()}';`}
                  </pre>
                </div>
              </div>
            )}
            {children}
          </div>
        </main>

        {/* Mobile Bottom Quick-Bar (< 768px) */}
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-adm-border bg-adm-surface/95 backdrop-blur-md grid grid-cols-5 px-1"
        >
          {[
            { href: '/admin/dashboard', label: 'Home', icon: LayoutDashboard },
            { href: '/admin/content', label: 'Content', icon: FileEdit },
            { href: '/admin/lead-tracker', label: 'Leads', icon: Users, badge: newLeadsCount },
            { href: '/admin/playground', label: 'Agents', icon: PlayCircle },
          ].map((item) => {
            const Icon = item.icon
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-adm-accent font-semibold' : 'text-adm-muted'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="absolute top-1.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-adm-accent text-adm-accent-fg text-[9px] font-bold flex items-center justify-center">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-adm-muted hover:text-adm-text"
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </nav>
      </div>

      {appearanceOpen && (
        <AdminAppearanceDrawer
          open={appearanceOpen}
          onClose={() => setAppearanceOpen(false)}
        />
      )}

      {commandOpen && (
        <AdminCommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
        />
      )}
    </div>
  )
}

export function AdminShell({
  userEmail,
  branding,
  newLeadsCount = 0,
  missingJwtAdminRole = false,
  hasServiceRole = false,
  children,
}: AdminShellProps) {
  return (
    <AdminPreferencesProvider>
      <AdminToastProvider>
        <AdminShellInner
          userEmail={userEmail}
          branding={branding}
          newLeadsCount={newLeadsCount}
          missingJwtAdminRole={missingJwtAdminRole}
          hasServiceRole={hasServiceRole}
        >
          {children}
        </AdminShellInner>
      </AdminToastProvider>
    </AdminPreferencesProvider>
  )
}
