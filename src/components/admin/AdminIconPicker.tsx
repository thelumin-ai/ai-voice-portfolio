'use client'

import { useState } from 'react'
import { Image as ImageIcon, Search, Shapes } from 'lucide-react'
import {
  CURATED_ICON_CHOICES,
  normalizeLucideIconName,
  type CuratedIconChoice,
} from '@/lib/icons'
import { isSafeHttpUrl } from '@/lib/url'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'

interface AdminIconPickerProps {
  value: string
  onChange: (value: string) => void
  label?: string
  description?: string
  allowCustomUrl?: boolean
}

const CATEGORIES: Array<{ id: 'all' | CuratedIconChoice['category']; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'voice', label: 'Voice & AI' },
  { id: 'industry', label: 'Industries' },
  { id: 'workflow', label: 'Workflow & Data' },
]

export function AdminIconPicker({
  value,
  onChange,
  label = 'Visual Icon',
  description = 'Pick an icon visually — no icon code names needed.',
  allowCustomUrl = false,
}: AdminIconPickerProps) {
  const isUrlValue = Boolean(value && (isSafeHttpUrl(value) || value.startsWith('/')))
  const [mode, setMode] = useState<'library' | 'url'>(
    allowCustomUrl && isUrlValue ? 'url' : 'library'
  )
  // Maintain independent controlled draft string so typing partial URLs (e.g. "h", "https:") never snaps back to ""
  const [customUrlDraft, setCustomUrlDraft] = useState<string>(isUrlValue ? value : '')
  const [prevValue, setPrevValue] = useState<string>(value)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | CuratedIconChoice['category']>('all')

  if (prevValue !== value) {
    setPrevValue(value)
    if (isSafeHttpUrl(value) || value.startsWith('/')) {
      setCustomUrlDraft(value)
    }
  }

  const normalizedSelected = normalizeLucideIconName(value, 'Sparkles')
  const selectedChoice = CURATED_ICON_CHOICES.find((c) => c.name === normalizedSelected)

  const trimmedQuery = query.trim().toLowerCase()
  const filteredChoices = CURATED_ICON_CHOICES.filter((choice) => {
    if (category !== 'all' && choice.category !== category) return false
    if (!trimmedQuery) return true
    return (
      choice.label.toLowerCase().includes(trimmedQuery) ||
      choice.name.toLowerCase().includes(trimmedQuery) ||
      choice.keywords.some((kw) => kw.includes(trimmedQuery))
    )
  })

  return (
    <div className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-adm-accent-soft border border-adm-accent/30 text-adm-accent flex items-center justify-center shrink-0 overflow-hidden">
            {allowCustomUrl && isUrlValue ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="" className="w-6 h-6 object-contain" />
            ) : (
              <DynamicLucideIcon name={normalizedSelected} className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-adm-text">{label}</span>
            <span className="block text-xs text-adm-muted truncate">
              {allowCustomUrl && isUrlValue
                ? 'Custom image URL'
                : selectedChoice
                ? `Selected: ${selectedChoice.label}`
                : description}
            </span>
          </div>
        </div>

        {allowCustomUrl && (
          <div className="inline-flex rounded-lg border border-adm-border bg-adm-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('library')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                mode === 'library'
                  ? 'bg-adm-accent text-adm-accent-fg'
                  : 'text-adm-muted hover:text-adm-text'
              }`}
            >
              <Shapes className="w-3.5 h-3.5" aria-hidden="true" />
              Icon Library
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('url')
                if (isUrlValue) setCustomUrlDraft(value)
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                mode === 'url'
                  ? 'bg-adm-accent text-adm-accent-fg'
                  : 'text-adm-muted hover:text-adm-text'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Custom URL
            </button>
          </div>
        )}
      </div>

      {mode === 'url' && allowCustomUrl ? (
        <div className="space-y-1.5">
          <input
            type="url"
            value={customUrlDraft}
            onChange={(e) => {
              const next = e.target.value
              setCustomUrlDraft(next)
              onChange(next)
            }}
            placeholder="https://example.com/icon.svg"
            className="adm-input text-xs sm:text-sm"
          />
          <p className="adm-hint">
            Enter or paste a direct HTTPS image or SVG icon URL, or switch back to Icon Library.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    category === cat.id
                      ? 'bg-adm-accent-soft text-adm-accent border border-adm-accent/30'
                      : 'text-adm-muted hover:text-adm-text bg-adm-surface border border-adm-border'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-48">
              <Search className="w-3.5 h-3.5 text-adm-subtle absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search icons..."
                aria-label="Search icons"
                className="adm-input pl-8 py-1 text-xs"
                style={{ minHeight: '2rem' }}
              />
            </div>
          </div>

          {filteredChoices.length === 0 ? (
            <p className="text-xs text-adm-muted text-center py-6">
              No icons matching &ldquo;{query}&rdquo;
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
              {filteredChoices.map((choice) => {
                const isSelected = !isUrlValue && normalizedSelected === choice.name
                return (
                  <button
                    key={choice.name}
                    type="button"
                    onClick={() => {
                      setCustomUrlDraft('')
                      onChange(choice.name)
                    }}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition-all ${
                      isSelected
                        ? 'border-adm-accent bg-adm-accent-soft text-adm-accent shadow-sm'
                        : 'border-adm-border bg-adm-surface text-adm-muted hover:text-adm-text hover:border-adm-accent/40'
                    }`}
                  >
                    <DynamicLucideIcon name={choice.name} className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-medium leading-tight truncate w-full">
                      {choice.label}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
