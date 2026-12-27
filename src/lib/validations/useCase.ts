import { z } from 'zod'
import { optionalRouteOrHttpUrlSchema } from './url.ts'

const flowStepSchema = z
  .object({
    step: z.string().trim().max(120),
    desc: z.string().trim().max(500),
  })
  .refine((row) => (!row.step && !row.desc) || (row.step.length > 0 && row.desc.length > 0), {
    message: 'Enter both Step Title and Step Description (or remove the empty row)',
  })

const resultRowSchema = z
  .object({
    stat: z.string().trim().max(60),
    label: z.string().trim().max(160),
  })
  .refine((row) => (!row.stat && !row.label) || (row.stat.length > 0 && row.label.length > 0), {
    message: 'Enter both Stat and Label (or remove the empty row)',
  })

const scenarioRowSchema = z
  .object({
    title: z.string().trim().max(140),
    trigger: z.string().trim().max(400),
    action: z.string().trim().max(500),
    outcome: z.string().trim().max(400),
  })
  .refine(
    (row) =>
      (!row.title && !row.trigger && !row.action && !row.outcome) || row.title.length > 0,
    { message: 'Scenario title is required when adding a workflow scenario' }
  )

const dialogueTurnSchema = z
  .object({
    speaker: z.enum(['AI', 'Caller']),
    text: z.string().trim().max(1000),
  })

export const useCaseSchema = z.object({
  industry_slug: z
    .string()
    .trim()
    .transform((s) => s.toLowerCase())
    .pipe(
      z
        .string()
        .min(1, 'Industry slug is required')
        .max(100, 'Industry slug is too long')
        .regex(
          /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
          'Use lowercase letters, numbers, and single hyphens (e.g. dental-clinics)'
        )
    ),
  name: z.string().trim().min(1, 'Industry name is required').max(120),
  headline: z.string().trim().min(1, 'Headline is required').max(240),
  subhead: z.string().trim().min(1, 'Subhead is required').max(600),
  problem: z.string().trim().min(1, 'Problem description is required').max(3000),
  features: z
    .array(z.string().trim().max(300))
    .max(20)
    .transform((rows) => rows.filter(Boolean))
    .optional(),
  flow: z
    .array(flowStepSchema)
    .max(12)
    .transform((rows) => rows.filter((r) => r.step.length > 0 && r.desc.length > 0))
    .optional(),
  results: z
    .array(resultRowSchema)
    .max(8)
    .transform((rows) => rows.filter((r) => r.stat.length > 0 && r.label.length > 0))
    .optional(),
  cover_image_url: optionalRouteOrHttpUrlSchema,
  icon_name: z.string().trim().max(60).optional(),
  voice_agent_url: z
    .string()
    .trim()
    .max(2048)
    .refine(
      (val) => !val || !/^\s*(javascript|data|vbscript|file):/i.test(val),
      { message: 'Voice agent link uses an unsupported protocol' }
    )
    .optional()
    .or(z.literal('')),
  // Extended rich page sections (editable directly from /admin/use-cases/[id])
  category_tag: z.string().trim().max(100).optional().or(z.literal('')),
  accent: z.enum(['blue', 'amber', 'emerald', 'violet', 'cyan', 'rose']).optional(),
  deep_dive_title: z.string().trim().max(240).optional().or(z.literal('')),
  deep_dive_paragraphs: z
    .array(z.string().trim().max(2500))
    .max(8)
    .transform((rows) => rows.filter(Boolean))
    .optional(),
  scenarios: z
    .array(scenarioRowSchema)
    .max(8)
    .transform((rows) =>
      rows.filter((r) => r.title.length > 0 || r.trigger.length > 0 || r.action.length > 0)
    )
    .optional(),
  sample_dialogue_agent: z.string().trim().max(120).optional().or(z.literal('')),
  sample_dialogue_context: z.string().trim().max(300).optional().or(z.literal('')),
  sample_dialogue_turns: z
    .array(dialogueTurnSchema)
    .max(16)
    .transform((rows) => rows.filter((r) => r.text.length > 0))
    .optional(),
  integrations: z
    .array(z.string().trim().max(80))
    .max(20)
    .transform((rows) => rows.filter(Boolean))
    .optional(),
  status: z.enum(['published', 'draft', 'archived']),
  display_order: z.number().int().optional(),
})

export type UseCaseFormValues = z.infer<typeof useCaseSchema>
