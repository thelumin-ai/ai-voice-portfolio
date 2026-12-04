import type { Metadata } from 'next'
import { isSafeHttpUrl } from '../url.ts'

export const DEFAULT_OG_IMAGE = '/og-image.png'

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
  noIndex?: boolean
}

export function buildPageMetadata(options: BuildPageMetadataOptions): Metadata {
  const imageUrl = resolveSafeOgImage(options.ogImageUrl)
  const cleanTitle = options.title.trim()
  const cleanDescription = options.description.trim()

  return {
    title: cleanTitle,
    description: cleanDescription,
    ...(options.keywords ? { keywords: options.keywords } : {}),
    alternates: { canonical: options.canonicalPath },
    ...(options.noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: options.ogType || 'website',
      title: cleanTitle,
      description: cleanDescription,
      url: options.canonicalPath,
      siteName: 'Abimbola Akinsanmi - AI Voice Automation Portfolio',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: cleanTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: cleanTitle,
      description: cleanDescription,
      images: [imageUrl],
    },
  }
}
