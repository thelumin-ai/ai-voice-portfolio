import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { checkRateLimitAsync } from '@/lib/server/rateLimit'
import { getServerApiKeys } from '@/lib/server/secrets'
import {
  CURATED_AI_MODELS,
  mergeDiscoveredModels,
  type AiModelOption,
  type AiProviderId,
} from '@/lib/ai/models'

async function fetchOpenAiModels(apiKey: string): Promise<Array<{ id: string }>> {
  const res = await fetch('https://api.openai.com/v1/models', {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(6_000),
  })
  if (!res.ok) return []
  const json = await res.json().catch(() => ({}))
  const data = Array.isArray(json?.data) ? json.data : []
  return data
    .filter((item: { id?: unknown }) => typeof item?.id === 'string')
    .sort((a: { created?: number }, b: { created?: number }) => (b.created || 0) - (a.created || 0))
    .map((item: { id: string }) => ({ id: item.id }))
}

async function fetchAnthropicModels(
  apiKey: string
): Promise<Array<{ id: string; displayName?: string }>> {
  const res = await fetch('https://api.anthropic.com/v1/models?limit=50', {
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    signal: AbortSignal.timeout(6_000),
  })
  if (!res.ok) return []
  const json = await res.json().catch(() => ({}))
  const data = Array.isArray(json?.data) ? json.data : []
  return data
    .filter((item: { id?: unknown }) => typeof item?.id === 'string')
    .map((item: { id: string; display_name?: string }) => ({
      id: item.id,
      displayName: item.display_name,
    }))
}

async function fetchGeminiModels(
  apiKey: string
): Promise<Array<{ id: string; displayName?: string }>> {
  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',
    {
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(6_000),
    }
  )
  if (!res.ok) return []
  const json = await res.json().catch(() => ({}))
  const models = Array.isArray(json?.models) ? json.models : []
  return models
    .filter(
      (item: { name?: unknown; supportedGenerationMethods?: string[] }) =>
        typeof item?.name === 'string' &&
        (!Array.isArray(item.supportedGenerationMethods) ||
          item.supportedGenerationMethods.includes('generateContent'))
    )
    .map((item: { name: string; displayName?: string }) => ({
      id: item.name.replace(/^models\//, ''),
      displayName: item.displayName,
    }))
}

async function fetchOpenRouterModels(
  apiKey: string
): Promise<Array<{ id: string; displayName?: string }>> {
  const res = await fetch('https://openrouter.ai/api/v1/models', {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(6_000),
  })
  if (!res.ok) return []
  const json = await res.json().catch(() => ({}))
  const data = Array.isArray(json?.data) ? json.data : []
  return data
    .filter((item: { id?: unknown }) => typeof item?.id === 'string')
    .slice(0, 60)
    .map((item: { id: string; name?: string }) => ({
      id: item.id,
      displayName: item.name,
    }))
}

export async function GET(req: Request) {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rl = await checkRateLimitAsync(`admin-ai-models:${auth.user.id}`, 30, 15 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded. Try again shortly.' }, { status: 429 })
    }

    const url = new URL(req.url)
    const syncLive = url.searchParams.get('live') !== 'false'
    const keys = await getServerApiKeys()

    const configuredProviders: Record<AiProviderId, boolean> = {
      openai: Boolean(keys.openai_api_key),
      anthropic: Boolean(keys.anthropic_api_key),
      gemini: Boolean(keys.gemini_api_key),
      openrouter: Boolean(keys.openrouter_api_key),
    }

    const modelsByProvider: Record<AiProviderId, AiModelOption[]> = {
      openai: [...CURATED_AI_MODELS.openai],
      anthropic: [...CURATED_AI_MODELS.anthropic],
      gemini: [...CURATED_AI_MODELS.gemini],
      openrouter: [...CURATED_AI_MODELS.openrouter],
    }

    if (syncLive) {
      const [openaiLive, anthropicLive, geminiLive, openrouterLive] = await Promise.all([
        keys.openai_api_key ? fetchOpenAiModels(keys.openai_api_key).catch(() => []) : [],
        keys.anthropic_api_key ? fetchAnthropicModels(keys.anthropic_api_key).catch(() => []) : [],
        keys.gemini_api_key ? fetchGeminiModels(keys.gemini_api_key).catch(() => []) : [],
        keys.openrouter_api_key
          ? fetchOpenRouterModels(keys.openrouter_api_key).catch(() => [])
          : [],
      ])

      if (openaiLive.length > 0) {
        modelsByProvider.openai = mergeDiscoveredModels('openai', openaiLive)
      }
      if (anthropicLive.length > 0) {
        modelsByProvider.anthropic = mergeDiscoveredModels('anthropic', anthropicLive)
      }
      if (geminiLive.length > 0) {
        modelsByProvider.gemini = mergeDiscoveredModels('gemini', geminiLive)
      }
      if (openrouterLive.length > 0) {
        modelsByProvider.openrouter = mergeDiscoveredModels('openrouter', openrouterLive)
      }
    }

    return NextResponse.json({
      configuredProviders,
      modelsByProvider,
      syncedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error loading AI models:', error)
    return NextResponse.json(
      { error: 'Failed to load AI models' },
      { status: 500 }
    )
  }
}
