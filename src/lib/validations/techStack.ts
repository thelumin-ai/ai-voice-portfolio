import { z } from 'zod'
import { optionalImageUrlSchema } from './url.ts'

export const techStackSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Name is required').max(100),
  category: z.string().trim().min(1, 'Category is required').max(80),
  icon_url: optionalImageUrlSchema,
  status: z.enum(['published', 'draft', 'archived']),
  display_order: z.number().int(),
})

export type TechStackFormValues = z.infer<typeof techStackSchema>
