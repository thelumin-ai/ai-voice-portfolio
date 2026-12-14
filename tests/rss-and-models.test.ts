import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildGoogleNewsSearchRssUrl,
  isSafePublicFeedUrl,
  parseRssOrAtomXml,
} from '../src/lib/ai/rss.ts'
import { CURATED_AI_MODELS, mergeDiscoveredModels } from '../src/lib/ai/models.ts'
import {
  buildOpenAiImagePayload,
  pickGeminiImageModels,
  pickMostActionableError,
  pickOpenAiImageModels,
} from '../src/lib/ai/imageModels.ts'

test('isSafePublicFeedUrl permits public HTTPS feeds and blocks SSRF targets', () => {
  assert.equal(isSafePublicFeedUrl('https://techcrunch.com/category/artificial-intelligence/feed/'), true)
  assert.equal(isSafePublicFeedUrl('https://news.google.com/rss/search?q=voice+ai'), true)

  // Block non-HTTPS, localhost, private IPs, AWS metadata, IPv6 literals, credentials
  assert.equal(isSafePublicFeedUrl('http://techcrunch.com/feed/'), false)
  assert.equal(isSafePublicFeedUrl('https://localhost/rss.xml'), false)
  assert.equal(isSafePublicFeedUrl('https://127.0.0.1/rss.xml'), false)
  assert.equal(isSafePublicFeedUrl('https://169.254.169.254/latest/meta-data/'), false)
  assert.equal(isSafePublicFeedUrl('https://10.0.0.5/feed.xml'), false)
  assert.equal(isSafePublicFeedUrl('https://192.168.1.10/feed.xml'), false)
  assert.equal(isSafePublicFeedUrl('https://172.20.0.1/feed.xml'), false)
  assert.equal(isSafePublicFeedUrl('https://[::1]/feed.xml'), false)
  assert.equal(isSafePublicFeedUrl('https://user:pass@example.com/rss.xml'), false)
})

test('buildGoogleNewsSearchRssUrl encodes query and timeframe cleanly', () => {
  const url24h = buildGoogleNewsSearchRssUrl('AI voice agents', '24h')
  assert.ok(url24h.startsWith('https://news.google.com/rss/search?q='))
  assert.ok(decodeURIComponent(url24h).includes('AI voice agents when:1d'))

  const url30d = buildGoogleNewsSearchRssUrl('ElevenLabs', '30d')
  assert.ok(decodeURIComponent(url30d).includes('ElevenLabs when:30d'))
})

test('parseRssOrAtomXml parses both RSS 2.0 and Atom XML with CDATA and entity decoding', () => {
  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0">
    <channel>
      <title>AI News</title>
      <item>
        <title><![CDATA[Voice AI Latency Drops Under 300ms &amp; Transforms Support - TechCrunch]]></title>
        <link>https://example.com/voice-ai-latency</link>
        <pubDate>Wed, 26 Nov 2026 10:00:00 GMT</pubDate>
        <source>TechCrunch</source>
        <description><![CDATA[<p>New streaming models cut voice turn-taking delay by <strong>45%</strong>.</p>]]></description>
      </item>
    </channel>
  </rss>`

  const rssItems = parseRssOrAtomXml(rssXml, 'Fallback')
  assert.equal(rssItems.length, 1)
  assert.equal(rssItems[0].title, 'Voice AI Latency Drops Under 300ms & Transforms Support')
  assert.equal(rssItems[0].source, 'TechCrunch')
  assert.equal(rssItems[0].link, 'https://example.com/voice-ai-latency')
  assert.ok(rssItems[0].summary.includes('cut voice turn-taking delay by 45%'))

  const atomXml = `<?xml version="1.0" encoding="utf-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <title>The Verge AI</title>
    <entry>
      <title>Open-Weights Speech Model Launches</title>
      <link rel="alternate" href="https://example.com/atom-story" />
      <updated>2026-11-25T15:30:00Z</updated>
      <summary>A fast multilingual TTS &amp; STT release for real-time voice agents.</summary>
    </entry>
  </feed>`

  const atomItems = parseRssOrAtomXml(atomXml, 'The Verge AI')
  assert.equal(atomItems.length, 1)
  assert.equal(atomItems[0].title, 'Open-Weights Speech Model Launches')
  assert.equal(atomItems[0].link, 'https://example.com/atom-story')
  assert.equal(atomItems[0].source, 'The Verge AI')
})

test('mergeDiscoveredModels filters non-text models and preserves curated frontier models', () => {
  const mergedOpenAi = mergeDiscoveredModels('openai', [
    { id: 'gpt-5.2-pro' },
    { id: 'text-embedding-3-large' },
    { id: 'whisper-1' },
    { id: 'dall-e-3' },
    { id: 'gpt-5' }, // duplicate of curated
  ])

  assert.equal(mergedOpenAi.some((m) => m.id === 'gpt-5.2-pro'), true)
  assert.equal(mergedOpenAi.some((m) => m.id === 'text-embedding-3-large'), false)
  assert.equal(mergedOpenAi.some((m) => m.id === 'whisper-1'), false)
  assert.equal(
    mergedOpenAi.filter((m) => m.id === 'gpt-5').length,
    1,
    'Should not duplicate curated models'
  )

  const mergedAnthropic = mergeDiscoveredModels('anthropic', [
    { id: 'claude-sonnet-5-5', displayName: 'Claude Sonnet 5.5' },
  ])
  assert.equal(mergedAnthropic.length, CURATED_AI_MODELS.anthropic.length + 1)
  assert.equal(mergedAnthropic.some((m) => m.id === 'claude-sonnet-5-5'), true)
})

test('pickGeminiImageModels discovers active generateContent image models and ranks newest first', () => {
  const picked = pickGeminiImageModels([
    { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-2.5-flash-image', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.1-flash-image', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/imagen-3.0-generate-002', supportedGenerationMethods: ['predict'] },
    { name: 'models/gemini-3-pro-image-preview', supportedGenerationMethods: ['generateContent'] },
  ])

  assert.equal(picked[0], 'gemini-3.1-flash-image')
  assert.equal(picked.includes('imagen-3.0-generate-002'), false)
  assert.equal(picked.includes('gemini-2.5-flash'), false)
  assert.equal(picked.includes('gemini-2.5-flash-image'), true)
})

test('pickOpenAiImageModels selects active GPT Image models, ignores retired dall-e, and omits response_format', () => {
  const picked = pickOpenAiImageModels([
    { id: 'dall-e-3' },
    { id: 'gpt-image-1' },
    { id: 'gpt-image-2.6-flare' },
    { id: 'gpt-image-2.5-sunburst' },
    { id: 'gpt-5' },
  ])

  assert.equal(picked[0], 'gpt-image-2.6-flare')
  assert.equal(picked.includes('dall-e-3'), false)
  assert.equal(picked.includes('gpt-5'), false)

  const payload = buildOpenAiImagePayload('gpt-image-2.6-flare', 'Editorial studio art')
  assert.equal('response_format' in payload, false)
  assert.equal(payload.model, 'gpt-image-2.6-flare')
  assert.equal(payload.size, '1536x1024')

  assert.equal(
    pickMostActionableError([
      { model: 'gemini-3.1-flash-image', error: 'Quota exceeded for billing tier' },
      { model: 'gemini-2.5-flash-image', error: 'Model not found (404)' },
    ]),
    'gemini-3.1-flash-image: Quota exceeded for billing tier'
  )
})
