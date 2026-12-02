import { z } from 'zod'
import { parseVoiceAgentInput } from '../voiceAgentUrl.ts'

const optionalVoiceEmbedOrUrlSchema = z
  .string()
  .trim()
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
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  icon_name: z.string().trim().max(40).optional().or(z.literal('')),
  embed_url: optionalVoiceEmbedOrUrlSchema,
  status: z.enum(['published', 'draft', 'archived']),
  display_order: z.number().int(),
})

export type PlaygroundAppFormValues = z.infer<typeof playgroundAppSchema>
