import { z } from 'zod'

/**
 * Normalizes a user-typed URL string so bare domains like `tiktok.com/@handle` or
 * `www.linkedin.com/in/user` automatically receive `https://`, while preserving
 * relative routes (`/path`) and rejecting unsafe schemes during refinement.
 */
export function normalizeUserHttpUrlString(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed
  }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`
  }
  return trimmed
}

export const httpUrlSchema = z
  .string()
  .trim()
  .transform(normalizeUserHttpUrlString)
  .refine(
    (val) => {
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'Must be a valid http:// or https:// URL' }
  )

export const routeOrHttpUrlSchema = z
  .string()
  .trim()
  .transform(normalizeUserHttpUrlString)
  .refine(
    (val) => {
      if (!val) return false
      if (val.startsWith('/') && !val.startsWith('//')) return true
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'Must be a valid http:// or https:// URL (or site-relative /path)' }
  )

export const optionalHttpUrlSchema = z
  .string()
  .trim()
  .transform(normalizeUserHttpUrlString)
  .refine(
    (val) => {
      if (!val) return true
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'Must be a valid http:// or https:// URL' }
  )
  .optional()
  .or(z.literal(''))

export const optionalRouteOrHttpUrlSchema = z
  .string()
  .trim()
  .transform(normalizeUserHttpUrlString)
  .refine(
    (val) => {
      if (!val) return true
      if (val.startsWith('/') && !val.startsWith('//')) return true
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'Must be a relative route (e.g. /use-cases/sales) or http(s) URL' }
  )
  .optional()
  .or(z.literal(''))

export const optionalImageUrlSchema = optionalRouteOrHttpUrlSchema

export const requiredRouteOrHttpUrlSchema = (
  requiredMsg = 'URL is required',
  invalidMsg = 'Must be a valid http:// or https:// URL'
) =>
  z
    .string()
    .trim()
    .min(1, requiredMsg)
    .transform(normalizeUserHttpUrlString)
    .refine(
      (val) => {
        if (val.startsWith('/') && !val.startsWith('//')) return true
        try {
          const parsed = new URL(val)
          return parsed.protocol === 'https:' || parsed.protocol === 'http:'
        } catch {
          return false
        }
      },
      { message: invalidMsg }
    )
