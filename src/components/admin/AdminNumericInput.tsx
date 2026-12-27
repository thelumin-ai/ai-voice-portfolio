'use client'

import { useState } from 'react'

interface AdminNumericInputProps {
  id?: string
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
  fallback?: number
  className?: string
  'aria-label'?: string
}

/**
 * Controlled numeric input that lets admins backspace and type multi-digit or decimal
 * numbers freely without snapping to a fallback value mid-keystroke.
 */
export function AdminNumericInput({
  id,
  value,
  onChange,
  min,
  max,
  step,
  fallback,
  className = 'adm-input',
  'aria-label': ariaLabel,
}: AdminNumericInputProps) {
  const [draft, setDraft] = useState<string | null>(null)

  const clamp = (n: number) => {
    let out = n
    if (typeof min === 'number' && out < min) out = min
    if (typeof max === 'number' && out > max) out = max
    return out
  }

  return (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      aria-label={ariaLabel}
      value={draft ?? String(value)}
      onFocus={() => setDraft(String(value))}
      onChange={(e) => {
        const nextRaw = e.target.value
        setDraft(nextRaw)
        if (nextRaw.trim() === '') return
        const parsed = Number(nextRaw)
        if (Number.isFinite(parsed)) {
          onChange(parsed)
        }
      }}
      onBlur={() => {
        const current = draft ?? String(value)
        const parsed = current.trim() === '' ? Number.NaN : Number(current)
        const resolved = Number.isFinite(parsed)
          ? clamp(parsed)
          : clamp(fallback ?? min ?? 0)
        setDraft(null)
        if (resolved !== value) {
          onChange(resolved)
        }
      }}
      className={className}
    />
  )
}
