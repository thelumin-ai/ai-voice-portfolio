import { z } from 'zod'
import { requiredRouteOrHttpUrlSchema, routeOrHttpUrlSchema } from './url.ts'

export const metricSchema = z
  .object({
    label: z.string().trim().max(100),
    value: z.string().trim().max(60),
  })
  .refine((m) => (!m.label && !m.value) || (m.label.length > 0 && m.value.length > 0), {
    message: 'Enter both Metric Label and Metric Value (or remove the empty row)',
  })

export const mediaFileSchema = z.object({
  url: routeOrHttpUrlSchema,
  type: z.enum(['image', 'video', 'audio', 'json']),
  name: z.string().trim().max(200).optional(),
})

export const portfolioSchema = z.object({
  id: z.string().optional(),
  slug: z
    .string()
    .trim()
    .transform((s) => s.toLowerCase())
    .refine(
      (val) => !val || (val.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val)),
      { message: 'Slug must be lowercase alphanumeric with hyphens' }
    )
    .optional()
    .or(z.literal('')),
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title cannot exceed 200 characters'),
  industry_tag: z.string().trim().min(1, 'Industry tag is required').max(100),
  short_description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(2500, 'Description must not exceed 2,500 characters'),
  case_study_body: z.string().max(50_000).optional(),
  metrics: z
    .array(metricSchema)
    .max(20)
    .transform((rows) => rows.filter((m) => m.label.length > 0 && m.value.length > 0)),
  integrations: z
    .array(z.string().trim().max(80))
    .max(30)
    .transform((rows) => rows.filter((item) => item.length > 0)),
  media_files: z.array(mediaFileSchema).max(25),
  project_type: z.enum(['webrtc', 'audio', 'video', 'iframe']).optional(),
  media_url: z
    .string()
    .trim()
    .max(2048, 'Media URL or Agent ID is too long')
    .refine(
      (val) => {
        if (!val) return true
        return !/^\s*(javascript|data|vbscript|file):/i.test(val)
      },
      { message: 'Media URL uses an unsupported or unsafe protocol' }
    )
    .optional()
    .or(z.literal('')),
  api_key: z.string().max(512).optional().or(z.literal('')),
  clear_api_key: z.boolean().optional(),
  cover_image_url: requiredRouteOrHttpUrlSchema(
    'Portfolio cover image is required',
    'Portfolio image must be a valid http:// or https:// URL'
  ),
  voice_platform: z.enum(['vapi', 'retell', 'elevenlabs']).optional(),
  status: z.enum(['published', 'draft', 'archived']),
  is_featured: z.boolean().optional(),
  display_order: z.number().int(),
})

export type PortfolioFormValues = z.infer<typeof portfolioSchema>
