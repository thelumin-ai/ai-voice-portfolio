import test from 'node:test'
import assert from 'node:assert/strict'
import {
  defaultChromeContent,
  defaultEstimatorContent,
  defaultFaqContent,
  defaultHeroContent,
  defaultRoiContent,
  defaultSectionsContent,
  mergeChromeContent,
  mergeConsultationContent,
  mergeEstimatorContent,
  mergeFaqContent,
  mergeHeroContent,
  mergeRoiContent,
  mergeSectionsContent,
} from '../src/lib/content/defaults.ts'

test('mergeHeroContent preserves legacy hero records without proof_metrics and accepts custom metrics', () => {
  const legacy = mergeHeroContent({ headline: 'Custom Headline' })
  assert.equal(legacy.headline, 'Custom Headline')
  assert.equal(legacy.show_badge, false)
  assert.equal(legacy.proof_metrics.length, defaultHeroContent.proof_metrics.length)

  const custom = mergeHeroContent({
    show_badge: true,
    proof_metrics: [{ icon: 'Zap', value: '99.9%', label: 'Uptime' }],
  })
  assert.equal(custom.show_badge, true)
  assert.equal(custom.proof_metrics.length, 1)
  assert.equal(custom.proof_metrics[0].value, '99.9%')
})

test('mergeSectionsContent deep-merges partial section heading overrides', () => {
  const merged = mergeSectionsContent({
    portfolio: { title_prefix: 'Featured', title_highlight: 'Case Studies', subtitle: 'Custom sub' },
  })
  assert.equal(merged.portfolio.title_highlight, 'Case Studies')
  assert.equal(merged.solutions.title_highlight, defaultSectionsContent.solutions.title_highlight)
  assert.equal(merged.tech_stack.subtitle, defaultSectionsContent.tech_stack.subtitle)
})

test('mergeEstimatorContent preserves custom prices and guards empty required lists', () => {
  const merged = mergeEstimatorContent({
    use_cases: [{ id: 'custom', label: 'VIP Bot', desc: 'Custom', base: 3200, icon: 'Bot' }],
    features: [],
    timelines: [],
  })
  assert.equal(merged.use_cases.length, 1)
  assert.equal(merged.use_cases[0].base, 3200)
  assert.equal(merged.features.length, 0)
  assert.equal(merged.timelines.length, defaultEstimatorContent.timelines.length)
})

test('mergeRoiContent, mergeFaqContent, mergeConsultationContent, and mergeChromeContent merge cleanly', () => {
  const roi = mergeRoiContent({ voice_cost_per_min: 0.12, default_calls: 400 })
  assert.equal(roi.voice_cost_per_min, 0.12)
  assert.equal(roi.default_calls, 400)
  assert.equal(roi.working_days, defaultRoiContent.working_days)

  const faqEmpty = mergeFaqContent({ items: [] })
  assert.equal(faqEmpty.items.length, 0)
  assert.equal(faqEmpty.title_highlight, defaultFaqContent.title_highlight)

  const consult = mergeConsultationContent({ submit_label: 'Book My Audit' })
  assert.equal(consult.submit_label, 'Book My Audit')

  const chrome = mergeChromeContent({
    navbar_cta_label: 'Talk Now',
    nav_links: [],
    chatbot_welcome_message: 'Hello!',
  })
  assert.equal(chrome.navbar_cta_label, 'Talk Now')
  assert.equal(chrome.nav_links.length, defaultChromeContent.nav_links.length)
  assert.equal(chrome.chatbot_welcome_message, 'Hello!')
})
