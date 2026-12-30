'use server'

import { requireAdmin } from '@/lib/auth/admin'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { recordAdminAuditLog } from '@/lib/server/logger'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  isMissingColumnError,
} from '@/lib/server/adminMutations'
import {
  CONTENT_SETTING_KEYS,
  defaultSiteContentBundle,
  mergeChromeContent,
  mergeConsultationContent,
  mergeEstimatorContent,
  mergeFaqContent,
  mergeHeroContent,
  mergeLegalContent,
  mergeRoiContent,
  mergeSectionsContent,
  mergeSubPagesContent,
  defaultAboutContent,
  defaultProblemContent,
  type AboutContent,
  type ChromeContent,
  type ConsultationContent,
  type EstimatorContent,
  type FaqContent,
  type HeroContent,
  type HomepageSectionsContent,
  type LegalContent,
  type ProblemContent,
  type RoiCalculatorContent,
  type SiteContentBundle,
  type SubPagesContent,
} from '@/lib/content/defaults'

const heroProofMetricSchema = z.object({
  icon: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1, 'Metric value is required').max(60),
  label: z.string().trim().min(1, 'Metric label is required').max(120),
})

const heroContentSchema = z.object({
  badge: z.string().trim().max(120),
  show_badge: z.boolean().default(false),
  headline: z.string().trim().min(1, 'Headline is required').max(300),
  subtext: z.string().trim().max(1000),
  cta_primary: z.string().trim().max(80),
  cta_secondary: z.string().trim().max(80),
  proof_metrics: z.array(heroProofMetricSchema).max(6).default([]),
})

const aboutContentSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  title: z.string().trim().max(160),
  bio: z.array(z.string().trim().max(2000)).max(10),
  skills: z.array(z.string().trim().max(120)).max(20),
  cta_text: z.string().trim().max(80),
  linkedin_text: z.string().trim().max(80),
})

const problemContentSchema = z.object({
  headline: z.string().trim().min(1, 'Headline is required').max(300),
  description: z.string().trim().max(2000),
  solution_title: z.string().trim().max(200),
  solution_text: z.string().trim().max(2000),
})

const sectionHeadingSchema = z.object({
  title_prefix: z.string().trim().max(120),
  title_highlight: z.string().trim().max(120),
  subtitle: z.string().trim().max(600),
})

const sectionsContentSchema = z.object({
  solutions: sectionHeadingSchema,
  use_cases: sectionHeadingSchema,
  portfolio: sectionHeadingSchema,
  testimonials: sectionHeadingSchema,
  how_it_works: sectionHeadingSchema,
  tech_stack: sectionHeadingSchema,
  latest_insights: sectionHeadingSchema,
})

const estimatorContentSchema = z.object({
  title_prefix: z.string().trim().max(120),
  title_highlight: z.string().trim().max(120),
  subtitle: z.string().trim().max(500),
  use_cases: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1, 'Use case label is required').max(120),
        desc: z.string().trim().max(300),
        base: z.coerce.number().min(0).max(1_000_000),
        icon: z.string().trim().max(60),
      })
    )
    .min(1, 'At least one estimator use case is required')
    .max(12),
  features: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1, 'Feature label is required').max(120),
        desc: z.string().trim().max(300),
        cost: z.coerce.number().min(0).max(500_000),
      })
    )
    .max(20),
  timelines: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1, 'Timeline label is required').max(120),
        multiplier: z.coerce.number().min(0.25).max(5),
        note: z.string().trim().max(120),
      })
    )
    .min(1, 'At least one timeline option is required')
    .max(6),
  proposal_heading: z.string().trim().max(200),
  proposal_subtext: z.string().trim().max(500),
  submit_label: z.string().trim().max(80),
  success_heading: z.string().trim().max(120),
  success_subtext: z.string().trim().max(500),
})

const roiContentSchema = z.object({
  badge: z.string().trim().max(120),
  title_prefix: z.string().trim().max(120),
  title_highlight: z.string().trim().max(120),
  subtitle: z.string().trim().max(600),
  default_calls: z.coerce.number().min(10).max(1000),
  default_tasks: z.coerce.number().min(5).max(500),
  default_wage: z.coerce.number().min(12).max(50),
  working_days: z.coerce.number().min(1).max(31),
  minutes_per_call: z.coerce.number().min(0.5).max(60),
  minutes_per_task: z.coerce.number().min(0.5).max(120),
  human_overhead_pct: z.coerce.number().min(0).max(200),
  voice_cost_per_min: z.coerce.number().min(0).max(10),
  workflow_cost_per_run: z.coerce.number().min(0).max(10),
  overhead_note: z.string().trim().max(240),
  ai_cost_note: z.string().trim().max(240),
  cta_label: z.string().trim().max(120),
  cta_footnote: z.string().trim().max(300),
})

const faqContentSchema = z.object({
  title_prefix: z.string().trim().max(120),
  title_highlight: z.string().trim().max(120),
  subtitle: z.string().trim().max(500),
  items: z
    .array(
      z.object({
        question: z.string().trim().min(1, 'Question is required').max(300),
        answer: z.string().trim().min(1, 'Answer is required').max(2000),
      })
    )
    .max(25),
})

const consultationContentSchema = z.object({
  headline: z.string().trim().min(1, 'Headline is required').max(240),
  subtext: z.string().trim().max(800),
  submit_label: z.string().trim().min(1, 'Button label is required').max(80),
  success_title: z.string().trim().max(120),
  success_message: z.string().trim().max(500),
  message_placeholder: z.string().trim().max(300),
})

const safeNavHrefSchema = z
  .string()
  .trim()
  .min(1, 'Link URL is required')
  .max(300)
  .refine(
    (val) =>
      val.startsWith('/') ||
      val.startsWith('#') ||
      /^https?:\/\//i.test(val) ||
      /^mailto:/i.test(val),
    'Link must start with /, #, https://, or mailto:'
  )

const navLinkSchema = z.object({
  label: z.string().trim().min(1, 'Link label is required').max(80),
  href: safeNavHrefSchema,
})

const chromeContentSchema = z.object({
  navbar_cta_label: z.string().trim().min(1, 'Navbar CTA label is required').max(60),
  nav_links: z.array(navLinkSchema).min(1, 'At least one nav link is required').max(10),
  footer_tagline: z.string().trim().max(400),
  footer_solutions_heading: z.string().trim().max(80),
  footer_solutions_links: z.array(navLinkSchema).max(10),
  footer_explore_heading: z.string().trim().max(80),
  footer_explore_links: z.array(navLinkSchema).max(10),
  footer_cta_heading: z.string().trim().max(80),
  footer_cta_subtext: z.string().trim().max(240),
  footer_cta_label: z.string().trim().max(80),
  chatbot_title: z.string().trim().max(80).default('AI Automation Assistant'),
  chatbot_subtitle: z.string().trim().max(120).default('Voice & Workflow Engineering'),
  chatbot_welcome_message: z.string().trim().min(1, 'Welcome message is required').max(1000),
  chatbot_quick_replies: z
    .array(
      z.object({
        text: z.string().trim().min(1, 'Quick reply text is required').max(140),
        type: z.enum(['tech', 'crm', 'voice', 'lead']),
      })
    )
    .max(8),
})

const subPagesContentSchema = z.object({
  blog_title_prefix: z.string().trim().max(120),
  blog_title_highlight: z.string().trim().max(120),
  blog_subtitle: z.string().trim().max(500),
  blog_author_bio: z.string().trim().max(600),
  blog_cta_heading: z.string().trim().max(200),
  blog_cta_subtext: z.string().trim().max(500),
  blog_cta_button: z.string().trim().max(80),
  blog_sidebar_title: z.string().trim().max(80),
  blog_sidebar_text: z.string().trim().max(300),
  portfolio_title_prefix: z.string().trim().max(120),
  portfolio_title_highlight: z.string().trim().max(120),
  portfolio_subtitle: z.string().trim().max(500),
  portfolio_cta_heading: z.string().trim().max(200),
  portfolio_cta_subtext: z.string().trim().max(500),
  portfolio_cta_button: z.string().trim().max(80),
  playground_title_prefix: z.string().trim().max(120),
  playground_title_highlight: z.string().trim().max(120),
  playground_subtitle: z.string().trim().max(500),
  playground_latency_label: z.string().trim().max(60),
  playground_security_label: z.string().trim().max(100),
  playground_cta_heading: z.string().trim().max(200),
  playground_cta_subtext: z.string().trim().max(500),
  playground_cta_button: z.string().trim().max(80),
  playground_popup_title: z.string().trim().max(120),
  playground_popup_text: z.string().trim().max(400),
  playground_popup_button: z.string().trim().max(80),
  use_cases_title_prefix: z.string().trim().max(120),
  use_cases_title_highlight: z.string().trim().max(120),
  use_cases_subtitle: z.string().trim().max(600),
})

const legalContentSchema = z.object({
  privacy_badge: z.string().trim().max(140),
  privacy_title: z.string().trim().min(1, 'Privacy title is required').max(120),
  privacy_last_updated: z.string().trim().max(80),
  privacy_body: z.string().max(100_000),
  terms_title: z.string().trim().min(1, 'Terms title is required').max(120),
  terms_last_updated: z.string().trim().max(80),
  terms_body: z.string().max(100_000),
})

async function saveContentKey<T>(
  settingKey: (typeof CONTENT_SETTING_KEYS)[number],
  auditAction: string,
  schema: z.ZodType<T>,
  content: T,
  extraPaths: string[] = []
) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = schema.safeParse(content)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || `Invalid ${settingKey}` }
  }

  let res = await auth.supabase
    .from('site_settings')
    .upsert(
      {
        setting_key: settingKey,
        setting_value: parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_key' }
    )
    .select('setting_key')

  if (res.error && isMissingColumnError(res.error.message, 'updated_at')) {
    res = await auth.supabase
      .from('site_settings')
      .upsert(
        {
          setting_key: settingKey,
          setting_value: parsed.data,
        },
        { onConflict: 'setting_key' }
      )
      .select('setting_key')
  }

  if (res.error) {
    console.error(`Error updating ${settingKey}:`, res.error)
    return {
      error: formatMutationError(`Failed to save ${settingKey.replace(/_/g, ' ')}`, res.error),
    }
  }

  if (!res.data || res.data.length === 0) {
    return { error: buildNoRowsAffectedError(`Saving ${settingKey.replace(/_/g, ' ')}`) }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: auditAction,
    resourceType: 'site_settings',
    resourceId: settingKey,
  })

  invalidatePublicTags(CACHE_TAGS.content, CACHE_TAGS.siteSettings)
  revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath('/admin/content')
  for (const p of extraPaths) {
    revalidatePath(p)
  }
  return { success: true }
}

export async function getAdminContentSettings(): Promise<
  SiteContentBundle & { error?: string }
> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return {
      ...defaultSiteContentBundle,
      error: 'Unauthorized',
    }
  }

  const { data, error } = await auth.supabase
    .from('site_settings')
    .select('setting_key, setting_value')
    .in('setting_key', [...CONTENT_SETTING_KEYS])

  if (error) {
    console.error('Error fetching admin content settings:', error)
    return {
      ...defaultSiteContentBundle,
      error: 'Failed to fetch content settings',
    }
  }

  const result: SiteContentBundle = {
    hero: defaultSiteContentBundle.hero,
    about: defaultAboutContent,
    problem: defaultProblemContent,
    sections: defaultSiteContentBundle.sections,
    estimator: defaultSiteContentBundle.estimator,
    roi: defaultSiteContentBundle.roi,
    faq: defaultSiteContentBundle.faq,
    consultation: defaultSiteContentBundle.consultation,
    chrome: defaultSiteContentBundle.chrome,
    pages: defaultSiteContentBundle.pages,
    legal: defaultSiteContentBundle.legal,
  }

  data?.forEach((row) => {
    const val = row.setting_value
    if (!val || typeof val !== 'object') return
    switch (row.setting_key) {
      case 'hero_content':
        result.hero = mergeHeroContent(val)
        break
      case 'about_content':
        result.about = { ...defaultAboutContent, ...(val as Partial<AboutContent>) }
        break
      case 'problem_content':
        result.problem = { ...defaultProblemContent, ...(val as Partial<ProblemContent>) }
        break
      case 'sections_content':
        result.sections = mergeSectionsContent(val)
        break
      case 'estimator_content':
        result.estimator = mergeEstimatorContent(val)
        break
      case 'roi_content':
        result.roi = mergeRoiContent(val)
        break
      case 'faq_content':
        result.faq = mergeFaqContent(val)
        break
      case 'consultation_content':
        result.consultation = mergeConsultationContent(val)
        break
      case 'chrome_content':
        result.chrome = mergeChromeContent(val)
        break
      case 'pages_content':
        result.pages = mergeSubPagesContent(val)
        break
      case 'legal_content':
        result.legal = mergeLegalContent(val)
        break
    }
  })

  return result
}

export async function updateHeroContent(content: HeroContent) {
  return saveContentKey('hero_content', 'content.update_hero', heroContentSchema, content)
}

export async function updateAboutContent(content: AboutContent) {
  return saveContentKey('about_content', 'content.update_about', aboutContentSchema, content, [
    '/about',
    '/privacy',
    '/terms',
  ])
}

export async function updateProblemContent(content: ProblemContent) {
  return saveContentKey('problem_content', 'content.update_problem', problemContentSchema, content)
}

export async function updateSectionsContent(content: HomepageSectionsContent) {
  return saveContentKey(
    'sections_content',
    'content.update_sections',
    sectionsContentSchema,
    content,
    ['/solutions']
  )
}

export async function updateEstimatorContent(content: EstimatorContent) {
  return saveContentKey(
    'estimator_content',
    'content.update_estimator',
    estimatorContentSchema,
    content
  )
}

export async function updateRoiContent(content: RoiCalculatorContent) {
  return saveContentKey('roi_content', 'content.update_roi', roiContentSchema, content)
}

export async function updateFaqContent(content: FaqContent) {
  return saveContentKey('faq_content', 'content.update_faq', faqContentSchema, content)
}

export async function updateConsultationContent(content: ConsultationContent) {
  return saveContentKey(
    'consultation_content',
    'content.update_consultation',
    consultationContentSchema,
    content
  )
}

export async function updateChromeContent(content: ChromeContent) {
  return saveContentKey('chrome_content', 'content.update_chrome', chromeContentSchema, content, [
    '/about',
    '/solutions',
    '/blog',
    '/portfolio',
    '/playground',
    '/use-cases',
    '/privacy',
    '/terms',
  ])
}

export async function updateSubPagesContent(content: SubPagesContent) {
  return saveContentKey('pages_content', 'content.update_pages', subPagesContentSchema, content, [
    '/blog',
    '/portfolio',
    '/playground',
    '/use-cases',
  ])
}

export async function updateLegalContent(content: LegalContent) {
  return saveContentKey('legal_content', 'content.update_legal', legalContentSchema, content, [
    '/privacy',
    '/terms',
  ])
}
