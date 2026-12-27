import { revalidateTag, updateTag } from 'next/cache'

export const CACHE_TAGS = {
  siteSettings: 'public:site-settings',
  content: 'public:content',
  seo: 'public:seo',
  portfolio: 'public:portfolio',
  blog: 'public:blog',
  playground: 'public:playground',
  useCases: 'public:use-cases',
  services: 'public:services',
  testimonials: 'public:testimonials',
  processSteps: 'public:process-steps',
  techStack: 'public:tech-stack',
} as const

export type PublicCacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS]

/**
 * Immediately expires public cache tags so admin writes reflect live on the very next read.
 * Prefers Next.js 16's `updateTag()` inside Server Actions (read-your-own-writes),
 * falling back to `revalidateTag(tag, { expire: 0 })` in Route Handlers and safe no-op in tests.
 */
export function invalidatePublicTags(...tags: PublicCacheTag[]): void {
  const uniqueTags = Array.from(new Set(tags))
  for (const tag of uniqueTags) {
    try {
      updateTag(tag)
    } catch {
      try {
        revalidateTag(tag, { expire: 0 })
      } catch {
        // Safe no-op outside Next.js request/action context (e.g., unit tests)
      }
    }
  }
}
