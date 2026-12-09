const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function extractExpectedHost(request: Request): string | null {
  const rawHost = request.headers.get('host') || request.headers.get('x-forwarded-host')
  if (!rawHost) return null
  return rawHost.split(',')[0].trim().toLowerCase() || null
}

/**
 * Same-origin CSRF verification for state-changing API routes.
 * - Rejects cross-site Sec-Fetch-Site headers.
 * - Validates Origin (or Referer fallback) against the request Host.
 * - Fails closed on state-changing requests missing both Origin/Referer and a valid Sec-Fetch-Site.
 */
export function verifySameOriginRequest(
  request: Request
): { ok: true } | { ok: false; error: string } {
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return { ok: false, error: 'Cross-site requests are not permitted' }
  }

  const origin = request.headers.get('origin')
  const referer = request.headers.get('referer')
  const expectedHost = extractExpectedHost(request)

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase()
      if (expectedHost && originHost !== expectedHost) {
        return { ok: false, error: 'Origin mismatch' }
      }
      return { ok: true }
    } catch {
      return { ok: false, error: 'Invalid Origin header' }
    }
  }

  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase()
      if (expectedHost && refererHost !== expectedHost) {
        return { ok: false, error: 'Referer mismatch' }
      }
      return { ok: true }
    } catch {
      return { ok: false, error: 'Invalid Referer header' }
    }
  }

  // On state-changing methods, require explicit same-origin Fetch Metadata when Origin & Referer are absent
  const method = (request.method || 'GET').toUpperCase()
  if (STATE_CHANGING_METHODS.has(method) && fetchSite !== 'same-origin') {
    return { ok: false, error: 'Missing Origin header on state-changing request' }
  }

  return { ok: true }
}
