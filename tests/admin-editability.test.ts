import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeUserHttpUrlString } from '../src/lib/validations/url.ts'
import { settingsSchema } from '../src/lib/validations/settings.ts'
import { useCaseSchema } from '../src/lib/validations/useCase.ts'
import { portfolioSchema } from '../src/lib/validations/portfolio.ts'
import { extractFirstFormError } from '../src/lib/admin/formErrors.ts'
import { resolveRichUseCase } from '../src/lib/useCasesData.ts'
import {
  mergeChromeContent,
  mergeHeroContent,
  mergeLegalContent,
  mergeSubPagesContent,
} from '../src/lib/content/defaults.ts'

test('normalizeUserHttpUrlString auto-prefixes bare domains and preserves relative paths', () => {
  assert.equal(normalizeUserHttpUrlString('tiktok.com/@abimbola'), 'https://tiktok.com/@abimbola')
  assert.equal(normalizeUserHttpUrlString('www.linkedin.com/in/test'), 'https://www.linkedin.com/in/test')
  assert.equal(normalizeUserHttpUrlString('https://x.com/test'), 'https://x.com/test')
  assert.equal(normalizeUserHttpUrlString('/images/avatar.png'), '/images/avatar.png')
  assert.equal(normalizeUserHttpUrlString('javascript:alert(1)'), 'javascript:alert(1)')
  assert.equal(normalizeUserHttpUrlString(''), '')
})

test('settingsSchema accepts bare social domains and normalizes them to https URLs', () => {
  const parsed = settingsSchema.safeParse({
    contact_email: 'hello@example.com',
    social_links: {
      twitter: 'x.com/abimbola',
      linkedin: 'linkedin.com/in/abimbola',
      github: 'github.com/abimbola',
      tiktok: 'tiktok.com/@abimbola',
      instagram: 'instagram.com/abimbola',
      youtube: 'youtube.com/@abimbola',
    },
    consultation_link_calendly: 'calendly.com/abimbola/30min',
  })

  assert.equal(parsed.success, true)
  if (parsed.success) {
    assert.equal(parsed.data.social_links?.tiktok, 'https://tiktok.com/@abimbola')
    assert.equal(parsed.data.social_links?.twitter, 'https://x.com/abimbola')
    assert.equal(parsed.data.consultation_link_calendly, 'https://calendly.com/abimbola/30min')
  }
})

test('useCaseSchema strips blank starter rows, lowercases slugs, and validates rich fields', () => {
  const parsed = useCaseSchema.safeParse({
    industry_slug: 'Dental-Clinics',
    name: 'Dental Clinics',
    headline: '24/7 Recall & Booking',
    subhead: 'Never miss a patient inquiry',
    problem: 'Front desk gets overwhelmed during peak hours',
    features: ['Insurance checks', '  '],
    flow: [
      { step: '', desc: '' },
      { step: 'Answer', desc: 'Greets patient instantly' },
    ],
    results: [
      { stat: '', label: '' },
      { stat: '42%', label: 'More bookings' },
    ],
    category_tag: 'Healthcare Vertical',
    accent: 'emerald',
    deep_dive_title: 'Why Dental Clinics Need Voice AI',
    deep_dive_paragraphs: ['Paragraph one', ''],
    scenarios: [
      { title: '', trigger: '', action: '', outcome: '' },
      {
        title: 'After-Hours Toothache',
        trigger: 'Patient calls at 9pm',
        action: 'AI triages urgency and books emergency slot',
        outcome: 'Patient scheduled in OpenDental',
      },
    ],
    sample_dialogue_agent: 'Clara — Front Desk AI',
    sample_dialogue_context: 'Inbound call at 8:45 PM',
    sample_dialogue_turns: [
      { speaker: 'AI', text: 'Hi, thanks for calling BrightSmile Dental!' },
      { speaker: 'Caller', text: '' },
    ],
    integrations: ['OpenDental', '  '],
    status: 'published',
  })

  assert.equal(parsed.success, true)
  if (parsed.success) {
    assert.equal(parsed.data.industry_slug, 'dental-clinics')
    assert.deepEqual(parsed.data.features, ['Insurance checks'])
    assert.equal(parsed.data.flow?.length, 1)
    assert.equal(parsed.data.results?.length, 1)
    assert.equal(parsed.data.deep_dive_paragraphs?.length, 1)
    assert.equal(parsed.data.scenarios?.length, 1)
    assert.equal(parsed.data.sample_dialogue_turns?.length, 1)
    assert.deepEqual(parsed.data.integrations, ['OpenDental'])
  }

  // Half-filled flow row should return a clear error
  const halfFilled = useCaseSchema.safeParse({
    industry_slug: 'dental-clinics',
    name: 'Dental Clinics',
    headline: 'Headline',
    subhead: 'Subhead',
    problem: 'Problem',
    flow: [{ step: 'Only Step Title', desc: '' }],
    status: 'published',
  })
  assert.equal(halfFilled.success, false)
})

test('portfolioSchema strips blank metrics and integrations rows while rejecting half-filled metrics', () => {
  const valid = portfolioSchema.safeParse({
    title: 'Solar Setter',
    slug: 'Solar-Setter',
    industry_tag: 'Solar',
    short_description: 'Qualifies solar leads.',
    cover_image_url: '/covers/solar.png',
    metrics: [
      { label: '', value: '' },
      { label: 'Conversion', value: '34%' },
    ],
    integrations: ['HubSpot', ''],
    media_files: [],
    status: 'published',
    display_order: 0,
  })
  assert.equal(valid.success, true)
  if (valid.success) {
    assert.equal(valid.data.slug, 'solar-setter')
    assert.equal(valid.data.metrics.length, 1)
    assert.deepEqual(valid.data.integrations, ['HubSpot'])
  }

  const halfFilled = portfolioSchema.safeParse({
    title: 'Solar Setter',
    industry_tag: 'Solar',
    short_description: 'Qualifies solar leads.',
    cover_image_url: 'https://example.com/solar.png',
    metrics: [{ label: 'Conversion', value: '' }],
    integrations: [],
    media_files: [],
    status: 'published',
    display_order: 0,
  })
  assert.equal(halfFilled.success, false)
})

test('extractFirstFormError finds errors in flat, nested object, and array trees', () => {
  const nested = extractFirstFormError({
    social_links: {
      tiktok: { type: 'custom', message: 'Must be a valid http(s) URL' },
    },
  })
  assert.deepEqual(nested, {
    path: 'social_links.tiktok',
    message: 'Must be a valid http(s) URL',
  })

  const arrayErr = extractFirstFormError({
    flow: [undefined, { desc: { type: 'too_small', message: 'Step description required' } }],
  })
  assert.deepEqual(arrayErr, {
    path: 'flow.1.desc',
    message: 'Step description required',
  })
})

test('resolveRichUseCase applies extended_content overrides to built-in and custom use cases', () => {
  const resolved = resolveRichUseCase('real-estate', {
    industry_slug: 'real-estate',
    name: 'Real Estate',
    headline: 'Custom Headline',
    subhead: 'Custom Subhead',
    problem: 'Custom Problem',
    extended_content: {
      categoryTag: 'Brokerage Vertical',
      accent: 'emerald',
      deepDive: {
        title: 'Custom Deep Dive',
        paragraphs: ['Edited paragraph 1'],
      },
      scenarios: [
        {
          title: 'Custom Scenario',
          trigger: 'Lead submits form',
          action: 'AI calls in 3s',
          outcome: 'Showing booked',
        },
      ],
      sampleDialogue: {
        agentName: 'Alex — Brokerage AI',
        context: 'Inbound listing inquiry',
        turns: [
          { speaker: 'AI', text: 'Hello!' },
          { speaker: 'Caller', text: 'Hi, is 123 Main St available?' },
        ],
      },
      integrations: ['Custom CRM', 'Twilio'],
    },
  })

  assert.ok(resolved)
  assert.equal(resolved.categoryTag, 'Brokerage Vertical')
  assert.equal(resolved.accent, 'emerald')
  assert.equal(resolved.deepDive.title, 'Custom Deep Dive')
  assert.deepEqual(resolved.deepDive.paragraphs, ['Edited paragraph 1'])
  assert.equal(resolved.scenarios.length, 1)
  assert.equal(resolved.scenarios[0].title, 'Custom Scenario')
  assert.equal(resolved.sampleDialogue.agentName, 'Alex — Brokerage AI')
  assert.equal(resolved.sampleDialogue.turns.length, 2)
  assert.deepEqual(resolved.integrations, ['Custom CRM', 'Twilio'])
})

test('mergeHeroContent preserves explicitly cleared proof_metrics and sub-pages/legal/chrome merge cleanly', () => {
  const clearedHero = mergeHeroContent({ badge: '', proof_metrics: [] })
  assert.equal(clearedHero.badge, '')
  assert.equal(clearedHero.proof_metrics.length, 0)

  const pages = mergeSubPagesContent({
    blog_title_highlight: 'Playbooks',
    playground_latency_label: '< 350ms',
  })
  assert.equal(pages.blog_title_highlight, 'Playbooks')
  assert.equal(pages.playground_latency_label, '< 350ms')

  const legal = mergeLegalContent({
    privacy_title: 'Data & Privacy',
    terms_body: '## Custom Terms\nHello world',
  })
  assert.equal(legal.privacy_title, 'Data & Privacy')
  assert.equal(legal.terms_body, '## Custom Terms\nHello world')

  const chrome = mergeChromeContent({
    chatbot_title: 'Voice Concierge',
    chatbot_subtitle: '24/7 Architecture Desk',
  })
  assert.equal(chrome.chatbot_title, 'Voice Concierge')
  assert.equal(chrome.chatbot_subtitle, '24/7 Architecture Desk')
})
