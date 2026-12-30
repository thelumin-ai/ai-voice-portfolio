import { sanitizeHref } from '../url.ts'
import { SITE_URL } from '../site-config.ts'

export const DEFAULT_SITE_URL = SITE_URL
export const DEFAULT_CONSULTATION_URL = '/#consultation'
export const DEFAULT_UPWORK_URL =
  'https://www.upwork.com/services/product/development-it-abimbola-1889268991195383021'

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || SITE_URL).trim().replace(/\/$/, '')
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin
    }
  } catch {
    // Fall back to canonical SITE_URL
  }
  return SITE_URL
}

/**
 * Resolves the primary consultation CTA target from CMS site_settings.
 * Defaults to on-site `/#consultation` so warm leads stay inside your own funnel
 * unless you explicitly select Calendly, Upwork, or Fiverr in Admin -> Settings.
 */
export function resolveConsultationLink(
  settings?: {
    consultation_provider?: string | null
    consultation_link_upwork?: string | null
    consultation_link_fiverr?: string | null
    consultation_link_calendly?: string | null
  } | null
): string {
  const provider = settings?.consultation_provider
  if (provider === 'internal') {
    return '/#consultation'
  }
  if (provider === 'calendly' && settings?.consultation_link_calendly?.trim()) {
    return sanitizeHref(settings.consultation_link_calendly, '/#consultation')
  }
  if (provider === 'upwork' && settings?.consultation_link_upwork?.trim()) {
    return sanitizeHref(settings.consultation_link_upwork, '/#consultation')
  }
  if (provider === 'fiverr' && settings?.consultation_link_fiverr?.trim()) {
    return sanitizeHref(settings.consultation_link_fiverr, '/#consultation')
  }
  return '/#consultation'
}

/**
 * Resolves an optional external marketplace/booking link (e.g. Upwork/Calendly)
 * for secondary trust CTAs alongside the on-site consultation form.
 */
export function resolveSecondaryExternalLink(
  settings?: {
    consultation_link_upwork?: string | null
    consultation_link_fiverr?: string | null
    consultation_link_calendly?: string | null
  } | null
): { label: string; href: string } | null {
  if (settings?.consultation_link_calendly?.trim()) {
    return {
      label: 'Book on Calendly',
      href: sanitizeHref(settings.consultation_link_calendly, DEFAULT_UPWORK_URL),
    }
  }
  if (settings?.consultation_link_upwork?.trim()) {
    return {
      label: 'Hire on Upwork',
      href: sanitizeHref(settings.consultation_link_upwork, DEFAULT_UPWORK_URL),
    }
  }
  if (settings?.consultation_link_fiverr?.trim()) {
    return {
      label: 'Book on Fiverr',
      href: sanitizeHref(settings.consultation_link_fiverr, DEFAULT_UPWORK_URL),
    }
  }
  return { label: 'Hire on Upwork', href: DEFAULT_UPWORK_URL }
}
