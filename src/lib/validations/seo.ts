import { z } from 'zod'
import { optionalImageUrlSchema } from './url.ts'

export const seoSchema = z.object({
  id: z.string().optional(),
  page_path: z
    .string()
    .trim()
    .min(1, 'Page path is required')
    .max(200)
    .regex(
      /^\/([a-zA-Z0-9\-_/.]*)$/,
      'Path must start with / and contain only valid route characters (no spaces, queries, or //)'
    )
    .refine((val) => !val.startsWith('//') && !val.includes('..'), {
      message: 'Path cannot contain protocol-relative // or parent traversal ..',
    }),
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().trim().min(1, 'Description is required').max(360),
  keywords: z.string().trim().max(500).optional(),
  og_image_url: optionalImageUrlSchema,
})

export type SeoFormValues = z.infer<typeof seoSchema>
