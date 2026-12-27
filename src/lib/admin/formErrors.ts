import type { FieldErrors } from 'react-hook-form'

export interface ExtractedFormError {
  path: string
  message: string
}

/**
 * Recursively extracts the first human-readable validation error from a React Hook Form
 * `FieldErrors` tree (including nested objects and field arrays).
 */
export function extractFirstFormError(
  errors: FieldErrors | Record<string, unknown> | undefined | null,
  prefix = ''
): ExtractedFormError | null {
  if (!errors || typeof errors !== 'object') return null

  for (const [key, val] of Object.entries(errors)) {
    if (!val || typeof val !== 'object') continue
    const nextPath = prefix ? `${prefix}.${key}` : key

    if ('message' in val && typeof (val as { message?: unknown }).message === 'string') {
      const msg = ((val as { message: string }).message || '').trim()
      if (msg) {
        return { path: nextPath, message: msg }
      }
    }

    if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) {
        const nested = extractFirstFormError(val[i] as Record<string, unknown>, `${nextPath}.${i}`)
        if (nested) return nested
      }
      continue
    }

    if (key === 'ref') continue
    const nested = extractFirstFormError(val as Record<string, unknown>, nextPath)
    if (nested) return nested
  }

  return null
}

/**
 * Scrolls to and focuses the first invalid form field (or top alert banner) so
 * clicking Save on a long form never appears silently broken.
 */
export function focusFirstInvalidField(
  errors: FieldErrors | Record<string, unknown> | undefined | null
): ExtractedFormError {
  const first = extractFirstFormError(errors) || {
    path: '',
    message: 'Please review the highlighted fields before saving.',
  }

  if (typeof document !== 'undefined') {
    let target: HTMLElement | null = null
    if (first.path) {
      const escaped = first.path.replace(/"/g, '\\"')
      target =
        document.querySelector<HTMLElement>(`[name="${escaped}"]`) ||
        document.querySelector<HTMLElement>(`[id="${escaped}"]`)
    }
    if (!target) {
      target =
        document.querySelector<HTMLElement>('[aria-invalid="true"]') ||
        document.querySelector<HTMLElement>('.adm-error') ||
        document.querySelector<HTMLElement>('[role="alert"]')
    }
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      if (typeof target.focus === 'function') {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // ignore non-focusable elements
        }
      }
    }
  }

  return first
}
