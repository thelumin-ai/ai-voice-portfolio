import { MetadataRoute } from 'next'
import { getPublishedBlogIndex } from '@/app/admin/(protected)/blog/actions'
import {
  getHiddenUseCaseSlugs,
  getPublishedUseCaseSlugs,
} from '@/app/admin/(protected)/use-cases/actions'
import { RICH_USE_CASES } from '@/lib/useCasesData'
import { getSiteUrl } from '@/lib/seo/site'

export const revalidate = 3600

const SITE_EPOCH = new Date('2026-03-01T00:00:00.000Z')

function toSafeDate(raw?: string | null): Date {
  if (!raw) return SITE_EPOCH
  const parsed = new Date(raw)
  return Number.isNaN(parsed.getTime()) ? SITE_EPOCH : parsed
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl()

  const [blogRes, dbUseCases, hiddenSlugs] = await Promise.all([
    getPublishedBlogIndex().catch(() => ({ data: [] as Array<{ slug: string; published_at?: string | null; created_at?: string | null }> })),
    getPublishedUseCaseSlugs().catch(() => []),
    getHiddenUseCaseSlugs().catch(() => new Set<string>()),
  ])

  const posts = Array.isArray(blogRes?.data) ? blogRes.data : []

  const blogPaths: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: toSafeDate(post.published_at || post.created_at),
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const latestBlogDate =
    blogPaths.length > 0 && blogPaths[0].lastModified instanceof Date
      ? blogPaths[0].lastModified
      : SITE_EPOCH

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
      priority: 0.7,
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

  const staticPaths: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: latestBlogDate, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${baseUrl}/portfolio`, lastModified: SITE_EPOCH, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/playground`, lastModified: SITE_EPOCH, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/use-cases`, lastModified: SITE_EPOCH, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/blog`, lastModified: latestBlogDate, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/privacy`, lastModified: SITE_EPOCH, changeFrequency: 'monthly', priority: 0.3 },
  ]

  return [...staticPaths, ...blogPaths, ...useCasePaths]
}
