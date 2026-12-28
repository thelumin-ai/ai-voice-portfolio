import test from 'node:test'
import assert from 'node:assert/strict'
import { isSafeHttpUrl, sanitizeHref, validateImageFile } from '../src/lib/url.ts'
import { extractStoragePathFromUrl } from '../src/lib/storage.ts'
import { getErrorMessage } from '../src/lib/errors.ts'
import { serializeJsonLd } from '../src/lib/seo/jsonLd.ts'
import {
  buildCoverPromptFromBlog,
  buildCoverPromptFromPortfolio,
  COVER_IMAGE_STYLE_OPTIONS,
  COVER_STYLE_CATEGORIES,
  enforceRealismOnImagePrompt,
  ensurePhotorealisticCoverPrompt,
  isAbstractSlopPrompt,
} from '../src/lib/admin/coverPrompt.ts'

test('isSafeHttpUrl accepts http/https and rejects unsafe protocols', () => {
  assert.equal(isSafeHttpUrl('https://example.com/path?a=1'), true)
  assert.equal(isSafeHttpUrl('http://localhost:3000'), true)
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false)
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false)
  assert.equal(isSafeHttpUrl('not a url'), false)
})

test('sanitizeHref preserves safe links and blocks protocol injection', () => {
  assert.equal(sanitizeHref('/use-cases'), '/use-cases')
  assert.equal(sanitizeHref('#consultation'), '#consultation')
  assert.equal(sanitizeHref('mailto:hello@example.com'), 'mailto:hello@example.com')
  assert.equal(sanitizeHref('https://example.com'), 'https://example.com')
  assert.equal(sanitizeHref('//evil.com/phish', '/safe'), '/safe')
  assert.equal(sanitizeHref('javascript:alert(1)', '/safe'), '/safe')
  assert.equal(sanitizeHref(null, '/fallback'), '/fallback')
})

test('validateImageFile allows valid image formats within 5 MB and rejects invalid files', () => {
  const validPng = new File([new Uint8Array(128)], 'cover.png', { type: 'image/png' })
  assert.equal(validateImageFile(validPng), null)

  const invalidType = new File(['<svg></svg>'], 'vector.svg', { type: 'image/svg+xml' })
  assert.equal(validateImageFile(invalidType), 'Only JPG, PNG, WebP, GIF, and AVIF images are allowed')

  const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.jpg', {
    type: 'image/jpeg',
  })
  assert.equal(validateImageFile(oversized), 'Image file must be 5 MB or smaller')
})

test('extractStoragePathFromUrl parses Supabase public bucket paths safely', () => {
  const url =
    'https://abcxyz.supabase.co/storage/v1/object/public/portfolio_media/covers/demo%201.png'
  assert.equal(extractStoragePathFromUrl(url), 'covers/demo 1.png')
  assert.equal(
    extractStoragePathFromUrl('https://abcxyz.supabase.co/storage/v1/object/public/other_bucket/x.png'),
    null
  )
  assert.equal(extractStoragePathFromUrl('https://unsplash.com/photo.jpg'), null)
  assert.equal(extractStoragePathFromUrl(''), null)
})

test('getErrorMessage extracts messages cleanly from Error, objects, nested Vapi/Daily payloads, and strings', () => {
  assert.equal(getErrorMessage(new Error('Boom')), 'Boom')
  assert.equal(getErrorMessage({ message: 'Object error' }), 'Object error')
  assert.equal(getErrorMessage('Plain failure'), 'Plain failure')
  assert.equal(getErrorMessage(42, 'Fallback message'), 'Fallback message')
  assert.equal(getErrorMessage({}, 'Fallback message'), 'Fallback message')
  assert.equal(
    getErrorMessage({
      type: 'daily-error',
      error: {
        action: 'error',
        errorMsg: 'Failed to load call object bundle.',
        error: { type: 'connection-error', msg: 'Connection error' },
      },
    }),
    'Failed to load call object bundle.'
  )
  assert.equal(
    getErrorMessage({
      type: 'start-method-error',
      error: {
        message: '{"status":401}',
        error: { message: 'Invalid Key', statusCode: 401 },
      },
    }),
    'Invalid Key'
  )
  assert.equal(
    getErrorMessage({
      type: 'start-method-error',
      error: { error: { message: ['assistantId must be a UUID'] } },
    }),
    'assistantId must be a UUID'
  )
})

test('serializeJsonLd escapes closing script characters to prevent HTML breakout', () => {
  const output = serializeJsonLd({
    '@type': 'BlogPosting',
    headline: 'Hello </script><script>alert(1)</script>',
  })
  assert.equal(output.includes('<'), false)
  assert.equal(output.includes('\\u003c/script>'), true)
})

test('buildCoverPromptFromBlog extracts title, excerpt, and headings while enforcing no-text art direction', () => {
  assert.equal(buildCoverPromptFromBlog({}), '')

  const prompt = buildCoverPromptFromBlog({
    title: 'Sub-500ms Voice AI Pipelines for Real Estate',
    excerpt: 'How WebRTC voice agents qualify inbound leads before competitors answer.',
    content: '## Latency Architecture\nDetails...\n## CRM Webhook Sync\nMore...\n## Sources & Further Reading\nLinks',
  })

  assert.equal(prompt.includes('Sub-500ms Voice AI Pipelines for Real Estate'), true)
  assert.equal(prompt.includes('Latency Architecture'), true)
  assert.equal(prompt.includes('CRM Webhook Sync'), true)
  assert.equal(prompt.includes('Sources & Further Reading'), false)
  assert.equal(prompt.includes('NO text'), true)
  assert.equal(prompt.includes('NO abstract art'), true)
  assert.equal(/real estate advisor/i.test(prompt), true)
  assert.equal(/3d glassmorphic|acoustic waveform/i.test(prompt), false)
})

test('ensurePhotorealisticCoverPrompt replaces abstract AI clichés and enforceRealismOnImagePrompt guards short prompts', () => {
  const replaced = ensurePhotorealisticCoverPrompt(
    'Abstract glowing blue 3D glassmorphic acoustic waveform floating in dark space',
    {
      title: 'Solar Pre-Qualification AI Playbook',
      excerpt: 'How rooftop solar installers book 3x more site visits.',
    }
  )
  assert.equal(/solar panels/i.test(replaced), true)
  assert.equal(/NO abstract art/i.test(replaced), true)
  assert.equal(/3d glassmorphic/i.test(replaced), false)

  const customLlmPhoto = ensurePhotorealisticCoverPrompt(
    'Candid photo of two SaaS founders reviewing call analytics at a sunlit café table.',
    { title: 'Solar Pre-Qualification AI Playbook' }
  )
  assert.equal(customLlmPhoto.includes('sunlit café table'), true)
  assert.equal(
    ensurePhotorealisticCoverPrompt(customLlmPhoto, { title: 'Solar Pre-Qualification AI Playbook' }),
    customLlmPhoto
  )

  const guarded = enforceRealismOnImagePrompt('Sales founder taking a phone call in a modern office')
  assert.equal(/35mm full-frame camera/i.test(guarded), true)
  assert.equal(/NO abstract art/i.test(guarded), true)

  const explicitArt = enforceRealismOnImagePrompt('Watercolor painting of a coastal house')
  assert.equal(explicitArt, 'Watercolor painting of a coastal house')
})

test('buildCoverPromptFromPortfolio derives visual cover prompt from project details', () => {
  assert.equal(buildCoverPromptFromPortfolio({}), '')

  const prompt = buildCoverPromptFromPortfolio({
    title: 'Solar Qualification Voice Concierge',
    industryTag: 'Solar & Energy',
    description: 'Outbound AI agent verifying homeowner roof eligibility.',
  })

  assert.equal(prompt.includes('Solar Qualification Voice Concierge'), true)
  assert.equal(prompt.includes('Solar & Energy'), true)
  assert.equal(prompt.includes('NO text'), true)
  assert.equal(prompt.includes('NO abstract art'), true)
  assert.equal(/solar panels/i.test(prompt), true)
})

test('all 56 cover photo styles have unique IDs, valid categories, and produce non-abstract realistic prompts', () => {
  assert.equal(COVER_IMAGE_STYLE_OPTIONS.length, 56)
  assert.equal(COVER_STYLE_CATEGORIES.length, 7)

  const seenIds = new Set<string>()
  for (const style of COVER_IMAGE_STYLE_OPTIONS) {
    assert.equal(seenIds.has(style.id), false, `duplicate style id: ${style.id}`)
    seenIds.add(style.id)
    assert.ok(COVER_STYLE_CATEGORIES.includes(style.category), `invalid category: ${style.category}`)

    const generated = buildCoverPromptFromBlog({
      title: 'How Real Estate Teams Automate Lead Follow-Up',
      excerpt: 'Instant voice AI callbacks convert 3x more inbound portal leads.',
      style: style.id,
    })
    assert.equal(generated.includes(style.label), true, `missing label for ${style.id}`)
    assert.equal(generated.includes('NO abstract art'), true, `missing realism rule for ${style.id}`)
    assert.equal(isAbstractSlopPrompt(generated), false, `style ${style.id} flagged as abstract slop`)
  }
})
