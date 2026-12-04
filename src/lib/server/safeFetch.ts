import dns from 'node:dns/promises'
import net from 'node:net'

const MAX_REDIRECTS = 3

/**
 * Returns true if an IPv4 or IPv6 address belongs to any loopback, private,
 * link-local, CGNAT, ULA, multicast, or unspecified range.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0]
  const version = net.isIP(clean)
  if (version === 0) return true

  if (version === 4) {
    const parts = clean.split('.').map(Number)
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true
    }
    const [a, b] = parts
    if (a === 0) return true // 0.0.0.0/8
    if (a === 10) return true // 10.0.0.0/8
    if (a === 127) return true // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true // 172.16.0.0/12
    if (a === 192 && b === 168) return true // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true // 100.64.0.0/10 CGNAT
    if (a === 192 && b === 0) return true // 192.0.0.0/24 & 192.0.2.0/24
    if (a === 198 && (b === 18 || b === 19)) return true // 198.18.0.0/15 benchmark
    if (a >= 224) return true // multicast & reserved
    return false
  }

  // IPv6
  if (clean === '::' || clean === '::1') return true
  if (clean.startsWith('::ffff:')) {
    const mappedV4 = clean.slice('::ffff:'.length)
    return isPrivateOrReservedIp(mappedV4)
  }
  if (clean.startsWith('fc') || clean.startsWith('fd')) return true // fc00::/7 ULA
  if (/^fe[89ab][0-9a-f]:/i.test(clean) || clean.startsWith('fe80:')) return true // fe80::/10 link-local
  if (clean.startsWith('ff')) return true // ff00::/8 multicast
  return false
}

export async function assertSafePublicHttpsUrl(
  rawUrl: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { ok: false, error: 'URL is required' }
  }

  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    return { ok: false, error: 'Invalid URL format' }
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only https:// URLs are permitted' }
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URLs must not embed credentials' }
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost') ||
    hostname === 'metadata.google.internal'
  ) {
    return { ok: false, error: 'Local or internal hostnames are not permitted' }
  }

  // Direct IP literal check
  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      return { ok: false, error: 'Private or reserved IP addresses are not permitted' }
    }
    return { ok: true, url: parsed.toString() }
  }

  // Resolve DNS records and verify every target IP is public
  try {
    const records = await dns.lookup(hostname, { all: true })
    if (!records || records.length === 0) {
      return { ok: false, error: 'Hostname could not be resolved' }
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return { ok: false, error: 'Hostname resolves to a private or reserved IP address' }
      }
    }
  } catch {
    return { ok: false, error: 'Hostname DNS resolution failed' }
  }

  return { ok: true, url: parsed.toString() }
}

/**
 * SSRF-hardened fetch: verifies HTTPS + public DNS on the initial URL and on
 * every redirect hop (manual redirect handling), with strict timeout and
 * optional streaming response byte cap to prevent chunked memory exhaustion.
 */
export async function safeFetchPublicHttps(
  rawUrl: string,
  options: {
    method?: string
    headers?: Record<string, string>
    body?: string
    timeoutMs?: number
    maxBytes?: number
    allowRedirects?: boolean
  } = {}
): Promise<{ response: Response; text: string; finalUrl: string }> {
  const method = (options.method || 'GET').toUpperCase()
  const allowRedirects = options.allowRedirects ?? method === 'GET'
  const timeoutMs = options.timeoutMs ?? 6000
  const maxBytes = options.maxBytes ?? 1_500_000
  let currentUrl = rawUrl

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const check = await assertSafePublicHttpsUrl(currentUrl)
    if (!check.ok) {
      throw new Error(check.error)
    }

    const response = await fetch(check.url, {
      method,
      headers: options.headers,
      body: options.body,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (response.status >= 300 && response.status < 400) {
      if (!allowRedirects) {
        throw new Error(`Redirects are not permitted (received HTTP ${response.status})`)
      }
      const location = response.headers.get('location')
      if (!location) {
        throw new Error('Upstream redirect missing Location header')
      }
      if (hop === MAX_REDIRECTS) {
        throw new Error('Too many redirects')
      }
      currentUrl = new URL(location, check.url).toString()
      continue
    }

    // Stream body with hard byte cap (prevents chunked transfer memory DoS)
    const contentLength = Number(response.headers.get('content-length') || '0')
    if (contentLength > maxBytes) {
      throw new Error('Upstream response exceeds maximum allowed size')
    }

    if (!response.body) {
      return { response, text: '', finalUrl: check.url }
    }

    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let totalBytes = 0

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (!value) continue
        totalBytes += value.byteLength
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => {})
          throw new Error('Upstream response exceeded maximum allowed size')
        }
        chunks.push(value)
      }
    } finally {
      reader.releaseLock()
    }

    const merged = new Uint8Array(totalBytes)
    let offset = 0
    for (const chunk of chunks) {
      merged.set(chunk, offset)
      offset += chunk.byteLength
    }

    const text = new TextDecoder('utf-8', { fatal: false }).decode(merged)
    return { response, text, finalUrl: check.url }
  }

  throw new Error('Exceeded maximum redirect limit')
}
