import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import type { User } from '@supabase/supabase-js'
import { isAdminUser } from '../src/lib/auth/isAdminUser.ts'
import { encryptSecret, decryptSecret } from '../src/lib/server/crypto.ts'
import { buildWebhookSignatureHeaders } from '../src/lib/server/webhookSignature.ts'
import { isWhitelistedNextImageUrl, validateImageFile } from '../src/lib/url.ts'
import { buildPortfolioSlug } from '../src/lib/slug.ts'
import { resolveConsultationLink, resolveSecondaryExternalLink } from '../src/lib/seo/site.ts'

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z',
    email: 'admin@example.com',
    email_confirmed_at: '2026-01-01T00:01:00Z',
    ...overrides,
  } as User
}

test('isAdminUser fails closed in production and verifies confirmed role / email allowlist', () => {
  const prevEnv = process.env.NODE_ENV
  const prevEmails = process.env.ADMIN_EMAILS
  const prevStrict = process.env.ADMIN_STRICT_AUTH

  try {
    ;(process.env as Record<string, string | undefined>).NODE_ENV = 'production'
    delete process.env.ADMIN_EMAILS
    delete process.env.ADMIN_STRICT_AUTH

    // Fail closed with no role and no allowlist in production
    assert.equal(isAdminUser(makeUser()), false)

    // Explicit non-admin role denied
    assert.equal(isAdminUser(makeUser({ app_metadata: { role: 'user' } })), false)

    // Admin role requires confirmed email in production
    assert.equal(
      isAdminUser(
        makeUser({
          app_metadata: { role: 'admin' },
          email_confirmed_at: undefined,
          confirmed_at: undefined,
        })
      ),
      false
    )
    assert.equal(isAdminUser(makeUser({ app_metadata: { role: 'admin' } })), true)

    // Email allowlist match (case-insensitive) requires confirmed email
    process.env.ADMIN_EMAILS = 'Owner@Example.com, ops@example.com'
    assert.equal(isAdminUser(makeUser({ email: 'owner@example.com' })), true)
    assert.equal(isAdminUser(makeUser({ email: 'other@example.com' })), false)
    assert.equal(
      isAdminUser(
        makeUser({
          email: 'owner@example.com',
          email_confirmed_at: undefined,
          confirmed_at: undefined,
        })
      ),
      false
    )
  } finally {
    ;(process.env as Record<string, string | undefined>).NODE_ENV = prevEnv
    if (prevEmails === undefined) delete process.env.ADMIN_EMAILS
    else process.env.ADMIN_EMAILS = prevEmails
    if (prevStrict === undefined) delete process.env.ADMIN_STRICT_AUTH
    else process.env.ADMIN_STRICT_AUTH = prevStrict
  }
})

test('encryptSecret and decryptSecret round-trip with AES-256-GCM and stay plaintext-compatible', () => {
  const prevKey = process.env.SECRETS_ENCRYPTION_KEY
  try {
    // Plaintext passthrough when key unset
    delete process.env.SECRETS_ENCRYPTION_KEY
    assert.equal(encryptSecret('sk-test-123'), 'sk-test-123')
    assert.equal(decryptSecret('sk-test-123'), 'sk-test-123')

    // Encrypted round-trip when key is set
    process.env.SECRETS_ENCRYPTION_KEY = 'super-strong-test-master-key-32bytes!'
    const cipher = encryptSecret('sk-live-secret-999')
    assert.ok(cipher.startsWith('enc:v1:'), 'should prefix encrypted ciphertext')
    assert.notEqual(cipher, 'sk-live-secret-999')
    assert.equal(decryptSecret(cipher), 'sk-live-secret-999')
    // Legacy plaintext still readable while key is set
    assert.equal(decryptSecret('legacy-plain-key'), 'legacy-plain-key')
  } finally {
    if (prevKey === undefined) delete process.env.SECRETS_ENCRYPTION_KEY
    else process.env.SECRETS_ENCRYPTION_KEY = prevKey
  }
})

test('buildWebhookSignatureHeaders produces replay-resistant t=...,v1=... HMAC-SHA256 signature', () => {
  const body = JSON.stringify({ event: 'lead_created', data: { email: 'a@b.com' } })
  const secret = 'whsec_test_signing_key'
  const headers = buildWebhookSignatureHeaders(body, secret, 'deliv-123')

  assert.equal(headers['X-Webhook-Id'], 'deliv-123')
  const ts = headers['X-Webhook-Timestamp']
  assert.ok(/^\d+$/.test(ts), 'timestamp should be unix seconds')

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${ts}.${body}`)
    .digest('hex')
  assert.equal(headers['X-Webhook-Signature'], `t=${ts},v1=${expectedSig}`)
})

test('validateImageFile rejects empty MIME types and oversized files', () => {
  const emptyMime = { name: 'exploit.png', type: '', size: 1024 } as unknown as File
  assert.ok(validateImageFile(emptyMime) !== null, 'empty MIME must be rejected')

  const svgFile = { name: 'vector.svg', type: 'image/svg+xml', size: 1024 } as unknown as File
  assert.ok(validateImageFile(svgFile) !== null, 'SVG must be rejected')

  const validPng = { name: 'cover.png', type: 'image/png', size: 1024 } as unknown as File
  assert.equal(validateImageFile(validPng), null)

  const hugePng = { name: 'huge.png', type: 'image/png', size: 6 * 1024 * 1024 } as unknown as File
  assert.ok(validateImageFile(hugePng) !== null, 'file > 5MB must be rejected')
})

test('isWhitelistedNextImageUrl allows local, Unsplash, and Supabase hosts while flagging arbitrary domains', () => {
  assert.equal(isWhitelistedNextImageUrl('/images/hero.png'), true)
  assert.equal(isWhitelistedNextImageUrl('https://images.unsplash.com/photo-1'), true)
  assert.equal(isWhitelistedNextImageUrl('https://abc.supabase.co/storage/v1/object/public/x.png'), true)
  assert.equal(isWhitelistedNextImageUrl('https://cdn.random-client-site.io/logo.png'), false)
  assert.equal(isWhitelistedNextImageUrl('javascript:alert(1)'), false)
})

test('buildPortfolioSlug produces deterministic URL-safe slugs', () => {
  assert.equal(
    buildPortfolioSlug({ slug: 'custom-slug', title: 'Anything', id: 'abcdef12' }),
    'custom-slug'
  )
  assert.equal(
    buildPortfolioSlug({ title: 'Real Estate AI Caller!', id: '12345678-aaaa' }),
    'real-estate-ai-caller-123456'
  )
})

test('resolveConsultationLink defaults to on-site /#consultation and respects configured providers', () => {
  assert.equal(resolveConsultationLink(null), '/#consultation')
  assert.equal(
    resolveConsultationLink({
      consultation_provider: 'internal',
      consultation_link_upwork: 'https://www.upwork.com/x',
    }),
    '/#consultation'
  )
  assert.equal(
    resolveConsultationLink({
      consultation_provider: 'calendly',
      consultation_link_calendly: 'https://calendly.com/demo/call',
    }),
    'https://calendly.com/demo/call'
  )
  const secondary = resolveSecondaryExternalLink({
    consultation_link_calendly: 'https://calendly.com/demo/call',
  })
  assert.equal(secondary?.href, 'https://calendly.com/demo/call')
})
