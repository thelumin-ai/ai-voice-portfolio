import { z } from 'zod'
import { optionalHttpUrlSchema, optionalImageUrlSchema } from './url.ts'

export const testimonialSchema = z.object({
  id: z.string().optional(),
  client_name: z.string().trim().min(1, 'Client name is required').max(120),
  company: z.string().trim().max(140).optional(),
  content: z.string().trim().min(1, 'Testimonial content is required').max(2000),
  image_url: optionalImageUrlSchema,
  video_url: optionalHttpUrlSchema,
  rating: z.number().min(1).max(5),
  status: z.enum(['published', 'draft', 'archived']),
  display_order: z.number().int(),
})

export type TestimonialFormValues = z.infer<typeof testimonialSchema>
