'use client'

import Link from 'next/link'
import { ExternalLink, RotateCcw } from 'lucide-react'
import type { HomepageSectionsContent, SectionHeadingContent } from '@/lib/content/defaults'

interface SectionsTabProps {
  value: HomepageSectionsContent
  onChange: (next: HomepageSectionsContent) => void
  onRequestReset: () => void
}

const SECTION_META: Array<{
  key: keyof HomepageSectionsContent
  label: string
  adminHref: string
  adminLabel: string
}> = [
  { key: 'solutions', label: 'Solutions / Services', adminHref: '/admin/services', adminLabel: 'Manage Services' },
  { key: 'use_cases', label: 'Industry Use Cases', adminHref: '/admin/use-cases', adminLabel: 'Manage Use Cases' },
  { key: 'portfolio', label: 'Portfolio Showcase', adminHref: '/admin/portfolio', adminLabel: 'Manage Portfolio' },
  { key: 'testimonials', label: 'Testimonials', adminHref: '/admin/testimonials', adminLabel: 'Manage Testimonials' },
  { key: 'how_it_works', label: 'How It Works (Process)', adminHref: '/admin/process-steps', adminLabel: 'Manage Process Steps' },
  { key: 'tech_stack', label: 'Tech Stack', adminHref: '/admin/tech-stack', adminLabel: 'Manage Tech Stack' },
  { key: 'latest_insights', label: 'Latest Insights (Blog)', adminHref: '/admin/blog', adminLabel: 'Manage Blog Posts' },
]

export function SectionsTab({ value, onChange, onRequestReset }: SectionsTabProps) {
  const updateHeading = (
    key: keyof HomepageSectionsContent,
    patch: Partial<SectionHeadingContent>
  ) => {
    onChange({
      ...value,
      [key]: { ...value[key], ...patch },
    })
  }

  return (
    <div className="adm-surface adm-card-pad space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-adm-border pb-3">
        <div>
          <h2 className="text-base font-semibold text-adm-text">Homepage Section Headings</h2>
          <p className="adm-hint">
            Edit the top title, blue accent highlight, and subtitle for every list section on your homepage.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {SECTION_META.map((sec) => {
          const item = value[sec.key]
          return (
            <div
              key={sec.key}
              className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-adm-text">{sec.label}</h3>
                <Link
                  href={sec.adminHref}
                  className="inline-flex items-center gap-1 text-xs font-medium text-adm-accent hover:underline"
                >
                  <span>{sec.adminLabel}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor={`sec-${sec.key}-prefix`} className="adm-label">
                    Title Prefix
                  </label>
                  <input
                    id={`sec-${sec.key}-prefix`}
                    value={item.title_prefix}
                    onChange={(e) => updateHeading(sec.key, { title_prefix: e.target.value })}
                    className="adm-input"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor={`sec-${sec.key}-highlight`} className="adm-label">
                    Highlighted Title Part
                  </label>
                  <input
                    id={`sec-${sec.key}-highlight`}
                    value={item.title_highlight}
                    onChange={(e) => updateHeading(sec.key, { title_highlight: e.target.value })}
                    className="adm-input"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor={`sec-${sec.key}-subtitle`} className="adm-label">
                  Section Subtitle
                </label>
                <textarea
                  id={`sec-${sec.key}-subtitle`}
                  rows={2}
                  value={item.subtitle}
                  onChange={(e) => updateHeading(sec.key, { subtitle: e.target.value })}
                  className="adm-input"
                />
              </div>
            </div>
          )
        })}
      </div>

      <button
        type="button"
        onClick={onRequestReset}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Section Headings to defaults
      </button>
    </div>
  )
}
