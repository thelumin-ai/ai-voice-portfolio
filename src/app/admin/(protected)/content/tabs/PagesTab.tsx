'use client'

import { RotateCcw } from 'lucide-react'
import type { SubPagesContent } from '@/lib/content/defaults'

interface PagesTabProps {
  value: SubPagesContent
  onChange: (next: SubPagesContent) => void
  onRequestReset: () => void
}

export function PagesTab({ value, onChange, onRequestReset }: PagesTabProps) {
  return (
    <div className="adm-surface adm-card-pad space-y-7">
      <div className="border-b border-adm-border pb-3">
        <h2 className="text-base font-semibold text-adm-text">
          Sub-Pages Copy &amp; Calls to Action
        </h2>
        <p className="adm-hint">
          Customize headers, subtitles, sidebars, and CTA banners on your Blog, Portfolio, Voice
          Playground, and Use Cases pages.
        </p>
      </div>

      {/* Blog & Article Pages */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">
          Blog &amp; Article Pages (/blog)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-blog-prefix" className="adm-label">
              Heading Prefix
            </label>
            <input
              id="pg-blog-prefix"
              value={value.blog_title_prefix}
              onChange={(e) => onChange({ ...value, blog_title_prefix: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-blog-highlight" className="adm-label">
              Highlighted Heading
            </label>
            <input
              id="pg-blog-highlight"
              value={value.blog_title_highlight}
              onChange={(e) => onChange({ ...value, blog_title_highlight: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-blog-sub" className="adm-label">
            Blog Index Subtitle
          </label>
          <textarea
            id="pg-blog-sub"
            rows={2}
            value={value.blog_subtitle}
            onChange={(e) => onChange({ ...value, blog_subtitle: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-blog-author-bio" className="adm-label">
            Article Author Bio Card
          </label>
          <textarea
            id="pg-blog-author-bio"
            rows={2}
            value={value.blog_author_bio}
            onChange={(e) => onChange({ ...value, blog_author_bio: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-blog-cta-head" className="adm-label">
              Article Bottom CTA Heading
            </label>
            <input
              id="pg-blog-cta-head"
              value={value.blog_cta_heading}
              onChange={(e) => onChange({ ...value, blog_cta_heading: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-blog-cta-btn" className="adm-label">
              Article Bottom CTA Button
            </label>
            <input
              id="pg-blog-cta-btn"
              value={value.blog_cta_button}
              onChange={(e) => onChange({ ...value, blog_cta_button: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-blog-cta-sub" className="adm-label">
            Article Bottom CTA Subtext
          </label>
          <textarea
            id="pg-blog-cta-sub"
            rows={2}
            value={value.blog_cta_subtext}
            onChange={(e) => onChange({ ...value, blog_cta_subtext: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-blog-side-title" className="adm-label">
              Article Sidebar Promo Title
            </label>
            <input
              id="pg-blog-side-title"
              value={value.blog_sidebar_title}
              onChange={(e) => onChange({ ...value, blog_sidebar_title: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-blog-side-text" className="adm-label">
              Article Sidebar Promo Text
            </label>
            <input
              id="pg-blog-side-text"
              value={value.blog_sidebar_text}
              onChange={(e) => onChange({ ...value, blog_sidebar_text: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>
      </div>

      {/* Portfolio & Case Studies */}
      <div className="space-y-4 pt-4 border-t border-adm-border">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">
          Portfolio &amp; Case Study Pages (/portfolio)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-port-prefix" className="adm-label">
              Heading Prefix
            </label>
            <input
              id="pg-port-prefix"
              value={value.portfolio_title_prefix}
              onChange={(e) => onChange({ ...value, portfolio_title_prefix: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-port-highlight" className="adm-label">
              Highlighted Heading
            </label>
            <input
              id="pg-port-highlight"
              value={value.portfolio_title_highlight}
              onChange={(e) => onChange({ ...value, portfolio_title_highlight: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-port-sub" className="adm-label">
            Portfolio Page Subtitle
          </label>
          <input
            id="pg-port-sub"
            value={value.portfolio_subtitle}
            onChange={(e) => onChange({ ...value, portfolio_subtitle: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-port-cta-head" className="adm-label">
              Case Study CTA Heading
            </label>
            <input
              id="pg-port-cta-head"
              value={value.portfolio_cta_heading}
              onChange={(e) => onChange({ ...value, portfolio_cta_heading: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-port-cta-btn" className="adm-label">
              Case Study CTA Button
            </label>
            <input
              id="pg-port-cta-btn"
              value={value.portfolio_cta_button}
              onChange={(e) => onChange({ ...value, portfolio_cta_button: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-port-cta-sub" className="adm-label">
            Case Study CTA Subtext
          </label>
          <textarea
            id="pg-port-cta-sub"
            rows={2}
            value={value.portfolio_cta_subtext}
            onChange={(e) => onChange({ ...value, portfolio_cta_subtext: e.target.value })}
            className="adm-input"
          />
        </div>
      </div>

      {/* Voice Playground */}
      <div className="space-y-4 pt-4 border-t border-adm-border">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">
          Voice Playground Page (/playground)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-play-prefix" className="adm-label">
              Heading Prefix
            </label>
            <input
              id="pg-play-prefix"
              value={value.playground_title_prefix}
              onChange={(e) => onChange({ ...value, playground_title_prefix: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-play-highlight" className="adm-label">
              Highlighted Heading
            </label>
            <input
              id="pg-play-highlight"
              value={value.playground_title_highlight}
              onChange={(e) => onChange({ ...value, playground_title_highlight: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-play-sub" className="adm-label">
            Playground Subtitle
          </label>
          <textarea
            id="pg-play-sub"
            rows={2}
            value={value.playground_subtitle}
            onChange={(e) => onChange({ ...value, playground_subtitle: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-play-latency" className="adm-label">
              Latency Badge Value
            </label>
            <input
              id="pg-play-latency"
              value={value.playground_latency_label}
              onChange={(e) => onChange({ ...value, playground_latency_label: e.target.value })}
              className="adm-input"
              placeholder="~400ms"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-play-security" className="adm-label">
              Security Badge Label
            </label>
            <input
              id="pg-play-security"
              value={value.playground_security_label}
              onChange={(e) => onChange({ ...value, playground_security_label: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-play-cta-head" className="adm-label">
              Bottom Banner Heading
            </label>
            <input
              id="pg-play-cta-head"
              value={value.playground_cta_heading}
              onChange={(e) => onChange({ ...value, playground_cta_heading: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-play-cta-btn" className="adm-label">
              Bottom Banner Button
            </label>
            <input
              id="pg-play-cta-btn"
              value={value.playground_cta_button}
              onChange={(e) => onChange({ ...value, playground_cta_button: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-play-cta-sub" className="adm-label">
            Bottom Banner Subtext
          </label>
          <input
            id="pg-play-cta-sub"
            value={value.playground_cta_subtext}
            onChange={(e) => onChange({ ...value, playground_cta_subtext: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-play-pop-title" className="adm-label">
              Demo Popup Title
            </label>
            <input
              id="pg-play-pop-title"
              value={value.playground_popup_title}
              onChange={(e) => onChange({ ...value, playground_popup_title: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-play-pop-text" className="adm-label">
              Demo Popup Message
            </label>
            <input
              id="pg-play-pop-text"
              value={value.playground_popup_text}
              onChange={(e) => onChange({ ...value, playground_popup_text: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-play-pop-btn" className="adm-label">
              Demo Popup Button
            </label>
            <input
              id="pg-play-pop-btn"
              value={value.playground_popup_button}
              onChange={(e) => onChange({ ...value, playground_popup_button: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>
      </div>

      {/* Use Cases Directory */}
      <div className="space-y-4 pt-4 border-t border-adm-border">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">
          Use Cases Directory Page (/use-cases)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pg-uc-prefix" className="adm-label">
              Heading Prefix
            </label>
            <input
              id="pg-uc-prefix"
              value={value.use_cases_title_prefix}
              onChange={(e) => onChange({ ...value, use_cases_title_prefix: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pg-uc-highlight" className="adm-label">
              Highlighted Heading
            </label>
            <input
              id="pg-uc-highlight"
              value={value.use_cases_title_highlight}
              onChange={(e) => onChange({ ...value, use_cases_title_highlight: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pg-uc-sub" className="adm-label">
            Directory Subtitle
          </label>
          <textarea
            id="pg-uc-sub"
            rows={2}
            value={value.use_cases_subtitle}
            onChange={(e) => onChange({ ...value, use_cases_subtitle: e.target.value })}
            className="adm-input"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={onRequestReset}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Sub-Pages copy to defaults
      </button>
    </div>
  )
}
