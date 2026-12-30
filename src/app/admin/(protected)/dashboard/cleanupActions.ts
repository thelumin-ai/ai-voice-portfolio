'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/admin'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { RICH_USE_CASES_BY_SLUG, isLegacyRealEstateCopy } from '@/lib/useCasesData'
import { DEFAULT_PROCESS_STEPS_SEED } from '@/lib/content/defaults'
import {
  deduplicateRepeatedTitle,
  getFallbackBlogCover,
  isLegacyVoiceOnlyProcessStep,
  isLegacyVoiceOnlyProcessSteps,
  isPlaceholderGibberish,
  normalizeIndustryTag,
  normalizeIntegrationName,
  normalizeSocialProfileUrl,
  polishAboutSkill,
  polishBrandText,
  polishFooterCopyright,
  POLISHED_PORTFOLIO_UPGRADES,
} from '@/lib/content/polish'
import type { PortfolioMediaFile, UseCaseRecord } from '@/lib/types'

type SupabaseLike = NonNullable<Awaited<ReturnType<typeof requireAdmin>>['supabase']>

export interface ContentHealthIssue {
  id: string
  area: string
  summary: string
}

const PERSONA_PREFIX_FIXES: Record<string, string> = {
  'high-ticket offer financing & sales conversion agent':
    'Marcus – High-Ticket Offer Financing & Sales Conversion Agent',
  'security incident intake & risk escalation agent':
    'Daniel – Security Incident Intake & Risk Escalation Agent',
}

function rowHasMessyUseCaseFields(row: Partial<UseCaseRecord>): boolean {
  const preset = row.industry_slug ? RICH_USE_CASES_BY_SLUG[row.industry_slug] : undefined
  if (!preset) return false
  if (
    row.industry_slug === 'real-estate' &&
    (isLegacyRealEstateCopy(row.problem) ||
      isLegacyRealEstateCopy(row.headline) ||
      (Array.isArray(row.features) && row.features.some((f) => isLegacyRealEstateCopy(f))) ||
      (Array.isArray(row.results) &&
        row.results.some((r) => isLegacyRealEstateCopy(r?.label) || r?.stat === '300%' || r?.stat === '21x')))
  ) {
    return true
  }
  if (
    isPlaceholderGibberish(row.headline) ||
    isPlaceholderGibberish(row.subhead) ||
    isPlaceholderGibberish(row.problem) ||
    isPlaceholderGibberish(row.name)
  ) {
    return true
  }
  if (
    row.name &&
    row.name.trim().toLowerCase() === preset.name.toLowerCase() &&
    row.name.trim() !== preset.name
  ) {
    return true
  }
  if (
    Array.isArray(row.features) &&
    row.features.some((f) => typeof f === 'string' && isPlaceholderGibberish(f))
  ) {
    return true
  }
  if (
    Array.isArray(row.flow) &&
    row.flow.some((s) => isPlaceholderGibberish(s?.step) || isPlaceholderGibberish(s?.desc))
  ) {
    return true
  }
  if (
    Array.isArray(row.results) &&
    row.results.some((r) => isPlaceholderGibberish(r?.stat) || isPlaceholderGibberish(r?.label))
  ) {
    return true
  }
  return false
}

function portfolioNeedsPolish(row: {
  slug?: string | null
  title?: string | null
  industry_tag?: string | null
  short_description?: string | null
  case_study_body?: string | null
  cover_image_url?: string | null
  integrations?: string[] | null
  media_files?: PortfolioMediaFile[] | null
}): boolean {
  const rawTitle = (row.title || '').trim()
  const rawDesc = (row.short_description || '').trim()
  const rawTag = (row.industry_tag || '').trim()
  const normalizedTag = normalizeIndustryTag(rawTag)

  if (!rawDesc || isPlaceholderGibberish(rawDesc) || rawDesc.toLowerCase() === rawTitle.toLowerCase()) {
    return true
  }
  if (rawDesc.length > 420 && /Key Features|Business Value/i.test(rawDesc)) {
    return true
  }
  if (rawTag && rawTag !== normalizedTag) {
    return true
  }
  if (!row.cover_image_url?.trim()) {
    return true
  }
  if (
    Array.isArray(row.integrations) &&
    row.integrations.some((i) => normalizeIntegrationName(i) !== i.trim())
  ) {
    return true
  }
  if (
    Array.isArray(row.media_files) &&
    row.media_files.some((f) => f?.name && /^recording\s*\(\d+\)\.wav$/i.test(f.name.trim()))
  ) {
    return true
  }
  const preset = POLISHED_PORTFOLIO_UPGRADES.find((u) => u.match(row))
  if (
    preset &&
    (!row.case_study_body?.trim() ||
      rawTitle.toLowerCase() === normalizedTag.toLowerCase() ||
      /^simple receptionist$/i.test(rawTitle) ||
      /^nurse$/i.test(rawTitle))
  ) {
    return true
  }
  return false
}

export async function detectMessyLiveContent(
  supabase: SupabaseLike
): Promise<ContentHealthIssue[]> {
  const issues: ContentHealthIssue[] = []

  try {
    const [useCasesRes, portfolioRes, playgroundRes, blogsRes, testimonialsRes, settingsRes, processStepsRes] =
      await Promise.all([
        supabase
          .from('use_cases')
          .select('id, industry_slug, name, headline, subhead, problem, features, flow, results'),
        supabase
          .from('portfolio_projects')
          .select(
            'id, slug, title, industry_tag, short_description, case_study_body, cover_image_url, integrations, media_files'
          ),
        supabase.from('playground_apps').select('id, title'),
        supabase.from('blog_posts').select('id, slug, title, excerpt, content, author, cover_image_url'),
        supabase.from('testimonials').select('id, client_name, content'),
        supabase
          .from('site_settings')
          .select('setting_key, setting_value')
          .in('setting_key', ['about_content', 'social_links', 'footer_text']),
        supabase
          .from('process_steps')
          .select('id, title, description, display_order')
          .order('display_order', { ascending: true }),
      ])

    const messyUseCases = (useCasesRes.data || []).filter((r) =>
      rowHasMessyUseCaseFields(r as Partial<UseCaseRecord>)
    )
    if (messyUseCases.length > 0) {
      const names = messyUseCases
        .map((r) => (r.industry_slug === 'real-estate' ? 'Real Estate' : r.name || r.industry_slug))
        .join(', ')
      issues.push({
        id: 'use-cases',
        area: 'Use Cases',
        summary: `${messyUseCases.length} use case page(s) (${names}) contain placeholder/test copy`,
      })
    }

    const messyProjects = (portfolioRes.data || []).filter((r) => portfolioNeedsPolish(r))
    if (messyProjects.length > 0) {
      issues.push({
        id: 'portfolio',
        area: 'Portfolio',
        summary: `${messyProjects.length} portfolio case stud${messyProjects.length === 1 ? 'y needs' : 'ies need'} polished descriptions, case study write-ups, or cover images`,
      })
    }

    const messyAgents = (playgroundRes.data || []).filter((a) => {
      const t = (a.title || '').trim()
      return deduplicateRepeatedTitle(t) !== t || Boolean(PERSONA_PREFIX_FIXES[t.toLowerCase()])
    })
    if (messyAgents.length > 0) {
      issues.push({
        id: 'playground',
        area: 'Voice Playground',
        summary: `${messyAgents.length} playground agent title(s) have duplicated or inconsistent naming`,
      })
    }

    const messyBlogs = (blogsRes.data || []).filter((b) => {
      const slug = (b.slug || '').trim()
      const author = (b.author || '').trim()
      const missingCover = !b.cover_image_url?.trim()
      const badAuthor = !author || /^admin$/i.test(author)
      const wrongYear = slug === 'ai-automation-market-trends-2026' && /\b2024\b/.test(b.excerpt || '')
      const badRealEstateTypo =
        slug === 'algorithmic-advantage-ai-algorithm-real-estate-strategy' &&
        /data\/mode lock-in/i.test(b.content || '')
      return missingCover || badAuthor || wrongYear || badRealEstateTypo
    })
    if (messyBlogs.length > 0) {
      issues.push({
        id: 'blog',
        area: 'Blog',
        summary: `${messyBlogs.length} blog post(s) have "Admin" author, missing cover image, or copy typos`,
      })
    }

    const messyTestimonials = (testimonialsRes.data || []).filter((t) =>
      /\bun-qualified\b/i.test(t.content || '')
    )
    if (messyTestimonials.length > 0) {
      issues.push({
        id: 'testimonials',
        area: 'Testimonials',
        summary: `${messyTestimonials.length} testimonial has a hyphenation typo ("un-qualified")`,
      })
    }

    const settingsList = settingsRes.data || []
    const aboutVal = settingsList.find((s) => s.setting_key === 'about_content')?.setting_value as
      | { name?: string; bio?: string[]; skills?: string[] }
      | undefined
    const socialVal = settingsList.find((s) => s.setting_key === 'social_links')?.setting_value as
      | { instagram?: string }
      | undefined
    const footerVal = settingsList.find((s) => s.setting_key === 'footer_text')?.setting_value as
      | string
      | undefined
    const hasAboutIssue = Boolean(
      (aboutVal?.name && polishBrandText(aboutVal.name) !== aboutVal.name) ||
        (Array.isArray(aboutVal?.bio) && aboutVal.bio.some((p) => polishBrandText(p) !== p)) ||
        (Array.isArray(aboutVal?.skills) && aboutVal.skills.some((s) => polishAboutSkill(s) !== s))
    )
    const hasFooterIssue = Boolean(
      typeof footerVal === 'string' && /abimbola\s+portfolio|ai\s+voice\s+portfolio/i.test(footerVal)
    )
    const hasInstaAt = Boolean(
      socialVal?.instagram &&
        normalizeSocialProfileUrl('instagram', socialVal.instagram) !== socialVal.instagram.trim()
    )
    if (hasAboutIssue || hasFooterIssue || hasInstaAt) {
      issues.push({
        id: 'settings',
        area: 'Branding, About & Social',
        summary: [
          hasAboutIssue ? 'Legacy name/typo in About copy or skills' : '',
          hasFooterIssue ? 'Legacy copyright text in footer_text' : '',
          hasInstaAt ? 'Instagram URL has invalid "@" prefix' : '',
        ]
          .filter(Boolean)
          .join(' • '),
      })
    }

    if (isLegacyVoiceOnlyProcessSteps(processStepsRes.data || [])) {
      issues.push({
        id: 'process-steps',
        area: 'Process Steps',
        summary: 'Legacy AI-voice-only process steps can be upgraded to the 5-step systems delivery process',
      })
    }
  } catch (err) {
    console.error('detectMessyLiveContent error:', err)
  }

  return issues
}

export async function polishAllMessyContent(): Promise<{
  success?: boolean
  updatedCount?: number
  details?: string[]
  error?: string
}> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }
  const supabase = auth.supabase
  const details: string[] = []
  let updatedCount = 0

  try {
    // 1. Clean messy Use Cases (e.g. Real Estate keyboard-smash placeholder row)
    const { data: useCases } = await supabase.from('use_cases').select('*')
    for (const row of (useCases || []) as UseCaseRecord[]) {
      if (!row.id || !rowHasMessyUseCaseFields(row)) continue
      const preset = RICH_USE_CASES_BY_SLUG[row.industry_slug]
      if (!preset) continue

      const { error } = await supabase
        .from('use_cases')
        .update({
          name: preset.name,
          headline: preset.headline,
          subhead: preset.subhead,
          problem: preset.problem,
          features: preset.features,
          flow: preset.flow,
          results: preset.results,
          cover_image_url: row.cover_image_url?.trim() || preset.cover_image_url,
          icon_name: row.icon_name?.trim() || preset.icon_name,
        })
        .eq('id', row.id)

      if (!error) {
        updatedCount += 1
        details.push(`Restored polished ${preset.name} use case copy`)
      }
    }

    // 2. Polish messy/incomplete Portfolio Projects
    const { data: projects } = await supabase.from('portfolio_projects').select('*')
    for (const row of projects || []) {
      if (!row.id || !portfolioNeedsPolish(row)) continue
      const preset = POLISHED_PORTFOLIO_UPGRADES.find((u) => u.match(row))
      const rawTitle = (row.title || '').trim()
      const rawDesc = (row.short_description || '').trim()
      const normalizedTag = normalizeIndustryTag(row.industry_tag)

      const cleanedMedia = Array.isArray(row.media_files)
        ? (row.media_files as PortfolioMediaFile[]).map((f) => {
            if (f?.name && /^recording\s*\(\d+\)\.wav$/i.test(f.name.trim())) {
              return { ...f, name: 'AI Receptionist Live Call Sample.wav' }
            }
            return f
          })
        : row.media_files

      const existingIntegrations = Array.isArray(row.integrations)
        ? (row.integrations as string[]).map(normalizeIntegrationName).filter(Boolean)
        : []

      const updatePayload: Record<string, unknown> = {
        industry_tag: preset ? preset.industry_tag : normalizedTag,
        integrations:
          existingIntegrations.length > 0
            ? existingIntegrations
            : preset?.integrations || [],
        media_files: cleanedMedia,
      }

      if (preset) {
        const needsTitle =
          !rawTitle ||
          isPlaceholderGibberish(rawTitle) ||
          rawTitle.toLowerCase() === normalizedTag.toLowerCase() ||
          /^simple receptionist$/i.test(rawTitle) ||
          /^nurse$/i.test(rawTitle)
        if (needsTitle) updatePayload.title = preset.title

        const isMessyDesc =
          !rawDesc ||
          isPlaceholderGibberish(rawDesc) ||
          rawDesc.toLowerCase() === rawTitle.toLowerCase() ||
          (rawDesc.length > 420 && /Key Features|Business Value/i.test(rawDesc))
        if (isMessyDesc) updatePayload.short_description = preset.short_description

        const existingBody = typeof row.case_study_body === 'string' ? row.case_study_body.trim() : ''
        if (!existingBody || isPlaceholderGibberish(existingBody)) {
          updatePayload.case_study_body = preset.case_study_body
        }
        if (!Array.isArray(row.metrics) || row.metrics.length === 0) {
          updatePayload.metrics = preset.metrics
        }
        if (!row.cover_image_url?.trim()) {
          updatePayload.cover_image_url = preset.cover_image_url
        }
      }

      const { error } = await supabase
        .from('portfolio_projects')
        .update(updatePayload)
        .eq('id', row.id)

      if (!error) {
        updatedCount += 1
        details.push(`Polished portfolio case study "${String(updatePayload.title || rawTitle)}"`)
      }
    }

    // 3. Fix duplicated & inconsistent Playground App titles
    const { data: apps } = await supabase.from('playground_apps').select('id, title')
    for (const app of apps || []) {
      const rawTitle = (app.title || '').trim()
      const deduped = deduplicateRepeatedTitle(rawTitle)
      const standardized = PERSONA_PREFIX_FIXES[deduped.toLowerCase()] || deduped
      if (standardized && standardized !== rawTitle) {
        const { error } = await supabase
          .from('playground_apps')
          .update({ title: standardized })
          .eq('id', app.id)
        if (!error) {
          updatedCount += 1
          details.push(`Cleaned playground agent title "${standardized}"`)
        }
      }
    }

    // 4. Fix Blog posts (Admin author, missing covers, 2024->2026 excerpt, Real Estate typo)
    const { data: posts } = await supabase
      .from('blog_posts')
      .select('id, slug, title, excerpt, content, author, cover_image_url')
    for (const post of posts || []) {
      const patch: Record<string, unknown> = {}
      const slug = (post.slug || '').trim()
      const author = (post.author || '').trim()
      if (!author || /^admin$/i.test(author)) {
        patch.author = 'Abimbola Akinsanmi'
      }
      if (!post.cover_image_url?.trim()) {
        patch.cover_image_url = getFallbackBlogCover(slug, post.title)
      }
      if (slug === 'ai-automation-market-trends-2026' && /\b2024\b/.test(post.excerpt || '')) {
        patch.excerpt = (post.excerpt || '').replace(/\b2024\b/g, '2026')
      }
      if (
        slug === 'algorithmic-advantage-ai-algorithm-real-estate-strategy' &&
        typeof post.content === 'string' &&
        /data\/mode lock-in/i.test(post.content)
      ) {
        patch.content = post.content.replace(/unique data\/mode lock-in/gi, 'unique data and moat lock-in')
      }

      if (Object.keys(patch).length > 0) {
        const { error } = await supabase.from('blog_posts').update(patch).eq('id', post.id)
        if (!error) {
          updatedCount += 1
          details.push(`Polished blog post "${post.title}"`)
        }
      }
    }

    // 5. Fix Testimonials hyphenation typo
    const { data: testimonials } = await supabase
      .from('testimonials')
      .select('id, client_name, content')
    for (const t of testimonials || []) {
      if (typeof t.content === 'string' && /\bun-qualified\b/i.test(t.content)) {
        const { error } = await supabase
          .from('testimonials')
          .update({ content: t.content.replace(/\bun-qualified\b/gi, 'unqualified') })
          .eq('id', t.id)
        if (!error) {
          updatedCount += 1
          details.push(`Fixed typo in ${t.client_name}'s testimonial`)
        }
      }
    }

    // 6. Fix site_settings (About name/typo + legacy footer copyright + Instagram @ URL)
    const { data: settingsRows } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', ['about_content', 'social_links', 'footer_text'])

    for (const row of settingsRows || []) {
      if (row.setting_key === 'about_content' && row.setting_value && typeof row.setting_value === 'object') {
        const val = row.setting_value as { name?: string; bio?: string[]; skills?: string[] }
        const next = {
          ...val,
          ...(val.name ? { name: polishBrandText(val.name) } : {}),
          ...(Array.isArray(val.bio) ? { bio: val.bio.map((p) => polishBrandText(p)) } : {}),
          ...(Array.isArray(val.skills) ? { skills: val.skills.map(polishAboutSkill) } : {}),
        }
        if (JSON.stringify(next) !== JSON.stringify(val)) {
          const { error } = await supabase
            .from('site_settings')
            .update({ setting_value: next })
            .eq('setting_key', 'about_content')
          if (!error) {
            updatedCount += 1
            details.push('Cleaned brand name, typos, and timelines in About content')
          }
        }
      }
      if (row.setting_key === 'footer_text' && typeof row.setting_value === 'string') {
        const nextFooter = polishFooterCopyright(row.setting_value)
        if (nextFooter !== row.setting_value) {
          const { error } = await supabase
            .from('site_settings')
            .update({ setting_value: nextFooter })
            .eq('setting_key', 'footer_text')
          if (!error) {
            updatedCount += 1
            details.push('Updated footer copyright to Abimbola.AI — Luminous Automation')
          }
        }
      }
      if (row.setting_key === 'social_links' && row.setting_value && typeof row.setting_value === 'object') {
        const val = row.setting_value as Record<string, string>
        const fixedInsta = normalizeSocialProfileUrl('instagram', val.instagram)
        if (val.instagram && fixedInsta !== val.instagram.trim()) {
          const next = { ...val, instagram: fixedInsta }
          const { error } = await supabase
            .from('site_settings')
            .update({ setting_value: next })
            .eq('setting_key', 'social_links')
          if (!error) {
            updatedCount += 1
            details.push('Fixed Instagram profile link (removed invalid "@" prefix)')
          }
        }
      }
    }

    // 7. Upgrade legacy AI-voice-only process steps to the general 5-step systems process
    const { data: processStepsRows } = await supabase
      .from('process_steps')
      .select('id, title, description, display_order')
      .order('display_order', { ascending: true })

    if (isLegacyVoiceOnlyProcessSteps(processStepsRows || [])) {
      const legacyRows = (processStepsRows || []).filter((r) => isLegacyVoiceOnlyProcessStep(r))
      for (let i = 0; i < legacyRows.length && i < DEFAULT_PROCESS_STEPS_SEED.length; i++) {
        const row = legacyRows[i]
        const nextStep = DEFAULT_PROCESS_STEPS_SEED[i]
        const { error } = await supabase
          .from('process_steps')
          .update({
            title: nextStep.title,
            description: nextStep.description,
            icon_url: nextStep.icon_url,
            status: nextStep.status,
          })
          .eq('id', row.id)
        if (!error) {
          updatedCount += 1
        }
      }
      details.push('Upgraded legacy voice-only process steps to the 5-step systems delivery workflow')
    }

    invalidatePublicTags(
      CACHE_TAGS.useCases,
      CACHE_TAGS.portfolio,
      CACHE_TAGS.playground,
      CACHE_TAGS.blog,
      CACHE_TAGS.testimonials,
      CACHE_TAGS.processSteps,
      CACHE_TAGS.content,
      CACHE_TAGS.siteSettings
    )
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/use-cases')
    revalidatePath('/use-cases/real-estate')
    revalidatePath('/portfolio')
    revalidatePath('/blog')
    revalidatePath('/playground')
    revalidatePath('/admin/dashboard')
    revalidatePath('/admin/use-cases')
    revalidatePath('/admin/portfolio')
    revalidatePath('/admin/blog')
    revalidatePath('/admin/playground')
    revalidatePath('/admin/process-steps')

    return { success: true, updatedCount, details }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to clean up live content' }
  }
}
