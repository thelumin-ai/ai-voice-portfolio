import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { checkRateLimitAsync } from '@/lib/server/rateLimit'
import { getServerApiKeys } from '@/lib/server/secrets'
import { assertSafePublicHttpsUrl } from '@/lib/server/safeFetch'
import { getSiteUrl } from '@/lib/seo/site'
import { logEvent } from '@/lib/server/logger'

export const maxDuration = 60

interface GeneratedImagePayload {
  base64: string
  mimeType: string
  provider: 'gemini' | 'openai' | 'openrouter'
  model: string
}

const ALLOWED_FOLDERS = new Set(['blog', 'covers', 'use-cases', 'icons'])

function normalizeFolder(raw: unknown): string {
  if (typeof raw !== 'string') return 'covers'
  const clean = raw.trim().toLowerCase().replace(/^\/+|\/+$/g, '')
  return ALLOWED_FOLDERS.has(clean) ? clean : 'covers'
}

function parseDataImageUrl(url: string): { base64: string; mimeType: string } | null {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(url.trim())
  if (!match) return null
  return {
    mimeType: match[1].toLowerCase(),
    base64: match[2].replace(/\s+/g, ''),
  }
}

async function downloadRemoteImageAsBase64(
  rawUrl: string
): Promise<{ base64: string; mimeType: string }> {
  const check = await assertSafePublicHttpsUrl(rawUrl)
  if (!check.ok) {
    throw new Error(`Unsafe image URL: ${check.error}`)
  }
  const resp = await fetch(check.url, {
    redirect: 'error',
    signal: AbortSignal.timeout(20_000),
  })
  if (!resp.ok) {
    throw new Error(`Image download HTTP ${resp.status}`)
  }
  const contentType = (resp.headers.get('content-type') || 'image/png').split(';')[0].trim().toLowerCase()
  if (!contentType.startsWith('image/')) {
    throw new Error(`Unexpected image content-type: ${contentType}`)
  }
  const buf = Buffer.from(await resp.arrayBuffer())
  if (buf.byteLength === 0 || buf.byteLength > 10 * 1024 * 1024) {
    throw new Error('Generated image size out of bounds')
  }
  return {
    base64: buf.toString('base64'),
    mimeType: contentType,
  }
}

async function generateWithGeminiContentModel(
  apiKey: string,
  model: string,
  prompt: string
): Promise<GeneratedImagePayload> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
      signal: AbortSignal.timeout(40_000),
    }
  )

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error?.message || `Gemini ${model} HTTP ${response.status}`)
  }

  const parts = data?.candidates?.[0]?.content?.parts || []
  const imagePart = parts.find(
    (p: { inlineData?: { mimeType?: string; data?: string }; inline_data?: { mime_type?: string; data?: string } }) => {
      const inline = p?.inlineData || p?.inline_data
      const mime = (inline as { mimeType?: string; mime_type?: string } | undefined)?.mimeType ||
        (inline as { mimeType?: string; mime_type?: string } | undefined)?.mime_type
      return typeof mime === 'string' && mime.startsWith('image/') && typeof inline?.data === 'string'
    }
  )

  if (!imagePart) {
    throw new Error(`Gemini ${model} returned no image payload`)
  }

  const inline = imagePart.inlineData || imagePart.inline_data
  return {
    base64: inline.data as string,
    mimeType: (inline.mimeType || inline.mime_type || 'image/png') as string,
    provider: 'gemini',
    model,
  }
}

async function generateWithGeminiImagen(
  apiKey: string,
  prompt: string
): Promise<GeneratedImagePayload> {
  const model = 'imagen-3.0-generate-002'
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:predict`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { sampleCount: 1, aspectRatio: '16:9' },
      }),
      signal: AbortSignal.timeout(40_000),
    }
  )

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error?.message || `Imagen HTTP ${response.status}`)
  }

  const pred = data?.predictions?.[0]
  if (typeof pred?.bytesBase64Encoded !== 'string' || !pred.bytesBase64Encoded) {
    throw new Error('Imagen returned no image bytes')
  }

  return {
    base64: pred.bytesBase64Encoded,
    mimeType: (typeof pred.mimeType === 'string' && pred.mimeType) || 'image/png',
    provider: 'gemini',
    model,
  }
}

async function generateWithGemini(apiKey: string, prompt: string): Promise<GeneratedImagePayload> {
  const attempts: Array<() => Promise<GeneratedImagePayload>> = [
    () => generateWithGeminiContentModel(apiKey, 'gemini-2.5-flash-image', prompt),
    () => generateWithGeminiContentModel(apiKey, 'gemini-2.0-flash-preview-image-generation', prompt),
    () => generateWithGeminiImagen(apiKey, prompt),
  ]

  let lastErr = 'Gemini image generation failed'
  for (const run of attempts) {
    try {
      return await run()
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err)
    }
  }
  throw new Error(lastErr)
}

async function generateWithOpenAIModel(
  apiKey: string,
  model: 'gpt-image-1' | 'dall-e-3',
  prompt: string
): Promise<GeneratedImagePayload> {
  const payload =
    model === 'gpt-image-1'
      ? {
          model: 'gpt-image-1',
          prompt,
          size: '1536x1024',
          quality: 'medium',
        }
      : {
          model: 'dall-e-3',
          prompt,
          size: '1792x1024',
          quality: 'standard',
          response_format: 'b64_json',
        }

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenAI ${model} HTTP ${response.status}`)
  }

  const first = data?.data?.[0]
  if (typeof first?.b64_json === 'string' && first.b64_json) {
    return {
      base64: first.b64_json,
      mimeType: 'image/png',
      provider: 'openai',
      model,
    }
  }

  if (typeof first?.url === 'string' && first.url) {
    const downloaded = await downloadRemoteImageAsBase64(first.url)
    return {
      ...downloaded,
      provider: 'openai',
      model,
    }
  }

  throw new Error(`OpenAI ${model} returned no image payload`)
}

async function generateWithOpenAI(apiKey: string, prompt: string): Promise<GeneratedImagePayload> {
  try {
    return await generateWithOpenAIModel(apiKey, 'gpt-image-1', prompt)
  } catch (err1) {
    const msg1 = err1 instanceof Error ? err1.message : String(err1)
    logEvent('warn', 'api.generate_image.openai_gpt_image_1_failed', { error: msg1 })
    // Fallback to dall-e-3 (works on unverified OpenAI orgs where gpt-image-1 returns 403)
    return await generateWithOpenAIModel(apiKey, 'dall-e-3', prompt)
  }
}

async function generateWithOpenRouterModel(
  apiKey: string,
  model: string,
  prompt: string
): Promise<GeneratedImagePayload> {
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
      modalities: ['image', 'text'],
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(45_000),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenRouter ${model} HTTP ${response.status}`)
  }

  const msg = data?.choices?.[0]?.message
  const images = Array.isArray(msg?.images) ? msg.images : []
  const firstImageUrl: string | undefined =
    images[0]?.image_url?.url || images[0]?.imageUrl?.url || images[0]?.url

  if (typeof firstImageUrl === 'string' && firstImageUrl) {
    const parsedData = parseDataImageUrl(firstImageUrl)
    if (parsedData) {
      return { ...parsedData, provider: 'openrouter', model }
    }
    if (/^https:\/\//i.test(firstImageUrl)) {
      const downloaded = await downloadRemoteImageAsBase64(firstImageUrl)
      return { ...downloaded, provider: 'openrouter', model }
    }
  }

  // Some OpenRouter models return multimodal content arrays with image_url blocks
  if (Array.isArray(msg?.content)) {
    for (const block of msg.content) {
      const candidateUrl = block?.image_url?.url || block?.url
      if (typeof candidateUrl === 'string') {
        const parsedData = parseDataImageUrl(candidateUrl)
        if (parsedData) {
          return { ...parsedData, provider: 'openrouter', model }
        }
      }
    }
  }

  throw new Error(`OpenRouter ${model} returned no image payload`)
}

async function generateWithOpenRouter(
  apiKey: string,
  prompt: string
): Promise<GeneratedImagePayload> {
  const models = ['google/gemini-2.5-flash-image', 'openai/gpt-5-image-mini']
  let lastErr = 'OpenRouter image generation failed'
  for (const model of models) {
    try {
      return await generateWithOpenRouterModel(apiKey, model, prompt)
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err)
    }
  }
  throw new Error(lastErr)
}

export async function POST(req: Request) {
  try {
    const originCheck = verifySameOriginRequest(req)
    if (!originCheck.ok) {
      return NextResponse.json({ error: originCheck.error }, { status: 403 })
    }

    const auth = await requireAdmin()
    if (auth.error || !auth.user || !auth.supabase) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rl = await checkRateLimitAsync(`admin-generate-image:${auth.user.id}`, 15, 15 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many image generation requests. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''
    const folder = normalizeFolder(body?.folder)

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }

    if (prompt.length > 2500) {
      return NextResponse.json(
        { error: 'Prompt must be 2,500 characters or fewer' },
        { status: 400 }
      )
    }

    const keys = await getServerApiKeys()
    const hasGemini = Boolean(keys.gemini_api_key)
    const hasOpenAI = Boolean(keys.openai_api_key)
    const hasOpenRouter = Boolean(keys.openrouter_api_key)

    if (!hasGemini && !hasOpenAI && !hasOpenRouter) {
      return NextResponse.json(
        {
          error:
            'Image generation requires a Gemini, OpenAI, or OpenRouter API key in Admin → Settings.',
        },
        { status: 400 }
      )
    }

    const providerErrors: string[] = []
    let generated: GeneratedImagePayload | null = null

    if (hasGemini && !generated) {
      try {
        generated = await generateWithGemini(keys.gemini_api_key, prompt)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gemini image generation failed'
        providerErrors.push(`Gemini: ${msg}`)
        logEvent('warn', 'api.generate_image.gemini_failed', { error: msg })
      }
    }

    if (hasOpenAI && !generated) {
      try {
        generated = await generateWithOpenAI(keys.openai_api_key, prompt)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'OpenAI image generation failed'
        providerErrors.push(`OpenAI: ${msg}`)
        logEvent('warn', 'api.generate_image.openai_failed', { error: msg })
      }
    }

    if (hasOpenRouter && !generated) {
      try {
        generated = await generateWithOpenRouter(keys.openrouter_api_key, prompt)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'OpenRouter image generation failed'
        providerErrors.push(`OpenRouter: ${msg}`)
        logEvent('warn', 'api.generate_image.openrouter_failed', { error: msg })
      }
    }

    if (!generated) {
      return NextResponse.json(
        {
          error: `Failed to generate image (${providerErrors.join(' | ')}). Verify your API key and billing quota in Admin → Settings.`,
        },
        { status: 502 }
      )
    }

    // Upload directly to Supabase Storage on the server using the authenticated admin client
    // (avoids browser CSP `connect-src data:` blocks and browser Storage RLS JWT mismatches)
    const mimeExt =
      (generated.mimeType.split('/')[1] || 'png')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .replace('jpeg', 'jpg') || 'png'
    const unique = crypto.randomUUID().slice(0, 8)
    const fileName = `ai-cover-${Date.now()}-${unique}.${mimeExt}`
    const filePath = `${folder}/${fileName}`
    const buffer = Buffer.from(generated.base64, 'base64')

    const { error: uploadError } = await auth.supabase.storage
      .from('portfolio_media')
      .upload(filePath, buffer, {
        contentType: generated.mimeType || 'image/png',
        upsert: false,
      })

    if (!uploadError) {
      const { data: publicData } = auth.supabase.storage
        .from('portfolio_media')
        .getPublicUrl(filePath)
      return NextResponse.json({
        publicUrl: publicData.publicUrl,
        provider: generated.provider,
        model: generated.model,
      })
    }

    logEvent('warn', 'api.generate_image.server_upload_failed', {
      error: uploadError.message || 'Storage upload failed',
    })

    // Return base64 fallback so client can attempt upload if server lacked bucket permission
    return NextResponse.json({
      base64: generated.base64,
      mimeType: generated.mimeType,
      provider: generated.provider,
      model: generated.model,
      uploadWarning: uploadError.message || 'Server storage upload failed',
    })
  } catch (error) {
    logEvent('error', 'api.generate_image.error', {
      error: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json(
      { error: 'Failed to generate image. Please try again.' },
      { status: 500 }
    )
  }
}
