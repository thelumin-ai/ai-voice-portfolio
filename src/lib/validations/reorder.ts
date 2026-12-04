import { z } from 'zod'

export const reorderItemSchema = z.object({
  id: z.string().uuid('Invalid item ID'),
  display_order: z.number().int().min(0).max(10000),
})

export const reorderItemsSchema = z
  .array(reorderItemSchema)
  .min(1, 'At least one item is required')
  .max(200, 'Too many items to reorder at once')

export type ReorderItem = z.infer<typeof reorderItemSchema>
