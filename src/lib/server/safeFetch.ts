import dns from 'node:dns/promises'
import net from 'node:net'

const MAX_REDIRECTS = 3

function expandIpv6ToGroups(ip: string): number[] | null {
  let addr = ip.toLowerCase()

  // Handle trailing IPv4 dotted-quad (e.g., ::ffff:127.0.0.1 or 64:ff9b::10.0.0.1)
  const lastColon = addr.lastIndexOf(':')
  if (lastColon !== -1 && addr.slice(lastColon + 1).includes('.')) {
    const v4Part = addr.slice(lastColon + 1)
    const octets = v4Part.split('.').map(Number)
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return null
    }
    const hi = ((octets[0] << 8) | octets[1]).toString(16)
    const lo = ((octets[2] << 8) | octets[3]).toString(16)
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`
  }

  const halves = addr.split('::')
  if (halves.length > 2) return null

  const left = halves[0] ? halves[0].split(':').filter(Boolean) : []
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : []

  if (halves.length === 1 && left.length !== 8) return null
  const missing = 8 - (left.length + right.length)
  if (missing < 0) return null

  const full = [...left, ...Array<string>(missing).fill('0'), ...right]
  if (full.length !== 8) return null

  const groups: number[] = []
  for (const g of full) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null
    groups.push(parseInt(g, 16))
  }
  return groups
}

function isPrivateIpv4Octets(a: number, b: number, c: number, d: number): boolean {
  if (
    ![a, b, c, d].every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
  ) {
    return true
  }
  if (a === 0) return true // 0.0.0.0/8
  if (a === 10) return true // 10.0.0.0/8
  if (a === 127) return true // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true // 172.16.0.0/12
  if (a === 192 && b === 168) return true // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true // 100.64.0.0/10 CGNAT
  if (a === 192 && b === 0) return true // 192.0.0.0/24 & 192.0.2.0/24
  if (a === 198 && (b === 18 || b === 19)) return true // 198.18.0.0/15 benchmark
  if (a === 198 && b === 51 && c === 100) return true // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true // TEST-NET-3
  if (a >= 224) return true // multicast & reserved
  return false
}

/**
 * Returns true if an IPv4 or IPv6 address belongs to any loopback, private,
 * link-local, CGNAT, ULA, multicast, NAT64, 6to4, Teredo, documentation, or unspecified range.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0]
  const version = net.isIP(clean)
  if (version === 0) return true

  if (version === 4) {
    const parts = clean.split('.').map(Number)
    if (parts.length !== 4) return true
    return isPrivateIpv4Octets(parts[0], parts[1], parts[2], parts[3])
  }

  const groups = expandIpv6ToGroups(clean)
  if (!groups) return true

  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups

  // Unspecified :: and loopback ::1
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0 && g6 === 0 && (g7 === 0 || g7 === 1)) {
    return true
  }

  // IPv4-mapped ::ffff:0:0/96 (both compressed and full 0:0:0:0:0:ffff:... forms)
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    return isPrivateIpv4Octets(g6 >> 8, g6 & 0xff, g7 >> 8, g7 & 0xff)
  }

  // IPv4-translated / NAT64 well-known prefix 64:ff9b::/96 and local-use 64:ff9b:1::/48
  if (g0 === 0x0064 && g1 === 0xff9b) {
    return true
  }

  // 6to4 2002::/16 (embeds IPv4 in g1:g2)
  if (g0 === 0x2002) {
    return true
  }

  // Teredo 2001:0000::/32
  if (g0 === 0x2001 && g1 === 0x0000) {
    return true
  }

  // Documentation 2001:db8::/32
  if (g0 === 0x2001 && g1 === 0x0db8) {
    return true
  }

  // Discard 100::/64
  if (g0 === 0x0100 && g1 === 0 && g2 === 0 && g3 === 0) {
    return true
  }

  // Unique Local Addresses fc00::/7
  if ((g0 & 0xfe00) === 0xfc00) return true

  // Link-local fe80::/10
  if ((g0 & 0xffc0) === 0xfe80) return true

  // Site-local deprecated fec0::/10
  if ((g0 & 0xffc0) === 0xfec0) return true

  // Multicast ff00::/8
  if ((g0 & 0xff00) === 0xff00) return true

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
  if (parsed.port && parsed.port !== '443') {
    return { ok: false, error: 'Only standard HTTPS port 443 is permitted' }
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
 * SSRF-hardened fetch: verifies HTTPS + port 443 + public DNS on the initial URL
 * and on every redirect hop (manual redirect handling), with strict timeout and
 * streaming response byte cap to prevent chunked memory exhaustion.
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
