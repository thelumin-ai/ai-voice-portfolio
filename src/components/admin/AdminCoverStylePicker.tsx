'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Search, Shuffle, SlidersHorizontal, X } from 'lucide-react'
import {
  COVER_IMAGE_STYLE_OPTIONS,
  COVER_STYLE_CATEGORIES,
  getCoverStyleById,
  QUICK_CTR_STYLE_IDS,
  type CoverImageStyle,
  type CoverStyleCategory,
} from '@/lib/admin/coverPrompt'

interface AdminCoverStylePickerProps {
  value: CoverImageStyle
  onChange: (style: CoverImageStyle) => void
  disabled?: boolean
}

export function AdminCoverStylePicker({
  value,
  onChange,
  disabled = false,
}: AdminCoverStylePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<'all' | CoverStyleCategory>('all')

  const selectedStyle = getCoverStyleById(value)

  const filteredStyles = useMemo(() => {
    const q = search.trim().toLowerCase()
    return COVER_IMAGE_STYLE_OPTIONS.filter((opt) => {
      const matchesCat = activeCategory === 'all' || opt.category === activeCategory
      if (!matchesCat) return false
      if (!q) return true
      return (
        opt.label.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q) ||
        opt.hint.toLowerCase().includes(q) ||
        opt.keywords.some((kw) => kw.toLowerCase().includes(q))
      )
    })
  }, [activeCategory, search])

  const handleShuffle = () => {
    const pool = COVER_IMAGE_STYLE_OPTIONS.filter((opt) => opt.id !== value)
    const pick = pool[Math.floor(Math.random() * pool.length)] || COVER_IMAGE_STYLE_OPTIONS[0]
    onChange(pick.id)
  }

  return (
    <div className="space-y-2.5">
      {/* Header row with count, Shuffle & Browse toggle */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-adm-muted">
          Photo Style ({COVER_IMAGE_STYLE_OPTIONS.length} realistic presets)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={handleShuffle}
            title="Pick a random realistic photography style"
            className="inline-flex items-center gap-1 rounded-md border border-adm-border bg-adm-surface px-2 py-0.5 text-[11px] font-medium text-adm-muted hover:text-adm-text hover:border-adm-accent/50 transition-colors disabled:opacity-50"
          >
            <Shuffle className="w-3 h-3" />
            Surprise Me
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-expanded={isOpen}
            onClick={() => setIsOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
              isOpen
                ? 'border-adm-accent bg-adm-accent text-adm-accent-fg'
                : 'border-adm-accent/40 bg-adm-surface text-adm-accent hover:bg-adm-accent-soft'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>{isOpen ? 'Hide Library' : `All ${COVER_IMAGE_STYLE_OPTIONS.length}`}</span>
            {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Currently Selected Style Summary Pill */}
      <div className="rounded-lg border border-adm-accent/35 bg-adm-surface px-3 py-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-adm-text truncate">
              {selectedStyle.label}
            </span>
            <span className="rounded-full bg-adm-accent-soft text-adm-accent px-1.5 py-0.5 text-[10px] font-medium">
              {selectedStyle.category}
            </span>
          </div>
          <p className="text-[11px] text-adm-muted leading-snug mt-0.5 line-clamp-2">
            {selectedStyle.hint}
          </p>
        </div>
      </div>

      {/* Quick Top-CTR One-Click Pills */}
      {!isOpen && (
        <div className="flex flex-wrap gap-1.5">
          {QUICK_CTR_STYLE_IDS.map((styleId) => {
            const opt = getCoverStyleById(styleId)
            const active = value === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                title={opt.hint}
                onClick={() => onChange(opt.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors disabled:opacity-50 ${
                  active
                    ? 'border-adm-accent bg-adm-accent text-adm-accent-fg'
                    : 'border-adm-border bg-adm-surface text-adm-muted hover:text-adm-text'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Expandable Searchable 56-Style Library */}
      {isOpen && (
        <div className="rounded-xl border border-adm-border bg-adm-surface p-2.5 space-y-2.5 shadow-sm">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-adm-subtle absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search styles (e.g. Kodak, Solar, Podcast, Leica, Sunset)..."
              aria-label="Search realistic cover photo styles"
              className="adm-input pl-8 pr-7 py-1.5 text-xs"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear style search"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-adm-subtle hover:text-adm-text"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                activeCategory === 'all'
                  ? 'border-adm-accent bg-adm-accent text-adm-accent-fg'
                  : 'border-adm-border bg-adm-surface-2/60 text-adm-muted hover:text-adm-text'
              }`}
            >
              All ({COVER_IMAGE_STYLE_OPTIONS.length})
            </button>
            {COVER_STYLE_CATEGORIES.map((cat) => {
              const active = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                    active
                      ? 'border-adm-accent bg-adm-accent text-adm-accent-fg'
                      : 'border-adm-border bg-adm-surface-2/60 text-adm-muted hover:text-adm-text'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          {/* Scrollable Style Grid */}
          <div className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1 space-y-1.5">
            {filteredStyles.length === 0 ? (
              <p className="text-center text-xs text-adm-muted py-6">
                No styles match &ldquo;{search}&rdquo;. Try another keyword.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredStyles.map((opt) => {
                  const active = value === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => onChange(opt.id)}
                      className={`text-left rounded-lg border p-2 transition-all disabled:opacity-50 ${
                        active
                          ? 'border-adm-accent bg-adm-accent-soft ring-1 ring-adm-accent/30'
                          : 'border-adm-border bg-adm-surface-2/40 hover:bg-adm-surface-2 hover:border-adm-accent/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-xs font-semibold truncate ${
                            active ? 'text-adm-accent' : 'text-adm-text'
                          }`}
                        >
                          {opt.label}
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-adm-accent shrink-0" />}
                      </div>
                      <p className="text-[10px] text-adm-muted leading-snug mt-0.5 line-clamp-2">
                        {opt.hint}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
