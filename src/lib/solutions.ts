import { sanitizeHref } from '@/lib/url'
import type { ServiceRecord } from '@/lib/types'

export interface SolutionLinkInput
  extends Pick<ServiceRecord, 'id' | 'title' | 'description' | 'icon_name' | 'link'> {
  href?: string
}

const SERVICE_SLUG_HINTS: Array<{ match: RegExp; href: string }> = [
  { match: /language|multilingual|bilingual|global|spanish/i, href: '/use-cases/multi-language' },
  { match: /shopify|e-?commerce|store|fitment|docker|self-?hosted|dokploy|vps/i, href: '/portfolio' },
  { match: /omnichannel|voice|chat|sms|retell|elevenlabs|vapi/i, href: '/playground' },
  { match: /crm|revops|hubspot|salesforce|zoho|pipedrive|gohighlevel/i, href: '/use-cases/crm-integration' },
  { match: /erp|quickbooks|xero|invoic|accounting|finance|insur|mortgage/i, href: '/use-cases/finance' },
  { match: /dashboard|analytic|custom web|next\.?js|mvp|tooling/i, href: '/use-cases/custom-dashboards' },
  { match: /ivr|routing|reception|phone menu|switchboard/i, href: '/use-cases/ivr' },
  { match: /schedul|calendar|appointment|booking/i, href: '/use-cases/scheduling' },
  { match: /sales|outbound|qualif|sdr|lead gen/i, href: '/use-cases/sales' },
  { match: /real estate|property|broker/i, href: '/use-cases/real-estate' },
  { match: /solar|energy/i, href: '/use-cases/solar' },
  { match: /home service|hvac|plumb|dispatch/i, href: '/use-cases/home-services' },
  { match: /consult|agency|legal|intake/i, href: '/use-cases/consulting' },
  { match: /customer support|inbound|helpdesk|ticket|support/i, href: '/use-cases/customer-support' },
]

export function resolveSolutionHref(solution: SolutionLinkInput): string {
  const explicit = solution.href || solution.link
  if (explicit && explicit.trim() && explicit.trim() !== '/use-cases') {
    return sanitizeHref(explicit, '/use-cases')
  }
  const titleOnly = solution.title || ''
  for (const rule of SERVICE_SLUG_HINTS) {
    if (rule.match.test(titleOnly)) {
      return rule.href
    }
  }
  const haystack = `${titleOnly} ${solution.description || ''}`
  for (const rule of SERVICE_SLUG_HINTS) {
    if (rule.match.test(haystack)) {
      return rule.href
    }
  }
  return sanitizeHref(explicit, '/use-cases')
}
