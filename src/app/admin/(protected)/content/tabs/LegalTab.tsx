'use client'

import { RotateCcw } from 'lucide-react'
import type { LegalContent } from '@/lib/content/defaults'

interface LegalTabProps {
  value: LegalContent
  onChange: (next: LegalContent) => void
  onRequestReset: () => void
}

export function LegalTab({ value, onChange, onRequestReset }: LegalTabProps) {
  return (
    <div className="adm-surface adm-card-pad space-y-7">
      <div className="border-b border-adm-border pb-3">
        <h2 className="text-base font-semibold text-adm-text">
          Privacy Policy &amp; Terms of Service
        </h2>
        <p className="adm-hint">
          Customize headers, last-updated dates, or replace the entire body of /privacy and /terms
          with your own Markdown. Leave the body blank to keep the built-in template auto-filled
          with your Brand Name and Contact Email from Settings.
        </p>
      </div>

      {/* Privacy Policy */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">
          Privacy Policy (/privacy)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="legal-privacy-badge" className="adm-label">
              Top Badge Text
            </label>
            <input
              id="legal-privacy-badge"
              value={value.privacy_badge}
              onChange={(e) => onChange({ ...value, privacy_badge: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="legal-privacy-title" className="adm-label">
              Page Heading
            </label>
            <input
              id="legal-privacy-title"
              value={value.privacy_title}
              onChange={(e) => onChange({ ...value, privacy_title: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="legal-privacy-date" className="adm-label">
              Last Updated Label
            </label>
            <input
              id="legal-privacy-date"
              value={value.privacy_last_updated}
              onChange={(e) => onChange({ ...value, privacy_last_updated: e.target.value })}
              className="adm-input"
              placeholder="December 2026"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="legal-privacy-body" className="adm-label">
            Custom Privacy Policy Body (Optional Markdown)
          </label>
          <textarea
            id="legal-privacy-body"
            rows={8}
            value={value.privacy_body}
            onChange={(e) => onChange({ ...value, privacy_body: e.target.value })}
            className="adm-input font-mono text-xs"
            placeholder="Leave empty to use the built-in Privacy Policy template, or write Markdown headings (## Section) and paragraphs here..."
          />
          <p className="adm-hint">
            Supports headings (##), bullet lists, bold text, and links. Clear this field to restore
            the built-in Privacy Policy template.
          </p>
        </div>
      </div>

      {/* Terms of Service */}
      <div className="space-y-4 pt-4 border-t border-adm-border">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">
          Terms of Service (/terms)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="legal-terms-title" className="adm-label">
              Page Heading
            </label>
            <input
              id="legal-terms-title"
              value={value.terms_title}
              onChange={(e) => onChange({ ...value, terms_title: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="legal-terms-date" className="adm-label">
              Last Updated Label
            </label>
            <input
              id="legal-terms-date"
              value={value.terms_last_updated}
              onChange={(e) => onChange({ ...value, terms_last_updated: e.target.value })}
              className="adm-input"
              placeholder="December 2026"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="legal-terms-body" className="adm-label">
            Custom Terms of Service Body (Optional Markdown)
          </label>
          <textarea
            id="legal-terms-body"
            rows={8}
            value={value.terms_body}
            onChange={(e) => onChange({ ...value, terms_body: e.target.value })}
            className="adm-input font-mono text-xs"
            placeholder="Leave empty to use the built-in Terms of Service template, or write Markdown headings (## Section) and paragraphs here..."
          />
          <p className="adm-hint">
            Supports headings (##), bullet lists, bold text, and links. Clear this field to restore
            the built-in Terms of Service template.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRequestReset}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Privacy &amp; Terms to defaults
      </button>
    </div>
  )
}
