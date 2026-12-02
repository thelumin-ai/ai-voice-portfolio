export type AiProviderId = 'openai' | 'anthropic' | 'gemini' | 'openrouter'

export interface AiModelOption {
  id: string
  label: string
  provider: AiProviderId
  tier: 'flagship' | 'fast' | 'reasoning' | 'live'
  supportsWebSearch?: boolean
}

export const AI_PROVIDER_LABELS: Record<AiProviderId, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic (Claude)',
  gemini: 'Google Gemini',
  openrouter: 'OpenRouter',
}

export const CURATED_AI_MODELS: Record<AiProviderId, AiModelOption[]> = {
  openai: [
    {
      id: 'gpt-5',
      label: 'GPT-5 — Flagship Editorial & Reasoning',
      provider: 'openai',
      tier: 'flagship',
      supportsWebSearch: true,
    },
    {
      id: 'gpt-5-mini',
      label: 'GPT-5 Mini — Fast & Punchy',
      provider: 'openai',
      tier: 'fast',
      supportsWebSearch: true,
    },
    {
      id: 'gpt-4.1',
      label: 'GPT-4.1 — Long-Context Precision Writing',
      provider: 'openai',
      tier: 'flagship',
      supportsWebSearch: true,
    },
    {
      id: 'gpt-4.1-mini',
      label: 'GPT-4.1 Mini — Fast High-Accuracy',
      provider: 'openai',
      tier: 'fast',
      supportsWebSearch: true,
    },
    {
      id: 'gpt-4o',
      label: 'GPT-4o — Versatile Standard',
      provider: 'openai',
      tier: 'fast',
      supportsWebSearch: true,
    },
  ],
  anthropic: [
    {
      id: 'claude-sonnet-4-6',
      label: 'Claude Sonnet 4.6 — Sharpest Editorial Balance',
      provider: 'anthropic',
      tier: 'flagship',
      supportsWebSearch: true,
    },
    {
      id: 'claude-opus-4-6',
      label: 'Claude Opus 4.6 — Deep Thought Leadership',
      provider: 'anthropic',
      tier: 'reasoning',
      supportsWebSearch: true,
    },
    {
      id: 'claude-sonnet-4-5-20250929',
      label: 'Claude Sonnet 4.5 — Long-Form Copywriting',
      provider: 'anthropic',
      tier: 'flagship',
      supportsWebSearch: true,
    },
    {
      id: 'claude-haiku-4-5',
      label: 'Claude Haiku 4.5 — Rapid Drafting',
      provider: 'anthropic',
      tier: 'fast',
    },
  ],
  gemini: [
    {
      id: 'gemini-2.5-pro',
      label: 'Gemini 2.5 Pro — Deep Research & Analysis',
      provider: 'gemini',
      tier: 'flagship',
      supportsWebSearch: true,
    },
    {
      id: 'gemini-2.5-flash',
      label: 'Gemini 2.5 Flash — Fast + Google Search Grounding',
      provider: 'gemini',
      tier: 'fast',
      supportsWebSearch: true,
    },
    {
      id: 'gemini-3-pro-preview',
      label: 'Gemini 3 Pro Preview — Next-Gen Frontier',
      provider: 'gemini',
      tier: 'reasoning',
      supportsWebSearch: true,
    },
    {
      id: 'gemini-3-flash-preview',
      label: 'Gemini 3 Flash Preview — Ultra-Low Latency',
      provider: 'gemini',
      tier: 'fast',
      supportsWebSearch: true,
    },
  ],
  openrouter: [
    {
      id: 'perplexity/sonar-pro',
      label: 'Perplexity Sonar Pro — Live Web-Cited Research',
      provider: 'openrouter',
      tier: 'live',
      supportsWebSearch: true,
    },
    {
      id: 'deepseek/deepseek-r1',
      label: 'DeepSeek R1 — Technical Reasoning',
      provider: 'openrouter',
      tier: 'reasoning',
    },
    {
      id: 'x-ai/grok-3',
      label: 'xAI Grok 3 — Real-Time Tech Commentary',
      provider: 'openrouter',
      tier: 'flagship',
    },
    {
      id: 'anthropic/claude-sonnet-4',
      label: 'Claude Sonnet (via OpenRouter)',
      provider: 'openrouter',
      tier: 'flagship',
    },
  ],
}

export function getDefaultModelForProvider(provider: AiProviderId): string {
  return CURATED_AI_MODELS[provider]?.[0]?.id || 'gpt-4.1'
}

const EXCLUDED_OPENAI_FRAGMENTS = [
  'embedding',
  'whisper',
  'tts',
  'dall-e',
  'gpt-image',
  'moderation',
  'realtime',
  'transcribe',
  'audio',
  'babbage',
  'davinci',
  'search-api',
]

/**
 * Merges live provider `/models` IDs with curated defaults, filtering out non-text models
 * (embeddings, TTS, image, realtime audio) and sorting newest/curated models first.
 */
export function mergeDiscoveredModels(
  provider: AiProviderId,
  discoveredIds: Array<{ id: string; displayName?: string }>
): AiModelOption[] {
  const curated = CURATED_AI_MODELS[provider] || []
  const seen = new Set(curated.map((m) => m.id))
  const extras: AiModelOption[] = []

  for (const raw of discoveredIds) {
    const cleanId = raw.id.replace(/^models\//, '').trim()
    if (!cleanId || seen.has(cleanId)) continue

    const lower = cleanId.toLowerCase()
    if (provider === 'openai') {
      if (
        !lower.startsWith('gpt-') &&
        !lower.startsWith('o3') &&
        !lower.startsWith('o4')
      ) {
        continue
      }
      if (EXCLUDED_OPENAI_FRAGMENTS.some((frag) => lower.includes(frag))) {
        continue
      }
    } else if (provider === 'anthropic') {
      if (!lower.startsWith('claude-')) continue
    } else if (provider === 'gemini') {
      if (!lower.startsWith('gemini-')) continue
      if (
        lower.includes('embedding') ||
        lower.includes('imagen') ||
        lower.includes('tts') ||
        lower.includes('image') ||
        lower.includes('aqa')
      ) {
        continue
      }
    }

    seen.add(cleanId)
    extras.push({
      id: cleanId,
      label: raw.displayName ? `${raw.displayName} (${cleanId})` : `${cleanId} (Live Account Model)`,
      provider,
      tier: 'live',
      supportsWebSearch: provider === 'gemini' || provider === 'openai',
    })
  }

  return [...curated, ...extras.slice(0, 25)]
}
