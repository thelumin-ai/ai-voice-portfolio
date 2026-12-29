import type { Metadata } from 'next'
import { isSafeHttpUrl } from '../url.ts'

export const DEFAULT_OG_IMAGE = '/opengraph-image'

function resolveSafeOgImage(raw?: string | null): string {
  const trimmed = (raw || '').trim()
  if (!trimmed) return DEFAULT_OG_IMAGE
  if (isSafeHttpUrl(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return trimmed
  }
  return DEFAULT_OG_IMAGE
}

export interface BuildPageMetadataOptions {
  title: string
  description: string
  canonicalPath: string
  keywords?: string | string[] | null
  ogImageUrl?: string | null
  ogType?: 'website' | 'article'
  publishedTime?: string | null
  modifiedTime?: string | null
  authors?: string[]
  noIndex?: boolean
}

export function buildPageMetadata(options: BuildPageMetadataOptions): Metadata {
  const imageUrl = resolveSafeOgImage(options.ogImageUrl)
  const cleanTitle = options.title.trim()
  const cleanDescription = options.description.trim()
  const isArticle = options.ogType === 'article'

  const hasBrandSuffix = /abimbola/i.test(cleanTitle)
  const resolvedOgTitle = hasBrandSuffix ? cleanTitle : `${cleanTitle} | Abimbola.AI`

  return {
    title: hasBrandSuffix ? { absolute: cleanTitle } : cleanTitle,
    description: cleanDescription,
    ...(options.keywords ? { keywords: options.keywords } : {}),
    alternates: { canonical: options.canonicalPath },
    ...(options.noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: isArticle ? 'article' : 'website',
      title: resolvedOgTitle,
      description: cleanDescription,
      url: options.canonicalPath,
      siteName: 'Abimbola.AI — AI Systems Architecture & RevOps',
      ...(isArticle && options.publishedTime ? { publishedTime: options.publishedTime } : {}),
      ...(isArticle && options.modifiedTime ? { modifiedTime: options.modifiedTime } : {}),
      ...(isArticle && options.authors && options.authors.length > 0
        ? { authors: options.authors }
        : {}),
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: resolvedOgTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedOgTitle,
      description: cleanDescription,
      images: [imageUrl],
    },
  }
}
