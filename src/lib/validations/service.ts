import { z } from 'zod'
import { optionalRouteOrHttpUrlSchema } from './url.ts'

export const serviceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  description: z.string().trim().min(1, 'Description is required').max(1200),
  icon_name: z.string().trim().min(1, 'Icon name is required').max(60),
  link: optionalRouteOrHttpUrlSchema,
  status: z.enum(['published', 'draft', 'archived']),
  display_order: z.number().int().optional(),
})

export type ServiceFormValues = z.infer<typeof serviceSchema>
