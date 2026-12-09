'use client'

import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { FaqContent } from '@/lib/content/defaults'

interface FaqTabProps {
  value: FaqContent
  onChange: (next: FaqContent) => void
  onRequestReset: () => void
}

export function FaqTab({ value, onChange, onRequestReset }: FaqTabProps) {
  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= value.items.length) return
    const next = [...value.items]
    const [removed] = next.splice(index, 1)
    next.splice(target, 0, removed)
    onChange({ ...value, items: next })
  }

  return (
    <div className="adm-surface adm-card-pad space-y-6">
      <div className="border-b border-adm-border pb-3">
        <h2 className="text-base font-semibold text-adm-text">Homepage FAQ Section</h2>
        <p className="adm-hint">
          Displayed above the Consultation form and synced automatically to Google&apos;s FAQPage SEO schema.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="faq-prefix" className="adm-label">
              Heading Prefix
            </label>
            <input
              id="faq-prefix"
              value={value.title_prefix}
              onChange={(e) => onChange({ ...value, title_prefix: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="faq-highlight" className="adm-label">
              Highlighted Heading
            </label>
            <input
              id="faq-highlight"
              value={value.title_highlight}
              onChange={(e) => onChange({ ...value, title_highlight: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="faq-subtitle" className="adm-label">
            Subtitle
          </label>
          <textarea
            id="faq-subtitle"
            rows={2}
            value={value.subtitle}
            onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
            className="adm-input"
          />
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-adm-border">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-adm-text">
              Questions &amp; Answers ({value.items.length})
            </h3>
            <p className="adm-hint">The first 2 items open expanded by default on the homepage.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...value,
                items: [...value.items, { question: '', answer: '' }],
              })
            }
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add FAQ
          </Button>
        </div>

        <div className="space-y-3">
          {value.items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-adm-muted">
                  FAQ #{idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={idx === 0}
                    aria-label={`Move FAQ ${idx + 1} up`}
                    onClick={() => moveItem(idx, -1)}
                    className="h-8 w-8"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={idx === value.items.length - 1}
                    aria-label={`Move FAQ ${idx + 1} down`}
                    onClick={() => moveItem(idx, 1)}
                    className="h-8 w-8"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Remove FAQ ${idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...value,
                        items: value.items.filter((_, i) => i !== idx),
                      })
                    }
                    className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="adm-label">Question</label>
                <input
                  value={item.question}
                  onChange={(e) => {
                    const next = value.items.map((it, i) =>
                      i === idx ? { ...it, question: e.target.value } : it
                    )
                    onChange({ ...value, items: next })
                  }}
                  className="adm-input"
                  placeholder="How does your AI voice system work?"
                />
              </div>

              <div className="space-y-1">
                <label className="adm-label">Answer</label>
                <textarea
                  rows={3}
                  value={item.answer}
                  onChange={(e) => {
                    const next = value.items.map((it, i) =>
                      i === idx ? { ...it, answer: e.target.value } : it
                    )
                    onChange({ ...value, items: next })
                  }}
                  className="adm-input"
                  placeholder="Write a clear, direct answer..."
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onRequestReset}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset FAQs to defaults
      </button>
    </div>
  )
}
