/**
 * Lightweight same-origin CSRF verification for cookie-authenticated admin API routes.
 * Rejects cross-site requests based on Sec-Fetch-Site and Origin/Host matching.
 */
export function verifySameOriginRequest(request: Request): { ok: true } | { ok: false; error: string } {
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return { ok: false, error: 'Cross-site requests are not permitted' }
  }

  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  if (origin && host) {
    try {
      const originHost = new URL(origin).host.toLowerCase()
      const expectedHost = host.split(',')[0].trim().toLowerCase()
      if (originHost !== expectedHost) {
        return { ok: false, error: 'Origin mismatch' }
      }
    } catch {
      return { ok: false, error: 'Invalid Origin header' }
    }
  }

  return { ok: true }
}
