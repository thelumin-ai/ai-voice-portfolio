import * as z from 'zod'

const optionalSafeCoverUrlSchema = z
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
    { message: 'Cover image must be a valid http:// or https:// URL' }
  )
  .optional()
  .or(z.literal(''))

export const useCaseSchema = z.object({
  industry_slug: z
    .string()
    .trim()
    .min(1, 'Industry slug is required')
    .max(100, 'Industry slug is too long')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and single hyphens (e.g. dental-clinics)'),
  name: z.string().trim().min(1, 'Industry name is required').max(120),
  headline: z.string().trim().min(1, 'Headline is required').max(240),
  subhead: z.string().trim().min(1, 'Subhead is required').max(600),
  problem: z.string().trim().min(1, 'Problem description is required').max(3000),
  features: z.array(z.string().trim().max(300)).max(20).optional(),
  flow: z
    .array(
      z.object({
        step: z.string().trim().min(1, 'Step name is required').max(120),
        desc: z.string().trim().min(1, 'Description is required').max(500),
      })
    )
    .max(12)
    .optional(),
  results: z
    .array(
      z.object({
        stat: z.string().trim().min(1, 'Stat is required').max(60),
        label: z.string().trim().min(1, 'Label is required').max(160),
      })
    )
    .max(8)
    .optional(),
  cover_image_url: optionalSafeCoverUrlSchema,
  icon_name: z.string().trim().max(60).optional(),
  status: z.enum(['published', 'draft', 'archived']),
  display_order: z.number().int().optional(),
})

export type UseCaseFormValues = z.infer<typeof useCaseSchema>
