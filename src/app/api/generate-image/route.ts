import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { checkRateLimitAsync } from '@/lib/server/rateLimit'
import { getServerApiKeys } from '@/lib/server/secrets'
import { logEvent } from '@/lib/server/logger'

export const maxDuration = 60

async function generateWithGemini(apiKey: string, prompt: string) {
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
      signal: AbortSignal.timeout(45_000),
    }
  )

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error?.message || `Gemini HTTP ${response.status}`)
  }

  const parts = data?.candidates?.[0]?.content?.parts || []
  const imagePart = parts.find(
    (p: { inlineData?: { mimeType?: string; data?: string } }) =>
      typeof p?.inlineData?.mimeType === 'string' &&
      p.inlineData.mimeType.startsWith('image/') &&
      typeof p.inlineData.data === 'string'
  )

  if (!imagePart) {
    throw new Error('Gemini returned no image payload')
  }

  return {
    base64: imagePart.inlineData.data as string,
    mimeType: (imagePart.inlineData.mimeType as string) || 'image/png',
    provider: 'gemini',
  }
}

async function generateWithOpenAI(apiKey: string, prompt: string) {
  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-image-1',
      prompt,
      size: '1536x1024',
      quality: 'medium',
    }),
    signal: AbortSignal.timeout(50_000),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenAI HTTP ${response.status}`)
  }

  const b64 = data?.data?.[0]?.b64_json
  if (typeof b64 !== 'string' || !b64) {
    throw new Error('OpenAI returned no base64 image payload')
  }

  return {
    base64: b64,
    mimeType: 'image/png',
    provider: 'openai',
  }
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

    const rl = await checkRateLimitAsync(`admin-generate-image:${auth.user.id}`, 15, 15 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many image generation requests. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }

    if (prompt.length > 2000) {
      return NextResponse.json(
        { error: 'Prompt must be 2,000 characters or fewer' },
        { status: 400 }
      )
    }

    const keys = await getServerApiKeys()
    const hasGemini = Boolean(keys.gemini_api_key)
    const hasOpenAI = Boolean(keys.openai_api_key)

    if (!hasGemini && !hasOpenAI) {
      return NextResponse.json(
        {
          error:
            'Image generation requires either a Gemini API key or an OpenAI API key in Admin → Settings.',
        },
        { status: 400 }
      )
    }

    let lastError = 'Image generation failed'

    if (hasGemini) {
      try {
        const result = await generateWithGemini(keys.gemini_api_key, prompt)
        return NextResponse.json(result)
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Gemini image generation failed'
        logEvent('warn', 'api.generate_image.gemini_failed', { error: lastError })
      }
    }

    if (hasOpenAI) {
      try {
        const result = await generateWithOpenAI(keys.openai_api_key, prompt)
        return NextResponse.json(result)
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'OpenAI image generation failed'
        logEvent('warn', 'api.generate_image.openai_failed', { error: lastError })
      }
    }

    return NextResponse.json(
      { error: `Failed to generate image (${lastError}). Verify your Gemini or OpenAI API key and billing quota.` },
      { status: 502 }
    )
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
