import test from 'node:test'
import assert from 'node:assert/strict'
import { CURATED_ICON_CHOICES, normalizeLucideIconName } from '../src/lib/icons.ts'
import { sanitizeRichHtml } from '../src/lib/sanitizeHtml.ts'
import { isPrivateOrReservedIp, assertSafePublicHttpsUrl } from '../src/lib/server/safeFetch.ts'
import { verifySameOriginRequest } from '../src/lib/server/csrf.ts'
import { buildPageMetadata, DEFAULT_OG_IMAGE } from '../src/lib/seo/metadata.ts'
import { SITE_URL } from '../src/lib/site-config.ts'
import { escapeCsvCell } from '../src/lib/csv.ts'

test('CURATED_ICON_CHOICES has unique canonical names across all categories', () => {
  const names = CURATED_ICON_CHOICES.map((c) => c.name)
  const unique = new Set(names)
  assert.equal(unique.size, names.length)
  assert.ok(names.length >= 30, 'expected at least 30 curated icons')
})

test('normalizeLucideIconName resolves PascalCase, kebab-case, and legacy aliases', () => {
  assert.equal(normalizeLucideIconName('Headphones'), 'Headphones')
  assert.equal(normalizeLucideIconName('phone-call'), 'PhoneCall')
  assert.equal(normalizeLucideIconName('bar-chart-3'), 'BarChart')
  assert.equal(normalizeLucideIconName('PhoneIncoming'), 'PhoneCall')
  assert.equal(normalizeLucideIconName('Building'), 'Building2')
  assert.equal(normalizeLucideIconName('Heart'), 'HeartPulse')
  assert.equal(normalizeLucideIconName('unknown-icon-xyz', 'Sparkles'), 'Sparkles')
  assert.equal(normalizeLucideIconName('', 'Cpu'), 'Cpu')
})

test('sanitizeRichHtml strips XSS payloads and preserves safe formatting', () => {
  const dirty = [
    '<h2 onclick="alert(1)">Case Study</h2>',
    '<script>alert("xss")</script>',
    '<iframe src="https://evil.test"></iframe>',
    '<p style="color:red">Impact: <strong>+42%</strong> bookings.</p>',
    '<a href="javascript:alert(1)">Bad Link</a>',
    '<a href="https://example.com/docs" onclick="steal()">Docs</a>',
    '<img src=x onerror=alert(1) />',
  ].join('')

  const clean = sanitizeRichHtml(dirty)
  assert.ok(!clean.includes('<script'), 'should strip script tags')
  assert.ok(!clean.includes('<iframe'), 'should strip iframe tags')
  assert.ok(!clean.includes('onclick'), 'should strip event handlers')
  assert.ok(!clean.includes('onerror'), 'should strip img/onerror')
  assert.ok(!clean.includes('javascript:'), 'should strip javascript: URLs')
  assert.ok(clean.includes('<h2>Case Study</h2>'), 'should preserve safe h2')
  assert.ok(clean.includes('<p>Impact: <strong>+42%</strong> bookings.</p>'), 'should preserve p/strong')
  assert.ok(
    clean.includes('<a href="https://example.com/docs" target="_blank" rel="noopener noreferrer">Docs</a>'),
    'should sanitize and harden external links'
  )
  assert.ok(clean.includes('<a>Bad Link</a>'), 'should neutralize unsafe href while keeping balanced tags')
})

test('sanitizeRichHtml blocks nested recombination XSS payloads (AST parser)', () => {
  const payloads = [
    '<<foo>img src=x onerror=alert(1)>',
    '<scr<script>ipt>alert(1)</scr</script>ipt>',
    '<svg/onload=alert(1)>',
    '<a href="JaVaScRiPt:alert(1)">Click</a>',
    '<p><style>body{display:none}</style>Safe text</p>',
  ]

  for (const payload of payloads) {
    const clean = sanitizeRichHtml(payload)
    assert.ok(!/<[^>]+on\w+\s*=/i.test(clean), `executable event handler tag survived in: ${clean}`)
    assert.ok(!/<script/i.test(clean), `<script survived in: ${clean}`)
    assert.ok(!/<img/i.test(clean), `<img survived in: ${clean}`)
    assert.ok(!/<svg/i.test(clean), `<svg survived in: ${clean}`)
    assert.ok(!/<style/i.test(clean), `<style survived in: ${clean}`)
    assert.ok(!/href\s*=\s*["']?\s*javascript:/i.test(clean), `javascript: href survived in: ${clean}`)
  }
})

test('isPrivateOrReservedIp blocks loopback, RFC1918, cloud metadata, and IPv6 private ranges', () => {
  const blocked = [
    '127.0.0.1',
    '10.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.1',
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    '::ffff:127.0.0.1',
    '::ffff:169.254.169.254',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '0:0:0:0:0:ffff:127.0.0.1',
    '0:0:0:0:0:ffff:7f00:1',
    '64:ff9b::169.254.169.254',
    '2002:7f00:0001::1',
    '2001:0000:4136:e378:8000:63bf:3fff:fdd2',
    '2001:db8::1',
    '192.0.2.1',
    '198.51.100.1',
    '203.0.113.1',
    'not-an-ip',
  ]
  for (const ip of blocked) {
    assert.equal(isPrivateOrReservedIp(ip), true, `expected ${ip} to be blocked`)
  }

  const allowed = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:4700:4700::1111']
  for (const ip of allowed) {
    assert.equal(isPrivateOrReservedIp(ip), false, `expected ${ip} to be allowed`)
  }
})

test('assertSafePublicHttpsUrl rejects non-443 ports, credentials, localhost, and http', async () => {
  const rejected = [
    'http://example.com/hook',
    'https://localhost/hook',
    'https://user:pass@example.com/hook',
    'https://example.com:8443/hook',
    'https://127.0.0.1/hook',
    'https://169.254.169.254/latest/meta-data',
  ]
  for (const url of rejected) {
    const res = await assertSafePublicHttpsUrl(url)
    assert.equal(res.ok, false, `expected ${url} to be rejected`)
  }
})

test('verifySameOriginRequest rejects cross-site requests and Origin mismatches', () => {
  const crossSite = new Request('https://example.com/api/generate-blog', {
    method: 'POST',
    headers: {
      'sec-fetch-site': 'cross-site',
      origin: 'https://evil.test',
      host: 'example.com',
    },
  })
  assert.equal(verifySameOriginRequest(crossSite).ok, false)

  const originMismatch = new Request('https://example.com/api/generate-blog', {
    method: 'POST',
    headers: {
      origin: 'https://evil.test',
      host: 'example.com',
    },
  })
  assert.equal(verifySameOriginRequest(originMismatch).ok, false)

  const validSameOrigin = new Request('https://example.com/api/generate-blog', {
    method: 'POST',
    headers: {
      'sec-fetch-site': 'same-origin',
      origin: 'https://example.com',
      host: 'example.com',
    },
  })
  assert.equal(verifySameOriginRequest(validSameOrigin).ok, true)

  // State-changing POST missing Origin, Referer, and Sec-Fetch-Site must fail closed
  const missingHeadersPost = new Request('https://example.com/api/leads', {
    method: 'POST',
    headers: {
      host: 'example.com',
    },
  })
  assert.equal(verifySameOriginRequest(missingHeadersPost).ok, false)

  // Same-origin Referer fallback should be permitted when Origin is stripped
  const refererFallback = new Request('https://example.com/api/leads', {
    method: 'POST',
    headers: {
      referer: 'https://example.com/playground',
      host: 'example.com',
    },
  })
  assert.equal(verifySameOriginRequest(refererFallback).ok, true)

  // Cross-origin Referer must be rejected
  const badReferer = new Request('https://example.com/api/leads', {
    method: 'POST',
    headers: {
      referer: 'https://evil.test/phish',
      host: 'example.com',
    },
  })
  assert.equal(verifySameOriginRequest(badReferer).ok, false)
})

test('buildPageMetadata guarantees OG image fallback, Twitter card, canonical, and optional noIndex', () => {
  const meta = buildPageMetadata({
    title: 'Portfolio | Abimbola',
    description: 'Production AI voice agent deployments.',
    canonicalPath: '/portfolio',
    ogImageUrl: 'javascript:alert(1)',
  })
  assert.equal(meta.alternates?.canonical, `${SITE_URL}/portfolio`)
  const ogImages = Array.isArray(meta.openGraph?.images) ? meta.openGraph?.images : []
  assert.equal((ogImages[0] as { url?: string })?.url, DEFAULT_OG_IMAGE)
  assert.equal((meta.twitter as { card?: string })?.card, 'summary_large_image')
  assert.equal(meta.robots, undefined)

  const privateMeta = buildPageMetadata({
    title: 'Admin',
    description: 'Private',
    canonicalPath: '/admin',
    noIndex: true,
  })
  assert.deepEqual(privateMeta.robots, { index: false, follow: false })
})

test('escapeCsvCell neutralizes spreadsheet formula injection and escapes quotes/commas', () => {
  assert.equal(escapeCsvCell('=HYPERLINK("http://evil.test")'), `"'=HYPERLINK(""http://evil.test"")"`)
  assert.equal(escapeCsvCell('+1-555-0100'), `'+1-555-0100`)
  assert.equal(escapeCsvCell('-cmd'), `'-cmd`)
  assert.equal(escapeCsvCell('@SUM(A1:A2)'), `'@SUM(A1:A2)`)
  assert.equal(escapeCsvCell('Jane, "CEO"\nAcme'), `"Jane, ""CEO"" Acme"`)
  assert.equal(escapeCsvCell(null), '')
})
