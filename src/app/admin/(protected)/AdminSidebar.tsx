'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  Briefcase,
  FileEdit,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  ListOrdered,
  MessageSquare,
  PlayCircle,
  Search,
  Settings,
  Users,
  Webhook,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { AdminBranding } from '@/lib/types'
import { isSafeHttpUrl } from '@/lib/url'
import { LogoutButton } from './LogoutButton'

interface NavItem {
  name: string
  href: string
  icon: LucideIcon
  keywords?: string[]
  badgeCount?: number
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const mainNavGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        name: 'Dashboard',
        href: '/admin/dashboard',
        icon: LayoutDashboard,
        keywords: ['home', 'stats', 'summary'],
      },
    ],
  },
  {
    label: 'Site Sections',
    items: [
      {
        name: 'Content Editor',
        href: '/admin/content',
        icon: FileEdit,
        keywords: ['hero', 'about', 'bio', 'copy', 'homepage'],
      },
      {
        name: 'Services',
        href: '/admin/services',
        icon: Briefcase,
        keywords: ['solutions', 'offerings'],
      },
      {
        name: 'Process Steps',
        href: '/admin/process-steps',
        icon: ListOrdered,
        keywords: ['how it works', 'workflow'],
      },
      {
        name: 'Tech Stack',
        href: '/admin/tech-stack',
        icon: Wrench,
        keywords: ['tools', 'integrations'],
      },
      {
        name: 'Testimonials',
        href: '/admin/testimonials',
        icon: MessageSquare,
        keywords: ['reviews', 'clients'],
      },
    ],
  },
  {
    label: 'Showcase & Publishing',
    items: [
      {
        name: 'Portfolio',
        href: '/admin/portfolio',
        icon: FolderOpen,
        keywords: ['projects', 'case studies'],
      },
      {
        name: 'Use Cases',
        href: '/admin/use-cases',
        icon: Layers,
        keywords: ['industries', 'verticals'],
      },
      {
        name: 'Playground',
        href: '/admin/playground',
        icon: PlayCircle,
        keywords: ['voice', 'vapi', 'retell', 'elevenlabs', 'agents'],
      },
      {
        name: 'Blog & Insights',
        href: '/admin/blog',
        icon: FileText,
        keywords: ['articles', 'posts', 'ai writer', 'news'],
      },
      {
        name: 'Media Library',
        href: '/admin/media',
        icon: ImageIcon,
        keywords: ['uploads', 'storage', 'images', 'audio', 'orphans', 'files'],
      },
    ],
  },
  {
    label: 'Growth & SEO',
    items: [
      {
        name: 'Lead Tracker',
        href: '/admin/lead-tracker',
        icon: Users,
        keywords: ['crm', 'contacts', 'inquiries'],
      },
      {
        name: 'Webhooks',
        href: '/admin/webhooks',
        icon: Webhook,
        keywords: ['n8n', 'zapier', 'make', 'automation'],
      },
      {
        name: 'SEO & Meta',
        href: '/admin/seo',
        icon: Globe,
        keywords: ['meta', 'google', 'opengraph'],
      },
    ],
  },
]

const footerNavItems: NavItem[] = [
  {
    name: 'Settings',
    href: '/admin/settings',
    icon: Settings,
    keywords: ['api', 'keys', 'branding', 'social', 'calendly', 'upwork', 'openai', 'gemini'],
  },
]

interface AdminSidebarProps {
  branding: AdminBranding
  collapsed?: boolean
  newLeadsCount?: number
  onOpenCommandPalette?: () => void
  onNavigate?: () => void
  onClose?: () => void
  className?: string
}

function matchesItem(item: NavItem, query: string): boolean {
  if (item.name.toLowerCase().includes(query)) return true
  return (item.keywords || []).some((kw) => kw.includes(query))
}

export function AdminSidebar({
  branding,
  collapsed = false,
  newLeadsCount = 0,
  onOpenCommandPalette,
  onNavigate,
  onClose,
  className = '',
}: AdminSidebarProps) {
  const pathname = usePathname()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [railTooltip, setRailTooltip] = useState<{ label: string; top: number } | null>(null)

  const logoUrl = branding.logoUrl.trim()
  const hasValidLogo =
    Boolean(logoUrl) &&
    (isSafeHttpUrl(logoUrl) || (logoUrl.startsWith('/') && !logoUrl.startsWith('//')))
  const monogram = (branding.brandName || 'AP').slice(0, 2).toUpperCase()

  const normalizedQuery = query.trim().toLowerCase()

  const allGroupsWithSettingsWhenSearching: NavGroup[] = normalizedQuery
    ? [
        ...mainNavGroups,
        { label: 'System', items: footerNavItems },
      ]
    : mainNavGroups

  const filteredGroups = normalizedQuery
    ? allGroupsWithSettingsWhenSearching
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => matchesItem(item, normalizedQuery)),
        }))
        .filter((group) => group.items.length > 0)
    : mainNavGroups

  const handleRailTooltip = (label: string | null, rect?: DOMRect) => {
    if (!collapsed || !label || !rect) {
      setRailTooltip(null)
      return
    }
    setRailTooltip({
      label,
      top: rect.top + rect.height / 2,
    })
  }

  const handleCollapsedSearchClick = () => {
    setRailTooltip(null)
    if (onOpenCommandPalette) {
      onOpenCommandPalette()
    }
  }

  return (
    <div
      onMouseLeave={() => setRailTooltip(null)}
      className={`${
        collapsed ? 'w-[62px]' : 'w-[248px]'
      } shrink-0 bg-adm-surface border-r border-adm-border flex flex-col h-full transition-[width] duration-200 ease-out select-none relative ${className}`}
    >
      {/* Top Brand Header */}
      <div
        className={`h-14 flex items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        } shrink-0`}
      >
        <Link
          href="/admin/dashboard"
          aria-label={collapsed ? branding.brandName : undefined}
          onClick={onNavigate}
          onMouseEnter={(e) => handleRailTooltip(branding.brandName, e.currentTarget.getBoundingClientRect())}
          onMouseLeave={() => handleRailTooltip(null)}
          onFocus={(e) => handleRailTooltip(branding.brandName, e.currentTarget.getBoundingClientRect())}
          onBlur={() => handleRailTooltip(null)}
          className="flex items-center gap-2.5 min-w-0"
        >
          {hasValidLogo ? (
            <div className="h-8 w-8 rounded-lg border border-adm-border bg-adm-surface-2 overflow-hidden flex items-center justify-center shrink-0">
              <Image
                src={logoUrl}
                alt={branding.brandName}
                width={32}
                height={32}
                unoptimized
                className="h-8 w-8 object-contain"
              />
            </div>
          ) : (
            <span className="h-8 w-8 rounded-lg bg-adm-accent text-adm-accent-fg flex items-center justify-center text-xs font-bold shadow-sm shrink-0">
              {monogram}
            </span>
          )}
          {!collapsed && (
            <span className="text-[15px] font-bold tracking-tight text-adm-text truncate">
              {branding.brandName}
            </span>
          )}
        </Link>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="md:hidden p-1.5 rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Search Pill / Circular Rail Command Palette Button */}
      <div className={collapsed ? 'px-2 pb-2 flex justify-center shrink-0' : 'px-3 pb-2 shrink-0'}>
        {collapsed ? (
          <button
            type="button"
            onClick={handleCollapsedSearchClick}
            aria-label="Quick search & actions"
            onMouseEnter={(e) => handleRailTooltip('Quick search (⌘K)', e.currentTarget.getBoundingClientRect())}
            onMouseLeave={() => handleRailTooltip(null)}
            onFocus={(e) => handleRailTooltip('Quick search (⌘K)', e.currentTarget.getBoundingClientRect())}
            onBlur={() => handleRailTooltip(null)}
            className="h-9 w-9 rounded-full border border-adm-border bg-adm-surface-2/50 flex items-center justify-center text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
        ) : (
          <div className="relative flex items-center">
            <Search className="h-3.5 w-3.5 text-adm-subtle absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter menu..."
              aria-label="Filter navigation"
              className="w-full h-8 pl-8 pr-11 rounded-full border border-adm-border bg-adm-surface-2/50 text-xs text-adm-text placeholder:text-adm-subtle focus:outline-none focus:border-adm-accent/60 transition-colors"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 text-adm-subtle hover:text-adm-text"
              >
                <X className="h-3 w-3" />
              </button>
            ) : (
              onOpenCommandPalette && (
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  aria-label="Open command palette"
                  title="Open quick command palette (⌘K)"
                  className="absolute right-1.5 rounded-full border border-adm-border bg-adm-surface px-1.5 py-0.5 text-[10px] font-medium text-adm-subtle hover:text-adm-text transition-colors"
                >
                  ⌘K
                </button>
              )
            )}
          </div>
        )}
      </div>

      {/* Scrollable Navigation Items */}
      <nav
        aria-label="Admin navigation"
        onScroll={() => setRailTooltip(null)}
        className={`flex-1 overflow-y-auto custom-scrollbar ${
          collapsed ? 'py-2 px-2 space-y-2' : 'py-2 px-3 space-y-4'
        }`}
      >
        {filteredGroups.map((group, groupIdx) => (
          <div key={group.label}>
            {!collapsed ? (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-adm-subtle/90">
                {group.label}
              </p>
            ) : (
              groupIdx > 0 && <div className="mx-2 my-1.5 border-t border-adm-border/60" />
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`)
                const badgeCount =
                  item.href === '/admin/lead-tracker' && newLeadsCount > 0 ? newLeadsCount : 0

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={
                        collapsed
                          ? badgeCount > 0
                            ? `${item.name} (${badgeCount} new)`
                            : item.name
                          : undefined
                      }
                      onClick={() => {
                        setRailTooltip(null)
                        setQuery('')
                        onNavigate?.()
                      }}
                      onMouseEnter={(e) =>
                        handleRailTooltip(
                          badgeCount > 0 ? `${item.name} (${badgeCount} new)` : item.name,
                          e.currentTarget.getBoundingClientRect()
                        )
                      }
                      onMouseLeave={() => handleRailTooltip(null)}
                      onFocus={(e) =>
                        handleRailTooltip(
                          badgeCount > 0 ? `${item.name} (${badgeCount} new)` : item.name,
                          e.currentTarget.getBoundingClientRect()
                        )
                      }
                      onBlur={() => handleRailTooltip(null)}
                      className={`relative flex items-center transition-all ${
                        collapsed
                          ? 'h-9 w-9 mx-auto justify-center rounded-xl'
                          : 'px-2.5 py-2 rounded-lg text-[13px] font-medium justify-between'
                      } ${
                        isActive
                          ? 'bg-adm-accent-soft text-adm-accent font-semibold'
                          : 'text-adm-muted hover:bg-adm-surface-2/80 hover:text-adm-text'
                      }`}
                    >
                      {isActive && !collapsed && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-adm-accent"
                        />
                      )}
                      <span className="flex items-center min-w-0">
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 ${
                            collapsed ? '' : 'mr-2.5'
                          } ${isActive ? 'text-adm-accent' : 'text-adm-muted'}`}
                        />
                        {!collapsed && <span className="truncate">{item.name}</span>}
                      </span>

                      {badgeCount > 0 && !collapsed && (
                        <span className="ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-adm-accent text-adm-accent-fg shrink-0">
                          {badgeCount > 99 ? '99+' : badgeCount}
                        </span>
                      )}

                      {badgeCount > 0 && collapsed && (
                        <span
                          aria-label={`${badgeCount} new leads`}
                          className="absolute top-1 right-1 h-2 w-2 rounded-full bg-adm-accent ring-2 ring-adm-surface"
                        />
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}

        {!collapsed && filteredGroups.length === 0 && (
          <div className="px-2.5 py-4 text-center space-y-2">
            <p className="text-xs text-adm-subtle">No matching sections</p>
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="text-xs font-medium text-adm-accent hover:underline"
              >
                Search actions in ⌘K →
              </button>
            )}
          </div>
        )}
      </nav>

      {/* Bottom Pinned System Actions */}
      <div
        className={`border-t border-adm-border shrink-0 ${
          collapsed ? 'py-2.5 px-2 space-y-1' : 'py-2.5 px-3 space-y-0.5'
        }`}
      >
        {footerNavItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              aria-label={collapsed ? item.name : undefined}
              onClick={() => {
                setRailTooltip(null)
                onNavigate?.()
              }}
              onMouseEnter={(e) =>
                handleRailTooltip(item.name, e.currentTarget.getBoundingClientRect())
              }
              onMouseLeave={() => handleRailTooltip(null)}
              onFocus={(e) =>
                handleRailTooltip(item.name, e.currentTarget.getBoundingClientRect())
              }
              onBlur={() => handleRailTooltip(null)}
              className={`flex items-center transition-colors ${
                collapsed
                  ? 'h-9 w-9 mx-auto justify-center rounded-xl'
                  : 'px-2.5 py-2 rounded-lg text-[13px] font-medium'
              } ${
                isActive
                  ? 'bg-adm-accent-soft text-adm-accent font-semibold'
                  : 'text-adm-muted hover:bg-adm-surface-2 hover:text-adm-text'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  collapsed ? '' : 'mr-2.5'
                } ${isActive ? 'text-adm-accent' : 'text-adm-muted'}`}
              />
              {!collapsed && <span className="truncate">{item.name}</span>}
            </Link>
          )
        })}

        <LogoutButton collapsed={collapsed} onHoverTooltip={handleRailTooltip} />
      </div>

      {/* Floating Unclipped Pill Tooltip for Collapsed Rail */}
      {collapsed && railTooltip && (
        <div
          style={{ top: `${railTooltip.top}px`, left: '68px' }}
          className="fixed z-50 -translate-y-1/2 rounded-md bg-adm-text text-adm-bg px-2.5 py-1 text-xs font-medium shadow-lg pointer-events-none whitespace-nowrap"
        >
          {railTooltip.label}
        </div>
      )}
    </div>
  )
}
