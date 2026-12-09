'use client'

import Link from 'next/link'
import { ExternalLink, RotateCcw } from 'lucide-react'
import type { ConsultationContent } from '@/lib/content/defaults'

interface ConsultationTabProps {
  value: ConsultationContent
  onChange: (next: ConsultationContent) => void
  onRequestReset: () => void
}

export function ConsultationTab({ value, onChange, onRequestReset }: ConsultationTabProps) {
  return (
    <div className="adm-surface adm-card-pad space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-adm-border pb-3">
        <div>
          <h2 className="text-base font-semibold text-adm-text">Consultation Section Copy</h2>
          <p className="adm-hint">
            Customize the bottom call-to-action card, lead form copy, and submission confirmation message.
          </p>
        </div>
        <Link
          href="/admin/settings#consultation-booking"
          className="inline-flex items-center gap-1 text-xs font-medium text-adm-accent hover:underline"
        >
          <span>Booking provider &amp; links</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </Link>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="consult-headline" className="adm-label">
          Headline
        </label>
        <input
          id="consult-headline"
          value={value.headline}
          onChange={(e) => onChange({ ...value, headline: e.target.value })}
          className="adm-input"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="consult-subtext" className="adm-label">
          Subtext
        </label>
        <textarea
          id="consult-subtext"
          rows={3}
          value={value.subtext}
          onChange={(e) => onChange({ ...value, subtext: e.target.value })}
          className="adm-input"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="consult-submit" className="adm-label">
            Submit Button Label
          </label>
          <input
            id="consult-submit"
            value={value.submit_label}
            onChange={(e) => onChange({ ...value, submit_label: e.target.value })}
            className="adm-input"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="consult-success-title" className="adm-label">
            Success State Title
          </label>
          <input
            id="consult-success-title"
            value={value.success_title}
            onChange={(e) => onChange({ ...value, success_title: e.target.value })}
            className="adm-input"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="consult-placeholder" className="adm-label">
          Message Field Placeholder
        </label>
        <input
          id="consult-placeholder"
          value={value.message_placeholder}
          onChange={(e) => onChange({ ...value, message_placeholder: e.target.value })}
          className="adm-input"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="consult-success-msg" className="adm-label">
          Success Confirmation Message
        </label>
        <textarea
          id="consult-success-msg"
          rows={2}
          value={value.success_message}
          onChange={(e) => onChange({ ...value, success_message: e.target.value })}
          className="adm-input"
        />
      </div>

      <button
        type="button"
        onClick={onRequestReset}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Consultation copy to defaults
      </button>
    </div>
  )
}
