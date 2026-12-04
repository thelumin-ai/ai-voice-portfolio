import test from 'node:test'
import assert from 'node:assert/strict'
import { CURATED_ICON_CHOICES, normalizeLucideIconName } from '../src/lib/icons.ts'
import { sanitizeRichHtml } from '../src/lib/sanitizeHtml.ts'
import { isPrivateOrReservedIp } from '../src/lib/server/safeFetch.ts'
import { verifySameOriginRequest } from '../src/lib/server/csrf.ts'
import { buildPageMetadata, DEFAULT_OG_IMAGE } from '../src/lib/seo/metadata.ts'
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
})

test('buildPageMetadata guarantees OG image fallback, Twitter card, canonical, and optional noIndex', () => {
  const meta = buildPageMetadata({
    title: 'Portfolio | Abimbola',
    description: 'Production AI voice agent deployments.',
    canonicalPath: '/portfolio',
    ogImageUrl: 'javascript:alert(1)',
  })
  assert.equal(meta.alternates?.canonical, '/portfolio')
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
