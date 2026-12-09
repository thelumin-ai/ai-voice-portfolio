import test from 'node:test'
import assert from 'node:assert/strict'
import { portfolioSchema } from '../src/lib/validations/portfolio.ts'
import { leadSchema } from '../src/lib/validations/lead.ts'
import { blogPostSchema } from '../src/lib/validations/blog.ts'
import { settingsSchema } from '../src/lib/validations/settings.ts'
import { processStepSchema } from '../src/lib/validations/processStep.ts'
import { useCaseSchema } from '../src/lib/validations/useCase.ts'
import { serviceSchema } from '../src/lib/validations/service.ts'
import { seoSchema } from '../src/lib/validations/seo.ts'
import { techStackSchema } from '../src/lib/validations/techStack.ts'
import { testimonialSchema } from '../src/lib/validations/testimonial.ts'
import { reorderItemsSchema } from '../src/lib/validations/reorder.ts'
import { playgroundAppSchema } from '../src/lib/validations/playground.ts'
import {
  DEFAULT_PROCESS_STEPS_SEED,
  DEFAULT_SERVICES_SEED,
  DEFAULT_TECH_STACK_SEED,
  DEFAULT_TESTIMONIALS_SEED,
} from '../src/lib/content/defaults.ts'

test('portfolioSchema requires cover image and enforces 2,500-character description limit', () => {
  const basePortfolio = {
    title: 'Real Estate Speed-to-Lead Agent',
    industry_tag: 'Real Estate',
    short_description: 'A'.repeat(2500),
    metrics: [{ label: 'Conversion', value: '34%' }],
    integrations: ['Calendly'],
    media_files: [],
    cover_image_url: 'https://example.com/cover.jpg',
    status: 'published' as const,
    display_order: 0,
  }

  assert.equal(portfolioSchema.safeParse(basePortfolio).success, true)

  const missingCover = portfolioSchema.safeParse({
    ...basePortfolio,
    cover_image_url: '',
  })
  assert.equal(missingCover.success, false)

  const overLimit = portfolioSchema.safeParse({
    ...basePortfolio,
    short_description: 'A'.repeat(2501),
  })
  assert.equal(overLimit.success, false)
})

test('leadSchema validates email and supports optional honeypot website field', () => {
  assert.equal(
    leadSchema.safeParse({
      name: 'Jane Doe',
      email: 'jane@example.com',
      website: '',
      status: 'new',
    }).success,
    true
  )

  assert.equal(
    leadSchema.safeParse({
      name: 'Jane Doe',
      email: 'not-an-email',
      status: 'new',
    }).success,
    false
  )
})

test('blogPostSchema enforces valid lowercase hyphenated slugs and safe cover URLs', () => {
  assert.equal(
    blogPostSchema.safeParse({
      title: 'Voice AI in 2026',
      slug: 'voice-ai-2026',
      content: '# Body',
      cover_image_url: 'https://example.com/img.jpg',
      author: 'Admin',
      status: 'published',
    }).success,
    true
  )

  assert.equal(
    blogPostSchema.safeParse({
      title: 'Invalid Slug',
      slug: 'Invalid Slug!',
      content: '# Body',
      author: 'Admin',
      status: 'draft',
    }).success,
    false
  )
})

test('settingsSchema blocks javascript URLs in social or consultation links', () => {
  assert.equal(
    settingsSchema.safeParse({
      contact_email: 'team@example.com',
      admin_brand_name: 'Lumin AI Console',
      admin_brand_subtitle: 'Operations HQ',
      admin_logo_url: 'https://example.com/logo.png',
      social_links: {
        twitter: 'https://x.com/example',
        linkedin: '',
        github: 'https://github.com/example',
      },
      consultation_link_upwork: 'https://www.upwork.com/services/test',
    }).success,
    true
  )

  assert.equal(
    settingsSchema.safeParse({
      admin_logo_url: 'javascript:alert(1)',
      social_links: {
        twitter: '',
        linkedin: '',
        github: '',
      },
    }).success,
    false
  )

  assert.equal(
    settingsSchema.safeParse({
      social_links: {
        twitter: 'javascript:alert(1)',
        linkedin: '',
        github: '',
      },
    }).success,
    false
  )
})

test('processStepSchema permits Lucide icon names and https URLs while rejecting unsafe URIs', () => {
  assert.equal(
    processStepSchema.safeParse({
      title: 'Discovery',
      description: 'Scope workflows',
      icon_url: 'phone-call',
      status: 'published',
      display_order: 0,
    }).success,
    true
  )

  assert.equal(
    processStepSchema.safeParse({
      title: 'Discovery',
      description: 'Scope workflows',
      icon_url: 'javascript:alert(1)',
      status: 'published',
      display_order: 0,
    }).success,
    false
  )
})

test('useCaseSchema validates flow steps and expected results arrays', () => {
  assert.equal(
    useCaseSchema.safeParse({
      industry_slug: 'real-estate',
      name: 'Real Estate',
      headline: 'Speed-to-Lead',
      subhead: 'Instant callbacks',
      problem: 'Slow follow-up',
      flow: [{ step: 'Trigger', desc: 'Calls immediately' }],
      results: [{ stat: '300%', label: 'Connect rate' }],
      status: 'published',
    }).success,
    true
  )
})

test('serviceSchema accepts relative use-case routes and https URLs while blocking unsafe protocols', () => {
  const baseService = {
    title: 'Outbound Sales & Lead Gen',
    description: 'Proactive AI voice agents',
    icon_name: 'PhoneOutgoing',
    status: 'published' as const,
  }

  assert.equal(
    serviceSchema.safeParse({ ...baseService, link: '/use-cases/sales' }).success,
    true
  )
  assert.equal(
    serviceSchema.safeParse({ ...baseService, link: 'https://example.com/sales' }).success,
    true
  )
  assert.equal(serviceSchema.safeParse({ ...baseService, link: '' }).success, true)
  assert.equal(
    serviceSchema.safeParse({ ...baseService, link: '//evil.example.com' }).success,
    false
  )
  assert.equal(
    serviceSchema.safeParse({ ...baseService, link: 'javascript:alert(1)' }).success,
    false
  )
})

test('seoSchema requires leading-slash page_path and rejects protocol-relative or unsafe paths', () => {
  assert.equal(
    seoSchema.safeParse({
      page_path: '/portfolio',
      title: 'Portfolio | Abimbola.AI',
      description: 'AI voice automation case studies and live demos.',
      og_image_url: 'https://example.com/og.png',
    }).success,
    true
  )

  assert.equal(
    seoSchema.safeParse({
      page_path: '//evil.com/phish',
      title: 'Bad',
      description: 'Bad path',
    }).success,
    false
  )

  assert.equal(
    seoSchema.safeParse({
      page_path: 'no-leading-slash',
      title: 'Bad',
      description: 'Bad path',
    }).success,
    false
  )
})

test('techStackSchema, testimonialSchema, playgroundAppSchema, and reorderItemsSchema enforce strict inputs', () => {
  assert.equal(
    techStackSchema.safeParse({
      name: '   ',
      category: 'Voice',
      status: 'published',
      display_order: 0,
    }).success,
    false
  )
  assert.equal(
    techStackSchema.safeParse({
      name: 'Vapi.ai',
      category: 'Voice & Chat Infrastructure',
      icon_url: 'https://example.com/vapi.png',
      status: 'published',
      display_order: 0,
    }).success,
    true
  )

  assert.equal(
    testimonialSchema.safeParse({
      client_name: 'Sarah Jenkins',
      content: 'Booked 3x more meetings in week one.',
      rating: 5,
      status: 'published',
      display_order: 0,
    }).success,
    true
  )
  assert.equal(
    testimonialSchema.safeParse({
      client_name: 'Sarah Jenkins',
      content: 'Out of range rating',
      rating: 6,
      status: 'published',
      display_order: 0,
    }).success,
    false
  )

  assert.equal(
    playgroundAppSchema.safeParse({
      title: 'Real Estate Caller',
      description: 'Live voice qualification',
      category: 'Real Estate',
      embed_url: 'https://agent.retellai.com/orb/agent_123',
      status: 'published',
      display_order: 0,
    }).success,
    true
  )
  assert.equal(
    playgroundAppSchema.safeParse({
      title: 'XSS Embed',
      description: 'Bad',
      category: 'Test',
      embed_url: 'javascript:alert(1)',
      status: 'published',
      display_order: 0,
    }).success,
    false
  )

  assert.equal(
    reorderItemsSchema.safeParse([
      { id: '11111111-1111-4111-8111-111111111111', display_order: 0 },
      { id: '22222222-2222-4222-8222-222222222222', display_order: 1 },
    ]).success,
    true
  )
  assert.equal(
    reorderItemsSchema.safeParse([{ id: 'not-a-uuid', display_order: 0 }]).success,
    false
  )
})

test('settingsSchema accepts internal consultation_provider alongside external providers', () => {
  assert.equal(
    settingsSchema.safeParse({
      consultation_provider: 'internal',
      social_links: { twitter: '', linkedin: '', github: '' },
    }).success,
    true
  )
})

test('canonical website defaults for services, process steps, tech stack, and testimonials pass Zod validation', () => {
  assert.equal(DEFAULT_SERVICES_SEED.length, 7)
  for (const item of DEFAULT_SERVICES_SEED) {
    assert.equal(serviceSchema.safeParse(item).success, true, `invalid service default: ${item.title}`)
  }

  assert.equal(DEFAULT_PROCESS_STEPS_SEED.length, 5)
  for (const item of DEFAULT_PROCESS_STEPS_SEED) {
    assert.equal(processStepSchema.safeParse(item).success, true, `invalid step default: ${item.title}`)
  }

  assert.equal(DEFAULT_TECH_STACK_SEED.length, 20)
  for (const item of DEFAULT_TECH_STACK_SEED) {
    assert.equal(techStackSchema.safeParse(item).success, true, `invalid tech default: ${item.name}`)
  }

  assert.equal(DEFAULT_TESTIMONIALS_SEED.length, 6)
  for (const item of DEFAULT_TESTIMONIALS_SEED) {
    assert.equal(
      testimonialSchema.safeParse(item).success,
      true,
      `invalid testimonial default: ${item.client_name}`
    )
  }
})
