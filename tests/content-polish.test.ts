import test from 'node:test'
import assert from 'node:assert/strict'
import {
  deduplicateRepeatedTitle,
  getFallbackBlogCover,
  isLegacyVoiceOnlyProcessSteps,
  isPlaceholderGibberish,
  normalizeIndustryTag,
  normalizeIntegrationName,
  normalizeSocialProfileUrl,
  polishAboutSkill,
  polishBlogContent,
  polishBrandText,
  polishFooterCopyright,
  polishHomeSeoTitle,
  polishPrimaryNavLinks,
  polishTestimonialContent,
  summarizeCardDescription,
} from '../src/lib/content/polish.ts'
import { resolveRichUseCase } from '../src/lib/useCasesData.ts'

test('isPlaceholderGibberish detects keyboard-smash strings without flagging valid English or acronyms', () => {
  // Known keyboard-smash strings from live DB test records
  assert.equal(isPlaceholderGibberish('jdfddddddddddddd'), true)
  assert.equal(isPlaceholderGibberish('djknfdfnjd'), true)
  assert.equal(isPlaceholderGibberish('klnknfdkjkjfd'), true)
  assert.equal(isPlaceholderGibberish('dfdfdfdfdf'), true)
  assert.equal(isPlaceholderGibberish('u9jhjkhjjjhhj'), true)
  assert.equal(isPlaceholderGibberish('dfdf'), true)
  assert.equal(isPlaceholderGibberish('dfdfdf'), true)
  assert.equal(isPlaceholderGibberish("khl;j'dflhkld;f"), true)
  assert.equal(isPlaceholderGibberish('tyuiuytrtyuiuytrtyuytr'), true)

  // Real English, stats, and domain acronyms must NEVER be flagged
  assert.equal(isPlaceholderGibberish('Real Estate'), false)
  assert.equal(isPlaceholderGibberish('300%'), false)
  assert.equal(isPlaceholderGibberish('<5s'), false)
  assert.equal(isPlaceholderGibberish('24/7'), false)
  assert.equal(isPlaceholderGibberish('CRM'), false)
  assert.equal(isPlaceholderGibberish('HVAC'), false)
  assert.equal(isPlaceholderGibberish('n8n'), false)
  assert.equal(isPlaceholderGibberish('Speed-to-Lead Calling & Showing Automation'), false)
})

test('resolveRichUseCase replaces gibberish Real Estate DB fields with clean preset copy while honoring genuine edits', () => {
  const resolved = resolveRichUseCase('real-estate', {
    industry_slug: 'real-estate',
    name: 'Real estate',
    headline: 'jdfddddddddddddd',
    subhead: 'djknfdfnjd',
    problem: 'klnknfdkjkjfd',
    features: ['dfdf', 'dfdfdf'],
    flow: [{ step: 'dfdfdfdfdf', desc: 'u9jhjkhjjjhhj' }],
    results: [{ stat: '3000', label: 'dfdfdf' }],
  })

  assert.ok(resolved)
  assert.equal(resolved.name, 'Real Estate')
  assert.equal(resolved.headline.includes('Speed-to-Lead'), true)
  assert.equal(resolved.subhead.includes('Follow Up Boss'), true)
  assert.equal(resolved.problem.includes('brokerage'), true)
  assert.equal(resolved.features.length, 6)
  assert.equal(resolved.flow.length, 4)
  assert.equal(resolved.results.length, 3)
  assert.equal(resolved.faqs.length, 5)
  assert.ok(resolved.complianceSection && resolved.complianceSection.items.length === 6)

  // Genuine custom admin copy is still preserved verbatim
  const realEdit = resolveRichUseCase('real-estate', {
    industry_slug: 'real-estate',
    name: 'Luxury Real Estate',
    headline: 'Book Luxury Showings Automatically',
    subhead: 'Concierge voice AI for high-net-worth property teams.',
    problem: 'Agents miss evening buyer inquiries.',
    features: ['Private tour concierge'],
    flow: [{ step: 'Call Answered', desc: 'Greets buyer warmly' }],
    results: [{ stat: '4x', label: 'Booked tours' }],
  })
  assert.ok(realEdit)
  assert.equal(realEdit.name, 'Luxury Real Estate')
  assert.equal(realEdit.headline, 'Book Luxury Showings Automatically')
  assert.deepEqual(realEdit.features, ['Private tour concierge'])
})

test('deduplicateRepeatedTitle, summarizeCardDescription, tag/URL normalizers, and skill polish work cleanly', () => {
  assert.equal(
    deduplicateRepeatedTitle(
      'Leon – Multilingual AI Business Consultant & Virtual ReceptionistLeon – Multilingual AI Business Consultant & Virtual Receptionist'
    ),
    'Leon – Multilingual AI Business Consultant & Virtual Receptionist'
  )
  assert.equal(
    deduplicateRepeatedTitle('Alice – Real Estate Buyer & Seller Conversion Agent'),
    'Alice – Real Estate Buyer & Seller Conversion Agent'
  )

  assert.equal(normalizeIndustryTag('Health Care'), 'Healthcare')
  assert.equal(normalizeIndustryTag('Health'), 'Healthcare')
  assert.equal(normalizeIndustryTag('Real estate'), 'Real Estate')
  assert.equal(normalizeIntegrationName('GoHighlevel'), 'GoHighLevel')
  assert.equal(polishAboutSkill('Chatbot Developement'), 'Chatbot Development')
  assert.equal(
    normalizeSocialProfileUrl('instagram', 'https://www.instagram.com/@thelumin.ai'),
    'https://www.instagram.com/thelumin.ai'
  )

  const lawSummary = summarizeCardDescription(
    'When a potential client calls your firm after hours, our AI answers instantly. Key Features: 24/7 Intake. Business Value: Higher conversions.',
    90
  )
  assert.equal(lawSummary.includes('Key Features'), false)
  assert.equal(lawSummary.endsWith('potent…'), false)

  assert.equal(
    polishBlogContent('algorithmic-advantage-ai-algorithm-real-estate-strategy', 'Builds unique data/mode lock-in for teams.'),
    'Builds unique data and moat lock-in for teams.'
  )
  assert.equal(
    polishTestimonialContent('Our reps dialed un-qualified leads all day.'),
    'Our reps dialed unqualified leads all day.'
  )
  assert.equal(
    getFallbackBlogCover('algorithmic-advantage-ai-algorithm-real-estate-strategy').startsWith('https://images.unsplash.com/'),
    true
  )
})

test('isLegacyVoiceOnlyProcessSteps detects old voice-only seed steps while preserving custom steps', () => {
  const legacySteps = [
    {
      title: 'Consultation & Strategy',
      description: 'We analyze your current sales process, identify bottlenecks, and map out where AI voice agents will have the biggest ROI.',
    },
    {
      title: 'Conversation Design',
      description: 'Crafting the perfect script, objection handling protocols, and dynamic variable routing so the AI sounds human and persuasive.',
    },
    {
      title: 'Voice Agent Development',
      description: 'Building the core intelligence using LLMs, text-to-speech engines, and connecting it to our ultra-low latency WebRTC infrastructure.',
    },
    {
      title: 'Testing & Optimization',
      description: 'Rigorous stress testing with hundreds of simulated calls to ensure flawless performance and zero hallucinations.',
    },
    {
      title: 'Deployment & Automation',
      description: 'Connecting the agent to your CRM, calendar, and phone lines. The system goes live and starts handling calls automatically.',
    },
  ]
  assert.equal(isLegacyVoiceOnlyProcessSteps(legacySteps), true)

  const customSteps = [
    { title: 'Discovery & Systems Audit', description: 'We map your CRM, ERP, and ops workflows.' },
    { title: 'Architecture & Data Schema Design', description: 'Clean schemas and staging DBs.' },
    { title: 'Core Engineering & Integrations', description: 'n8n, QuickBooks, Shopify, and AI layers.' },
  ]
  assert.equal(isLegacyVoiceOnlyProcessSteps(customSteps), false)
})

test('brand hygiene helpers clean legacy names, typos, timelines, copyright, SEO titles, and nav links', () => {
  assert.equal(
    polishBrandText('Temitope Abimbola builds Chatbot Developement systems in under 14 days.'),
    'Abimbola Akinsanmi builds Chatbot Development systems in 2 to 4 weeks.'
  )
  assert.equal(
    polishFooterCopyright('© 2026 Abimbola Portfolio', 2026),
    '© 2026 Abimbola.AI — Luminous Automation'
  )
  assert.equal(
    polishHomeSeoTitle('AI Voice Portfolio'),
    'Abimbola Akinsanmi — AI Systems Architect, Voice AI & RevOps Engineering'
  )
  const decluttered = polishPrimaryNavLinks([
    { href: '/', label: 'Home' },
    { href: '/playground', label: 'Playground' },
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/#solutions', label: 'Solutions' },
    { href: '/#estimator', label: 'Estimator' },
  ])
  assert.deepEqual(
    decluttered.map((l) => l.href),
    ['/solutions', '/use-cases', '/portfolio', '/playground', '/about']
  )
})
