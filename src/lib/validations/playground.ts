import { z } from 'zod'
import { parseVoiceAgentInput } from '../voiceAgentUrl.ts'

const optionalVoiceEmbedOrUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (val) => {
      if (!val) return true
      const lower = val.toLowerCase()
      if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
        return false
      }
      const parsed = parseVoiceAgentInput(val)
      return parsed.platform !== 'none'
    },
    {
      message:
        'Enter a valid ElevenLabs / Vapi / Retell link, embed snippet, Agent ID, or https:// URL',
    }
  )
  .optional()
  .or(z.literal(''))

export const playgroundAppSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, 'Title is required').max(120),
  description: z.string().trim().min(1, 'Description is required').max(1000),
  category: z.string().trim().min(1, 'Category is required').max(80),
  icon_name: z.string().trim().max(40).optional().or(z.literal('')),
  embed_url: optionalVoiceEmbedOrUrlSchema,
  status: z.enum(['published', 'draft', 'archived']),
  display_order: z.number().int(),
})

export type PlaygroundAppFormValues = z.infer<typeof playgroundAppSchema>
