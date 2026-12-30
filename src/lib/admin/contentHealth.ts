import { RICH_USE_CASES_BY_SLUG, isLegacyRealEstateCopy } from '@/lib/useCasesData'
import {
  deduplicateRepeatedTitle,
  isLegacyVoiceOnlyProcessSteps,
  isPlaceholderGibberish,
  normalizeIndustryTag,
  normalizeIntegrationName,
  normalizeSocialProfileUrl,
  polishAboutSkill,
  polishBrandText,
  POLISHED_PORTFOLIO_UPGRADES,
} from '@/lib/content/polish'
import type { PortfolioMediaFile, UseCaseRecord } from '@/lib/types'

export interface ContentHealthIssue {
  id: string
  area: string
  summary: string
}

export const PERSONA_PREFIX_FIXES: Record<string, string> = {
  'high-ticket offer financing & sales conversion agent':
    'Marcus – High-Ticket Offer Financing & Sales Conversion Agent',
  'security incident intake & risk escalation agent':
    'Daniel – Security Incident Intake & Risk Escalation Agent',
}

export const REAL_ESTATE_TYPO_BLOG_SLUG =
  'algorithmic-advantage-ai-algorithm-real-estate-strategy'

export function rowHasMessyUseCaseFields(row: Partial<UseCaseRecord>): boolean {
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

export interface PortfolioHealthRow {
  id?: string
  slug?: string | null
  title?: string | null
  industry_tag?: string | null
  short_description?: string | null
  case_study_body?: string | null
  cover_image_url?: string | null
  integrations?: string[] | null
  media_files?: PortfolioMediaFile[] | null
}

/**
 * Checks lightweight portfolio fields (everything except `case_study_body`).
 */
export function portfolioNeedsLightweightPolish(row: PortfolioHealthRow): boolean {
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
    (rawTitle.toLowerCase() === normalizedTag.toLowerCase() ||
      /^simple receptionist$/i.test(rawTitle) ||
      /^nurse$/i.test(rawTitle))
  ) {
    return true
  }
  return false
}

/**
 * Full portfolio health check including whether an upgrade-matched row lacks `case_study_body`.
 */
export function portfolioNeedsPolish(row: PortfolioHealthRow): boolean {
  if (portfolioNeedsLightweightPolish(row)) return true
  const preset = POLISHED_PORTFOLIO_UPGRADES.find((u) => u.match(row))
  if (preset && !row.case_study_body?.trim()) {
    return true
  }
  return false
}

/**
 * Returns IDs of portfolio rows that match a curated upgrade preset and passed lightweight checks,
 * so callers can check only those rows for an empty `case_study_body` instead of fetching rich HTML
 * for every portfolio project.
 */
export function getPortfolioBodyCheckCandidateIds(rows: PortfolioHealthRow[]): string[] {
  const ids: string[] = []
  for (const row of rows) {
    if (!row.id) continue
    if (portfolioNeedsLightweightPolish(row)) continue
    if (POLISHED_PORTFOLIO_UPGRADES.some((u) => u.match(row))) {
      ids.push(row.id)
    }
  }
  return ids
}

export interface ContentHealthSnapshot {
  useCases: Partial<UseCaseRecord>[]
  portfolio: PortfolioHealthRow[]
  emptyCaseStudyIds?: Set<string>
  playgroundApps: Array<{ id?: string; title?: string | null }>
  blogs: Array<{
    id?: string
    slug?: string | null
    title?: string | null
    excerpt?: string | null
    content?: string | null
    author?: string | null
    cover_image_url?: string | null
  }>
  hasRealEstateBlogBodyTypo?: boolean
  testimonials: Array<{ id?: string; client_name?: string | null; content?: string | null }>
  settingsRows: Array<{ setting_key: string; setting_value: unknown }>
  processSteps: Array<{
    id?: string
    title?: string | null
    description?: string | null
    display_order?: number | null
  }>
}

export function evaluateMessyLiveContent(snapshot: ContentHealthSnapshot): ContentHealthIssue[] {
  const issues: ContentHealthIssue[] = []

  const messyUseCases = snapshot.useCases.filter((r) => rowHasMessyUseCaseFields(r))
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

  const messyProjects = snapshot.portfolio.filter((r) => {
    if (portfolioNeedsLightweightPolish(r)) return true
    if (r.id && snapshot.emptyCaseStudyIds?.has(r.id)) return true
    if (typeof r.case_study_body === 'string' || r.case_study_body === null) {
      return portfolioNeedsPolish(r)
    }
    return false
  })
  if (messyProjects.length > 0) {
    issues.push({
      id: 'portfolio',
      area: 'Portfolio',
      summary: `${messyProjects.length} portfolio case stud${messyProjects.length === 1 ? 'y needs' : 'ies need'} polished descriptions, case study write-ups, or cover images`,
    })
  }

  const messyAgents = snapshot.playgroundApps.filter((a) => {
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

  const messyBlogs = snapshot.blogs.filter((b) => {
    const slug = (b.slug || '').trim()
    const author = (b.author || '').trim()
    const missingCover = !b.cover_image_url?.trim()
    const badAuthor = !author || /^admin$/i.test(author)
    const wrongYear =
      slug === 'ai-automation-market-trends-2026' && /\b2024\b/.test(b.excerpt || '')
    const badRealEstateTypo =
      slug === REAL_ESTATE_TYPO_BLOG_SLUG &&
      (snapshot.hasRealEstateBlogBodyTypo || /data\/mode lock-in/i.test(b.content || ''))
    return missingCover || badAuthor || wrongYear || badRealEstateTypo
  })
  if (messyBlogs.length > 0) {
    issues.push({
      id: 'blog',
      area: 'Blog',
      summary: `${messyBlogs.length} blog post(s) have "Admin" author, missing cover image, or copy typos`,
    })
  }

  const messyTestimonials = snapshot.testimonials.filter((t) =>
    /\bun-qualified\b/i.test(t.content || '')
  )
  if (messyTestimonials.length > 0) {
    issues.push({
      id: 'testimonials',
      area: 'Testimonials',
      summary: `${messyTestimonials.length} testimonial has a hyphenation typo ("un-qualified")`,
    })
  }

  const aboutVal = snapshot.settingsRows.find((s) => s.setting_key === 'about_content')
    ?.setting_value as { name?: string; bio?: string[]; skills?: string[] } | undefined
  const socialVal = snapshot.settingsRows.find((s) => s.setting_key === 'social_links')
    ?.setting_value as { instagram?: string } | undefined
  const footerVal = snapshot.settingsRows.find((s) => s.setting_key === 'footer_text')
    ?.setting_value as string | undefined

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

  if (isLegacyVoiceOnlyProcessSteps(snapshot.processSteps)) {
    issues.push({
      id: 'process-steps',
      area: 'Process Steps',
      summary:
        'Legacy AI-voice-only process steps can be upgraded to the 5-step systems delivery process',
    })
  }

  return issues
}
