import { revalidateTag } from 'next/cache'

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

export function invalidatePublicTags(...tags: PublicCacheTag[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 })
    } catch {
      // Safe no-op outside Next.js request/action context (e.g., unit tests)
    }
  }
}
