import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { checkRateLimitAsync } from '@/lib/server/rateLimit'
import { getServerApiKeys } from '@/lib/server/secrets'
import { getSiteUrl } from '@/lib/seo/site'
import { getDefaultModelForProvider, type AiProviderId } from '@/lib/ai/models'
import { ensurePhotorealisticCoverPrompt } from '@/lib/admin/coverPrompt'

export const maxDuration = 60

const MODEL_ID_REGEX = /^[a-zA-Z0-9._:/-]{1,120}$/

interface SelectedNewsPayload {
  title: string
  source: string
  link: string
  publishedAt?: string
  summary?: string
}

interface EditorialBriefPayload {
  contentType?: string
  audience?: string
  tone?: string
  wordCount?: string
  seoKeyword?: string
  outline?: string
  ctaTarget?: string
  citeSources?: boolean
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim()
  const withoutOuterFence = trimmed
    .replace(/^```(?:json)?\s*\r?\n?/i, '')
    .replace(/\r?\n?```\s*$/i, '')
    .trim()

  try {
    return JSON.parse(withoutOuterFence)
  } catch {
    const start = withoutOuterFence.indexOf('{')
    const end = withoutOuterFence.lastIndexOf('}')
    if (start !== -1 && end > start) {
      return JSON.parse(withoutOuterFence.slice(start, end + 1))
    }
    throw new Error('Invalid JSON output')
  }
}

function sanitizeNewsList(raw: unknown): SelectedNewsPayload[] {
  if (!Array.isArray(raw)) return []
  const out: SelectedNewsPayload[] = []
  for (const item of raw.slice(0, 6)) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, 220) : ''
    const link = typeof rec.link === 'string' && /^https?:\/\//i.test(rec.link.trim()) ? rec.link.trim() : ''
    if (!title) continue
    out.push({
      title,
      source: typeof rec.source === 'string' ? rec.source.trim().slice(0, 80) : 'News',
      link,
      publishedAt: typeof rec.publishedAt === 'string' ? rec.publishedAt.slice(0, 32) : '',
      summary: typeof rec.summary === 'string' ? rec.summary.trim().slice(0, 320) : '',
    })
  }
  return out
}

function formatNewsContext(news: SelectedNewsPayload[]): string {
  if (news.length === 0) return ''
  const lines = news.map((n, idx) => {
    const datePart = n.publishedAt ? ` (${n.publishedAt.slice(0, 10)})` : ''
    const summaryPart = n.summary ? `\n   Summary: ${n.summary}` : ''
    const linkPart = n.link ? `\n   URL: ${n.link}` : ''
    return `${idx + 1}. "${n.title}" — ${n.source}${datePart}${summaryPart}${linkPart}`
  })
  return `\n\nRECENT NEWS & RSS SOURCE MATERIAL:\n${lines.join('\n')}`
}

async function callOpenAi(params: {
  apiKey: string
  model: string
  systemPrompt: string
  userPrompt: string
  useWebSearch: boolean
}): Promise<string> {
  const { apiKey, model, systemPrompt, userPrompt, useWebSearch } = params

  // When live web search is requested, try OpenAI Responses API with web_search_preview first
  if (useWebSearch) {
    try {
      const resp = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          tools: [{ type: 'web_search_preview' }],
          instructions: systemPrompt,
          input: userPrompt,
        }),
        signal: AbortSignal.timeout(55_000),
      })

      if (resp.ok) {
        const data = await resp.json().catch(() => ({}))
        if (typeof data?.output_text === 'string' && data.output_text.trim()) {
          return data.output_text
        }
        const outputItems = Array.isArray(data?.output) ? data.output : []
        for (const item of outputItems) {
          if (item?.type === 'message' && Array.isArray(item?.content)) {
            const textChunk = item.content.find(
              (c: { type?: string; text?: string }) =>
                (c.type === 'output_text' || c.type === 'text') && typeof c.text === 'string'
            )
            if (textChunk?.text) return textChunk.text
          }
        }
      }
    } catch {
      // Gracefully fall back to standard Chat Completions below
    }
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(55_000),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error?.message || `OpenAI API error (${response.status})`)
  }
  return data?.choices?.[0]?.message?.content || ''
}

async function callAnthropic(params: {
  apiKey: string
  model: string
  systemPrompt: string
  userPrompt: string
  useWebSearch: boolean
}): Promise<string> {
  const { apiKey, model, systemPrompt, userPrompt, useWebSearch } = params

  const makeRequest = async (withSearchTool: boolean) => {
    const payload: Record<string, unknown> = {
      model,
      max_tokens: 6000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }
    if (withSearchTool) {
      payload.tools = [
        {
          type: 'web_search_20250305',
          name: 'web_search',
          max_uses: 3,
        },
      ]
    }
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(55_000),
    })
  }

  let response = await makeRequest(useWebSearch)
  if (!response.ok && useWebSearch) {
    // Retry cleanly without web search tool if account/model does not enable it
    response = await makeRequest(false)
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error?.message || `Anthropic API error (${response.status})`)
  }

  const contentBlocks = Array.isArray(data?.content) ? data.content : []
  const textBlocks = contentBlocks
    .filter((block: { type?: string; text?: string }) => block?.type === 'text' && typeof block?.text === 'string')
    .map((block: { text: string }) => block.text)

  return textBlocks.join('\n').trim()
}

async function callGemini(params: {
  apiKey: string
  model: string
  systemPrompt: string
  userPrompt: string
  useWebSearch: boolean
}): Promise<string> {
  const { apiKey, model, systemPrompt, userPrompt, useWebSearch } = params

  const makeRequest = async (withGoogleSearch: boolean) => {
    const payload: Record<string, unknown> = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ parts: [{ text: userPrompt }] }],
    }
    if (withGoogleSearch) {
      payload.tools = [{ google_search: {} }]
    } else {
      payload.generationConfig = { responseMimeType: 'application/json' }
    }

    return fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(55_000),
      }
    )
  }

  let response = await makeRequest(useWebSearch)
  if (!response.ok && useWebSearch) {
    response = await makeRequest(false)
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error?.message || `Gemini API error (${response.status})`)
  }

  const parts = data?.candidates?.[0]?.content?.parts || []
  return parts
    .filter((p: { text?: unknown }) => typeof p?.text === 'string')
    .map((p: { text: string }) => p.text)
    .join('\n')
    .trim()
}

async function callOpenRouter(params: {
  apiKey: string
  model: string
  systemPrompt: string
  userPrompt: string
}): Promise<string> {
  const { apiKey, model, systemPrompt, userPrompt } = params
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': getSiteUrl(),
      'X-Title': 'Abimbola AI Editorial Studio',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(55_000),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error?.message || `OpenRouter API error (${response.status})`)
  }
  return data?.choices?.[0]?.message?.content || ''
}

export async function POST(req: Request) {
  try {
    const originCheck = verifySameOriginRequest(req)
    if (!originCheck.ok) {
      return NextResponse.json({ error: originCheck.error }, { status: 403 })
    }

    const auth = await requireAdmin()
    if (auth.error || !auth.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rl = await checkRateLimitAsync(`admin-generate-blog:${auth.user.id}`, 20, 15 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many generation requests. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    const mode: 'angles' | 'article' = body?.mode === 'angles' ? 'angles' : 'article'
    const rawProvider = typeof body?.provider === 'string' ? body.provider.trim().toLowerCase() : ''
    const provider: AiProviderId | '' =
      rawProvider === 'openai' ||
      rawProvider === 'anthropic' ||
      rawProvider === 'gemini' ||
      rawProvider === 'openrouter'
        ? rawProvider
        : ''

    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''
    const selectedNews = sanitizeNewsList(body?.selectedNews)
    const useWebSearch = Boolean(body?.useWebSearch)
    const rawBrief =
      body?.brief && typeof body.brief === 'object' ? (body.brief as Record<string, unknown>) : {}
    const brief: EditorialBriefPayload = {
      contentType:
        typeof rawBrief.contentType === 'string' ? rawBrief.contentType.trim().slice(0, 120) : undefined,
      audience:
        typeof rawBrief.audience === 'string' ? rawBrief.audience.trim().slice(0, 160) : undefined,
      tone: typeof rawBrief.tone === 'string' ? rawBrief.tone.trim().slice(0, 120) : undefined,
      wordCount:
        typeof rawBrief.wordCount === 'string' ? rawBrief.wordCount.trim().slice(0, 80) : undefined,
      seoKeyword:
        typeof rawBrief.seoKeyword === 'string' ? rawBrief.seoKeyword.trim().slice(0, 120) : undefined,
      outline:
        typeof rawBrief.outline === 'string' ? rawBrief.outline.trim().slice(0, 2000) : undefined,
      ctaTarget:
        typeof rawBrief.ctaTarget === 'string' ? rawBrief.ctaTarget.trim().slice(0, 40) : undefined,
      citeSources: typeof rawBrief.citeSources === 'boolean' ? rawBrief.citeSources : undefined,
    }

    if (!provider) {
      return NextResponse.json({ error: 'A valid AI provider is required' }, { status: 400 })
    }

    if (mode === 'article' && !prompt && selectedNews.length === 0) {
      return NextResponse.json(
        { error: 'Enter a topic/prompt or select at least one news story first' },
        { status: 400 }
      )
    }

    if (mode === 'angles' && !prompt && selectedNews.length === 0) {
      return NextResponse.json(
        { error: 'Select one or more news items or enter a topic to brainstorm angles' },
        { status: 400 }
      )
    }

    if (prompt.length > 6000) {
      return NextResponse.json(
        { error: 'Prompt must be 6,000 characters or fewer' },
        { status: 400 }
      )
    }

    const requestedModel = typeof body?.model === 'string' ? body.model.trim() : ''
    if (requestedModel && !MODEL_ID_REGEX.test(requestedModel)) {
      return NextResponse.json({ error: 'Invalid AI model identifier' }, { status: 400 })
    }
    const model = requestedModel || getDefaultModelForProvider(provider)
    const keys = await getServerApiKeys()
    const todayIso = new Date().toISOString().slice(0, 10)
    const newsBlock = formatNewsContext(selectedNews)

    let systemPrompt = ''
    let userPrompt = ''

    if (mode === 'angles') {
      systemPrompt = [
        `You are the Managing Editor for Abimbola Akinsanmi's AI Systems Architecture, RevOps & Automation Engineering blog (today's date: ${todayIso}).`,
        'Your job is to turn recent AI, RevOps, CRM, automation, and software engineering news stories into 3 sharp, non-generic, high-converting blog post pitches.',
        'Avoid clickbait fluff and generic titles like "Why Industries Should Embrace AI Now". Focus on concrete systems architecture trade-offs, clean data schemas, self-hosted economics, ERP/CRM reliability, or actionable engineering playbooks.',
        'Output ONLY a valid raw JSON object with this exact schema (no markdown code fences):',
        '{ "angles": [ { "title": "string", "hook": "1-2 sentence sharp hook", "angle": "e.g. News Breakdown / Contrarian Take / Playbook", "seoKeyword": "string", "outline": ["Section 1 heading + key point", "Section 2...", "Section 3...", "Section 4..."] } ] }',
      ].join('\n')

      userPrompt = [
        prompt ? `Topic focus / notes: ${prompt}` : 'Use the selected recent news below to propose 3 distinct article pitches.',
        brief.audience ? `Target audience: ${brief.audience}` : '',
        brief.contentType ? `Preferred format: ${brief.contentType}` : '',
        newsBlock,
      ]
        .filter(Boolean)
        .join('\n')
    } else {
      const ctaInstruction =
        brief.ctaTarget === 'playground'
          ? 'Include a natural closing CTA inviting readers to test live CRM-connected AI agent demos at `/playground`.'
          : brief.ctaTarget === 'use-cases'
          ? 'Include a natural closing CTA pointing readers to dedicated industry system blueprints at `/use-cases`.'
          : brief.ctaTarget === 'consultation'
          ? 'Include a natural closing CTA inviting readers to book a 1-on-1 systems audit at `/#consultation`.'
          : ''

      const citationInstruction =
        brief.citeSources !== false && selectedNews.length > 0
          ? 'Reference the provided recent news items accurately by publisher/event, weave inline Markdown links `[Source Name](url)` where relevant, and end with a concise `## Sources & Further Reading` bullet list linking the referenced articles.'
          : ''

      systemPrompt = [
        `You are an elite AI Systems Architect, RevOps & Automation Engineer writing for Abimbola.AI (today's date: ${todayIso}).`,
        'Write deeply practical, authoritative Markdown articles grounded in real recent events, engineering trade-offs (CRM data schemas, staging databases, webhook HMAC security, error-retry logic, self-hosted Docker/n8n stacks, ERP/accounting sync, Shopify/Next.js apps, and omnichannel AI agents), and specific examples.',
        'STRICT ANTI-CLICHÉ RULES: NEVER write generic AI filler phrases such as "In conclusion", "In today\'s fast-paced digital world", "isn\'t just an option—it\'s an imperative", "delve into", "revolutionize", "game-changer", or empty platitudes.',
        'Use crisp H2 (`##`) and H3 (`###`) headings, bullet lists, concrete scenarios, and short punchy paragraphs.',
        citationInstruction,
        ctaInstruction,
        'Output ONLY a raw JSON object with keys: "title", "slug" (lowercase hyphenated), "excerpt" (1-2 crisp sentences <= 180 chars), "content" (full Markdown article), and "coverImagePrompt" (a detailed, 100% PHOTOREALISTIC editorial magazine photography prompt in Bloomberg Businessweek / Fast Company style describing a real physical location, real human subject(s) in a candid moment matching this exact article\'s industry, authentic natural lighting, and 35mm f/1.8 camera framing for high blog click-through — STRICTLY FORBIDDEN: abstract art, 3D renders, glassmorphism, glowing neon/purple waves, holograms, glowing brains, sci-fi robots, or any text/words/letters/logos). Do NOT wrap the JSON in markdown fences.',
      ]
        .filter(Boolean)
        .join('\n')

      userPrompt = [
        prompt ? `Core topic & instructions:\n${prompt}` : 'Write an authoritative post synthesizing the selected recent news below.',
        brief.contentType ? `Editorial Format / Angle: ${brief.contentType}` : '',
        brief.audience ? `Target Audience: ${brief.audience}` : '',
        brief.tone ? `Voice & Tone: ${brief.tone}` : '',
        brief.wordCount ? `Target Depth / Word Count: ${brief.wordCount}` : '',
        brief.seoKeyword ? `Primary SEO Keyword to weave naturally: ${brief.seoKeyword}` : '',
        brief.outline ? `Requested Outline / Structure:\n${brief.outline}` : '',
        newsBlock,
      ]
        .filter(Boolean)
        .join('\n\n')
    }

    let rawOutput = ''

    if (provider === 'openai') {
      if (!keys.openai_api_key) {
        return NextResponse.json(
          { error: 'OpenAI API key not configured in Admin → Settings' },
          { status: 400 }
        )
      }
      rawOutput = await callOpenAi({
        apiKey: keys.openai_api_key,
        model,
        systemPrompt,
        userPrompt,
        useWebSearch,
      })
    } else if (provider === 'anthropic') {
      if (!keys.anthropic_api_key) {
        return NextResponse.json(
          { error: 'Anthropic API key not configured in Admin → Settings' },
          { status: 400 }
        )
      }
      rawOutput = await callAnthropic({
        apiKey: keys.anthropic_api_key,
        model,
        systemPrompt,
        userPrompt,
        useWebSearch,
      })
    } else if (provider === 'gemini') {
      if (!keys.gemini_api_key) {
        return NextResponse.json(
          { error: 'Gemini API key not configured in Admin → Settings' },
          { status: 400 }
        )
      }
      rawOutput = await callGemini({
        apiKey: keys.gemini_api_key,
        model,
        systemPrompt,
        userPrompt,
        useWebSearch,
      })
    } else if (provider === 'openrouter') {
      if (!keys.openrouter_api_key) {
        return NextResponse.json(
          { error: 'OpenRouter API key not configured in Admin → Settings' },
          { status: 400 }
        )
      }
      rawOutput = await callOpenRouter({
        apiKey: keys.openrouter_api_key,
        model,
        systemPrompt,
        userPrompt,
      })
    }

    if (!rawOutput) {
      return NextResponse.json(
        { error: 'AI returned an empty response. Try another model or retry.' },
        { status: 502 }
      )
    }

    try {
      const parsed = extractJsonObject(rawOutput)
      if (mode === 'angles') {
        const angles = Array.isArray(parsed.angles) ? parsed.angles : []
        return NextResponse.json({ angles, modelUsed: model })
      }
      const title = typeof parsed.title === 'string' ? parsed.title : ''
      const slug = typeof parsed.slug === 'string' ? parsed.slug : ''
      const excerpt = typeof parsed.excerpt === 'string' ? parsed.excerpt : ''
      const content = typeof parsed.content === 'string' ? parsed.content : ''
      const llmCoverPrompt =
        typeof parsed.coverImagePrompt === 'string' && parsed.coverImagePrompt.trim()
          ? parsed.coverImagePrompt.trim()
          : typeof parsed.cover_image_prompt === 'string' && parsed.cover_image_prompt.trim()
          ? parsed.cover_image_prompt.trim()
          : ''
      const rawCoverPrompt = ensurePhotorealisticCoverPrompt(llmCoverPrompt, {
        title,
        excerpt,
        content,
      })

      return NextResponse.json({
        title,
        slug,
        excerpt,
        content,
        coverImagePrompt: rawCoverPrompt,
        modelUsed: model,
      })
    } catch {
      console.error('Failed to parse JSON from AI:', rawOutput.slice(0, 600))
      return NextResponse.json(
        { error: 'AI did not return valid JSON format. Try again or switch model.' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('AI Generation Error:', error)
    return NextResponse.json(
      { error: 'AI generation failed. Check your provider key and model selection, then try again.' },
      { status: 500 }
    )
  }
}
