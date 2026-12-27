import { z } from 'zod'
import { optionalImageUrlSchema } from './url.ts'

export const blogPostSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, 'Title is required').max(220),
  slug: z
    .string()
    .trim()
    .transform((s) => s.toLowerCase())
    .pipe(
      z
        .string()
        .min(1, 'Slug is required')
        .max(160)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
    ),
  excerpt: z.string().trim().max(1000).optional().or(z.literal('')),
  content: z.string().trim().min(1, 'Content is required').max(150_000),
  cover_image_url: optionalImageUrlSchema,
  author: z.string().trim().min(1, 'Author is required').max(120),
  status: z.enum(['published', 'draft', 'archived']),
  published_at: z.string().trim().max(64).optional().or(z.literal('')),
})

export type BlogPostFormValues = z.infer<typeof blogPostSchema>
