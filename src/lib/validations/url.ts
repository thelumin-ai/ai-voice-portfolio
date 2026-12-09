import { z } from 'zod'

export const httpUrlSchema = z
  .string()
  .trim()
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

export const optionalHttpUrlSchema = z
  .string()
  .trim()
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

export const requiredRouteOrHttpUrlSchema = (
  requiredMsg = 'URL is required',
  invalidMsg = 'Must be a valid http:// or https:// URL'
) =>
  z
    .string()
    .trim()
    .min(1, requiredMsg)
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
