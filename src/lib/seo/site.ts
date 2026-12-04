import { sanitizeHref } from '../url.ts'

export const DEFAULT_SITE_URL = 'https://abimbola-ai-portfolio.vercel.app'
export const DEFAULT_CONSULTATION_URL =
  'https://www.upwork.com/services/product/development-it-abimbola-1889268991195383021'

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).trim()
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin
    }
  } catch {
    // Fall back to canonical production domain
  }
  return DEFAULT_SITE_URL
}

export function resolveConsultationLink(
  settings?: {
    consultation_provider?: string | null
    consultation_link_upwork?: string | null
    consultation_link_fiverr?: string | null
    consultation_link_calendly?: string | null
  } | null
): string {
  let raw = DEFAULT_CONSULTATION_URL
  if (settings?.consultation_provider === 'fiverr' && settings?.consultation_link_fiverr) {
    raw = settings.consultation_link_fiverr
  } else if (
    settings?.consultation_provider === 'calendly' &&
    settings?.consultation_link_calendly
  ) {
    raw = settings.consultation_link_calendly
  } else if (settings?.consultation_link_upwork) {
    raw = settings.consultation_link_upwork
  }
  return sanitizeHref(raw, '/#consultation')
}
