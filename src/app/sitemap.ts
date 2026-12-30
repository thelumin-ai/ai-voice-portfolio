import { MetadataRoute } from 'next'
import {
  getPublicHiddenUseCaseSlugs,
  getPublicPortfolioProjects,
  getPublicPublishedBlogIndex,
  getPublicPublishedUseCaseSlugs,
} from '@/lib/data/public'
import { RICH_USE_CASES } from '@/lib/useCasesData'
import { buildPortfolioSlug } from '@/lib/slug'
import { SITE_URL } from '@/lib/site-config'

export const revalidate = 3600

const SITE_EPOCH = new Date('2026-03-01T00:00:00.000Z')

function toSafeDate(raw?: string | null): Date {
  if (!raw) return SITE_EPOCH
  const parsed = new Date(raw)
  return Number.isNaN(parsed.getTime()) ? SITE_EPOCH : parsed
}

function maxDate(dates: Array<Date | string | undefined>): Date {
  let latest = SITE_EPOCH
  for (const item of dates) {
    if (!item) continue
    const d = item instanceof Date ? item : toSafeDate(item)
    if (d.getTime() > latest.getTime()) latest = d
  }
  return latest
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL

  const [blogRes, dbUseCases, hiddenSlugs, portfolioProjects] = await Promise.all([
    getPublicPublishedBlogIndex().catch(() => ({ data: [] })),
    getPublicPublishedUseCaseSlugs().catch(() => []),
    getPublicHiddenUseCaseSlugs().catch(() => new Set<string>()),
    getPublicPortfolioProjects({ includeBody: false }).catch(() => []),
  ])

  const posts = Array.isArray(blogRes?.data) ? blogRes.data : []

  const blogPaths: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: toSafeDate(post.updated_at || post.published_at || post.created_at),
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const portfolioPaths: MetadataRoute.Sitemap = portfolioProjects.map((project) => ({
    url: `${baseUrl}/portfolio/${buildPortfolioSlug(project)}`,
    lastModified: toSafeDate(project.updated_at || project.created_at),
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const seenSlugs = new Set<string>()
  const useCasePaths: MetadataRoute.Sitemap = []

  for (const uc of dbUseCases) {
    const slug = uc.industry_slug?.trim()
    if (!slug || seenSlugs.has(slug)) continue
    seenSlugs.add(slug)
    useCasePaths.push({
      url: `${baseUrl}/use-cases/${slug}`,
      lastModified: toSafeDate(uc.updated_at || uc.created_at),
      changeFrequency: 'weekly',
      priority: 0.75,
    })
  }

  for (const preset of RICH_USE_CASES) {
    if (!seenSlugs.has(preset.industry_slug) && !hiddenSlugs.has(preset.industry_slug)) {
      seenSlugs.add(preset.industry_slug)
      useCasePaths.push({
        url: `${baseUrl}/use-cases/${preset.industry_slug}`,
        lastModified: SITE_EPOCH,
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    }
  }

  const latestBlogDate = maxDate(blogPaths.map((p) => p.lastModified))
  const latestPortfolioDate = maxDate(portfolioPaths.map((p) => p.lastModified))
  const latestUseCaseDate = maxDate(useCasePaths.map((p) => p.lastModified))
  const latestSiteDate = maxDate([latestBlogDate, latestPortfolioDate, latestUseCaseDate])

  const staticPaths: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: latestSiteDate, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${baseUrl}/about`, lastModified: latestSiteDate, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${baseUrl}/solutions`, lastModified: latestSiteDate, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/use-cases`, lastModified: latestUseCaseDate, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/portfolio`, lastModified: latestPortfolioDate, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/playground`, lastModified: latestSiteDate, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/blog`, lastModified: latestBlogDate, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/privacy`, lastModified: SITE_EPOCH, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: SITE_EPOCH, changeFrequency: 'monthly', priority: 0.3 },
  ]

  return [...staticPaths, ...portfolioPaths, ...blogPaths, ...useCasePaths]
}
