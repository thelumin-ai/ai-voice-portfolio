import { z } from 'zod'
import { optionalHttpUrlSchema, optionalImageUrlSchema } from './url.ts'

export const settingsSchema = z.object({
  contact_email: z.string().trim().email('Invalid email address').max(254).optional().or(z.literal('')),
  footer_text: z.string().trim().max(300).optional(),
  admin_brand_name: z
    .string()
    .trim()
    .max(60, 'Brand name must be 60 characters or fewer')
    .optional()
    .or(z.literal('')),
  admin_brand_subtitle: z
    .string()
    .trim()
    .max(80, 'Subtitle must be 80 characters or fewer')
    .optional()
    .or(z.literal('')),
  admin_logo_url: optionalImageUrlSchema,
  social_links: z.object({
    twitter: optionalHttpUrlSchema,
    linkedin: optionalHttpUrlSchema,
    github: optionalHttpUrlSchema,
    tiktok: optionalHttpUrlSchema,
    instagram: optionalHttpUrlSchema,
    youtube: optionalHttpUrlSchema,
  }),
  profile_image_url: optionalImageUrlSchema,
  consultation_provider: z.enum(['internal', 'upwork', 'fiverr', 'calendly']).optional(),
  consultation_link_upwork: optionalHttpUrlSchema,
  consultation_link_fiverr: optionalHttpUrlSchema,
  consultation_link_calendly: optionalHttpUrlSchema,
  openai_api_key: z.string().max(512).optional().or(z.literal('')),
  anthropic_api_key: z.string().max(512).optional().or(z.literal('')),
  gemini_api_key: z.string().max(512).optional().or(z.literal('')),
  openrouter_api_key: z.string().max(512).optional().or(z.literal('')),
  vapi_public_key: z.string().max(512).optional().or(z.literal('')),
  retell_api_key: z.string().max(512).optional().or(z.literal('')),
  elevenlabs_api_key: z.string().max(512).optional().or(z.literal('')),
})

export type SettingsFormValues = z.infer<typeof settingsSchema>
