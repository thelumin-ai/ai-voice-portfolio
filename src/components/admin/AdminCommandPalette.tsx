'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Briefcase,
  ExternalLink,
  FileEdit,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  ListOrdered,
  MessageSquare,
  Moon,
  PanelLeft,
  PlayCircle,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  Webhook,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAdminPreferences } from '@/components/admin/AdminPreferencesContext'

interface CommandEntry {
  id: string
  label: string
  hint?: string
  group: 'Navigate' | 'Quick Create' | 'Workspace'
  keywords: string[]
  icon: LucideIcon
  href?: string
  external?: boolean
  action?: () => void
}

interface AdminCommandPaletteProps {
  open: boolean
  onClose: () => void
}

export function AdminCommandPalette({ open, onClose }: AdminCommandPaletteProps) {
  const router = useRouter()
  const { preferences, toggleMode, toggleSidebarCollapsed } = useAdminPreferences()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  const commands = useMemo<CommandEntry[]>(
    () => [
      // Navigation
      {
        id: 'nav-dashboard',
        label: 'Dashboard',
        hint: 'Overview, stats & activity',
        group: 'Navigate',
        keywords: ['home', 'overview', 'stats', 'summary'],
        icon: LayoutDashboard,
        href: '/admin/dashboard',
      },
      {
        id: 'nav-content',
        label: 'Content Editor',
        hint: 'Hero, About & homepage copy',
        group: 'Navigate',
        keywords: ['hero', 'about', 'bio', 'copy', 'text', 'homepage', 'consultation'],
        icon: FileEdit,
        href: '/admin/content',
      },
      {
        id: 'nav-services',
        label: 'Services',
        hint: 'Homepage AI solution cards',
        group: 'Navigate',
        keywords: ['solutions', 'offerings', 'cards', 'capabilities'],
        icon: Briefcase,
        href: '/admin/services',
      },
      {
        id: 'nav-process',
        label: 'Process Steps',
        hint: 'How It Works workflow steps',
        group: 'Navigate',
        keywords: ['how it works', 'workflow', 'steps', 'timeline'],
        icon: ListOrdered,
        href: '/admin/process-steps',
      },
      {
        id: 'nav-tech',
        label: 'Tech Stack',
        hint: 'Tools, APIs & platforms',
        group: 'Navigate',
        keywords: ['tools', 'integrations', 'stack', 'logos'],
        icon: Wrench,
        href: '/admin/tech-stack',
      },
      {
        id: 'nav-testimonials',
        label: 'Testimonials',
        hint: 'Client reviews & ratings',
        group: 'Navigate',
        keywords: ['reviews', 'social proof', 'clients', 'stars'],
        icon: MessageSquare,
        href: '/admin/testimonials',
      },
      {
        id: 'nav-portfolio',
        label: 'Portfolio',
        hint: 'Case studies & live demos',
        group: 'Navigate',
        keywords: ['projects', 'case studies', 'work', 'demos'],
        icon: FolderOpen,
        href: '/admin/portfolio',
      },
      {
        id: 'nav-use-cases',
        label: 'Use Cases',
        hint: 'Industry-specific voice agent pages',
        group: 'Navigate',
        keywords: ['industries', 'verticals', 'real estate', 'healthcare', 'sales'],
        icon: Layers,
        href: '/admin/use-cases',
      },
      {
        id: 'nav-playground',
        label: 'Playground',
        hint: 'Interactive Vapi, Retell & ElevenLabs demos',
        group: 'Navigate',
        keywords: ['voice', 'agents', 'vapi', 'retell', 'elevenlabs', 'demo', 'orb'],
        icon: PlayCircle,
        href: '/admin/playground',
      },
      {
        id: 'nav-blog',
        label: 'Blog & Insights',
        hint: 'Articles & AI News Writer',
        group: 'Navigate',
        keywords: ['posts', 'articles', 'ai writer', 'news', 'rss', 'content'],
        icon: FileText,
        href: '/admin/blog',
      },
      {
        id: 'nav-media',
        label: 'Media Library',
        hint: 'Storage uploads & unused asset cleanup',
        group: 'Navigate',
        keywords: ['media', 'images', 'uploads', 'storage', 'files', 'orphans'],
        icon: ImageIcon,
        href: '/admin/media',
      },
      {
        id: 'nav-leads',
        label: 'Lead Tracker',
        hint: 'Inquiries, estimates & bookings',
        group: 'Navigate',
        keywords: ['crm', 'contacts', 'inquiries', 'prospects', 'emails', 'export'],
        icon: Users,
        href: '/admin/lead-tracker',
      },
      {
        id: 'nav-webhooks',
        label: 'Webhooks',
        hint: 'n8n, Make & Zapier automations',
        group: 'Navigate',
        keywords: ['n8n', 'zapier', 'make', 'automation', 'events'],
        icon: Webhook,
        href: '/admin/webhooks',
      },
      {
        id: 'nav-seo',
        label: 'SEO & Meta',
        hint: 'Page titles, descriptions & OG tags',
        group: 'Navigate',
        keywords: ['meta', 'google', 'search', 'opengraph', 'titles'],
        icon: Globe,
        href: '/admin/seo',
      },
      {
        id: 'nav-settings',
        label: 'Settings',
        hint: 'Branding, social links & AI/Voice API keys',
        group: 'Navigate',
        keywords: [
          'api keys',
          'openai',
          'anthropic',
          'gemini',
          'openrouter',
          'vapi',
          'retell',
          'elevenlabs',
          'branding',
          'calendly',
          'upwork',
          'fiverr',
          'social',
          'email',
        ],
        icon: Settings,
        href: '/admin/settings',
      },

      // Quick Create
      {
        id: 'create-blog',
        label: 'Write New Blog Post',
        hint: 'Draft manually or with AI News Studio',
        group: 'Quick Create',
        keywords: ['new post', 'write article', 'ai blog'],
        icon: Plus,
        href: '/admin/blog/new',
      },
      {
        id: 'create-portfolio',
        label: 'Add Portfolio Project',
        hint: 'Create a new case study or demo',
        group: 'Quick Create',
        keywords: ['new project', 'case study'],
        icon: Plus,
        href: '/admin/portfolio/new',
      },
      {
        id: 'create-playground',
        label: 'Add Playground Voice Agent',
        hint: 'Embed Vapi, Retell, or ElevenLabs agent',
        group: 'Quick Create',
        keywords: ['new agent', 'voice demo', 'embed'],
        icon: Plus,
        href: '/admin/playground/new',
      },
      {
        id: 'create-service',
        label: 'Add Service Card',
        hint: 'New homepage solution card',
        group: 'Quick Create',
        keywords: ['new service', 'solution'],
        icon: Plus,
        href: '/admin/services/new',
      },
      {
        id: 'create-process-step',
        label: 'Add Process Step',
        hint: 'New How It Works workflow step',
        group: 'Quick Create',
        keywords: ['new process', 'step', 'workflow', 'how it works'],
        icon: Plus,
        href: '/admin/process-steps/new',
      },
      {
        id: 'create-tech-stack',
        label: 'Add Tech Stack Tool',
        hint: 'Add a platform, API, or integration logo',
        group: 'Quick Create',
        keywords: ['new tool', 'tech stack', 'integration', 'logo'],
        icon: Plus,
        href: '/admin/tech-stack/new',
      },
      {
        id: 'create-use-case',
        label: 'Add Industry Use Case',
        hint: 'Create a dedicated industry page',
        group: 'Quick Create',
        keywords: ['new use case', 'industry'],
        icon: Plus,
        href: '/admin/use-cases/new',
      },
      {
        id: 'create-testimonial',
        label: 'Add Client Testimonial',
        hint: 'Publish a new client review',
        group: 'Quick Create',
        keywords: ['new review', 'testimonial'],
        icon: Plus,
        href: '/admin/testimonials/new',
      },
      {
        id: 'create-seo',
        label: 'Add SEO Route Rule',
        hint: 'Custom metadata for a public route',
        group: 'Quick Create',
        keywords: ['new seo', 'meta'],
        icon: Plus,
        href: '/admin/seo/new',
      },

      // Workspace actions
      {
        id: 'action-theme',
        label:
          preferences.mode === 'dark' ? 'Switch Admin to Light Mode' : 'Switch Admin to Dark Mode',
        hint: 'Toggle color theme instantly',
        group: 'Workspace',
        keywords: ['theme', 'dark', 'light', 'appearance'],
        icon: preferences.mode === 'dark' ? Sun : Moon,
        action: toggleMode,
      },
      {
        id: 'action-sidebar',
        label: preferences.sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar to Rail',
        hint: 'Shortcut: Ctrl/⌘ + B',
        group: 'Workspace',
        keywords: ['sidebar', 'rail', 'layout'],
        icon: PanelLeft,
        action: toggleSidebarCollapsed,
      },
      {
        id: 'action-view-site',
        label: 'Open Public Website',
        hint: 'Opens homepage (/) in a new tab',
        group: 'Workspace',
        keywords: ['live site', 'preview', 'website', 'public', 'home'],
        icon: ExternalLink,
        href: '/',
        external: true,
      },
      {
        id: 'action-view-about',
        label: 'Open Live About Page',
        hint: 'Opens /about in a new tab',
        group: 'Workspace',
        keywords: ['about', 'bio', 'founder', 'live', 'preview'],
        icon: ExternalLink,
        href: '/about',
        external: true,
      },
      {
        id: 'action-view-solutions',
        label: 'Open Live Solutions Page',
        hint: 'Opens /solutions in a new tab',
        group: 'Workspace',
        keywords: ['solutions', 'services', 'live', 'preview'],
        icon: ExternalLink,
        href: '/solutions',
        external: true,
      },
      {
        id: 'action-view-real-estate',
        label: 'Open Real Estate Use Case',
        hint: 'Opens /use-cases/real-estate in a new tab',
        group: 'Workspace',
        keywords: ['real estate', 'follow up boss', 'lpmama', 'use case', 'live'],
        icon: ExternalLink,
        href: '/use-cases/real-estate',
        external: true,
      },
      {
        id: 'action-view-playground',
        label: 'Open Live Voice Playground',
        hint: 'Opens /playground in a new tab',
        group: 'Workspace',
        keywords: ['playground', 'voice', 'demo', 'live', 'preview'],
        icon: ExternalLink,
        href: '/playground',
        external: true,
      },
    ],
    [preferences.mode, preferences.sidebarCollapsed, toggleMode, toggleSidebarCollapsed]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) ||
        (cmd.hint && cmd.hint.toLowerCase().includes(q)) ||
        cmd.keywords.some((kw) => kw.includes(q))
    )
  }, [commands, query])

  const safeSelectedIndex = filtered.length === 0 ? 0 : Math.min(selectedIndex, filtered.length - 1)

  const execute = useCallback(
    (entry: CommandEntry) => {
      onClose()
      setQuery('')
      setSelectedIndex(0)
      if (entry.action) {
        entry.action()
        return
      }
      if (entry.href) {
        if (entry.external) {
          window.open(entry.href, '_blank', 'noopener,noreferrer')
        } else {
          router.push(entry.href)
        }
      }
    },
    [onClose, router]
  )

  useEffect(() => {
    if (!open) return
    itemRefs.current[safeSelectedIndex]?.scrollIntoView({ block: 'nearest' })
  }, [open, safeSelectedIndex])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        )
      } else if (e.key === 'Enter' && filtered[safeSelectedIndex]) {
        e.preventDefault()
        execute(filtered[safeSelectedIndex])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, filtered, safeSelectedIndex, execute])

  const groups: Array<CommandEntry['group']> = ['Navigate', 'Quick Create', 'Workspace']

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose()
          setQuery('')
          setSelectedIndex(0)
        }
      }}
    >
      <DialogContent
        data-mode={preferences.mode}
        data-accent={preferences.accent}
        data-density={preferences.density}
        overlayClassName="z-[100] bg-black/60"
        className="admin-root top-[12vh] translate-y-0 z-[101] w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-adm-border bg-adm-surface text-adm-text shadow-2xl overflow-hidden"
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          inputRef.current?.focus()
        }}
      >
        <DialogTitle className="sr-only">Quick command palette</DialogTitle>
        <DialogDescription className="sr-only">
          Search and jump to any admin section, quick create form, or workspace setting.
        </DialogDescription>
        <div className="flex items-center gap-3 px-4 py-3 border-b border-adm-border">
          <Search className="w-4 h-4 text-adm-subtle shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            placeholder="Jump to any section, setting, or quick action..."
            aria-label="Search admin commands"
            className="flex-1 bg-transparent text-sm text-adm-text placeholder:text-adm-subtle focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setSelectedIndex(0)
              }}
              aria-label="Clear search"
              className="p-1 rounded text-adm-subtle hover:text-adm-text"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium rounded border border-adm-border bg-adm-surface-2 text-adm-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar p-2 space-y-3">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-adm-muted">
              No sections or actions matching &ldquo;{query}&rdquo;
            </div>
          ) : (
            groups.map((groupName) => {
              const items = filtered.filter((c) => c.group === groupName)
              if (items.length === 0) return null
              return (
                <div key={groupName}>
                  <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-adm-subtle">
                    {groupName}
                  </div>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const flatIdx = filtered.indexOf(item)
                      const isSelected = flatIdx === safeSelectedIndex
                      const Icon = item.icon
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemRefs.current[flatIdx] = el
                          }}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(flatIdx)}
                          onClick={() => execute(item)}
                          className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left transition-colors ${
                            isSelected
                              ? 'bg-adm-accent-soft text-adm-accent'
                              : 'text-adm-text hover:bg-adm-surface-2'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                                isSelected
                                  ? 'border-adm-accent/30 bg-adm-accent/15 text-adm-accent'
                                  : 'border-adm-border bg-adm-surface-2 text-adm-muted'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-medium truncate">{item.label}</div>
                              {item.hint && (
                                <div className="text-xs text-adm-muted truncate">{item.hint}</div>
                              )}
                            </div>
                          </div>
                          {isSelected && (
                            <span className="text-[11px] font-medium text-adm-accent shrink-0">
                              Enter ↵
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-adm-border bg-adm-surface-2/40 text-[11px] text-adm-subtle">
          <span>Use ↑↓ to navigate, Enter to open</span>
          <span>Tip: Press Ctrl+K / ⌘K anywhere</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
