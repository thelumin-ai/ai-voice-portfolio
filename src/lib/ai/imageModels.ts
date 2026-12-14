/**
 * Dynamic discovery, filtering, ranking, and payload builders for modern
 * Gemini, OpenAI, and OpenRouter image generation models.
 */

export const CURATED_GEMINI_IMAGE_MODELS = [
  'gemini-3.1-flash-image',
  'gemini-3.1-flash-image-preview',
  'gemini-3.1-flash-lite-image',
  'gemini-3-pro-image-preview',
  'gemini-2.5-flash-image',
] as const

export const CURATED_OPENAI_IMAGE_MODELS = [
  'gpt-image-2.6-flare',
  'gpt-image-2.6-sunburst',
  'gpt-image-2.5-flare',
  'gpt-image-2.5-sunburst',
  'gpt-image-2',
  'gpt-image-1',
] as const

export const CURATED_OPENROUTER_IMAGE_MODELS = [
  'google/gemini-3.1-flash-image',
  'google/gemini-2.5-flash-image',
  'openai/gpt-image-2.5-flare',
  'black-forest-labs/flux.2-pro',
] as const

function extractNumericVersion(id: string): number {
  const m = /(\d+(?:\.\d+)?)/.exec(id)
  return m ? Number.parseFloat(m[1]) || 0 : 0
}

export interface RawGeminiModelEntry {
  name?: string
  supportedGenerationMethods?: string[]
}

/**
 * Filters and ranks live Gemini `v1beta/models` entries to find active
 * native multimodal image generation models supporting `generateContent`.
 */
export function pickGeminiImageModels(
  rawModels: RawGeminiModelEntry[] | null | undefined,
  maxModels = 4
): string[] {
  const discovered: string[] = []
  if (Array.isArray(rawModels)) {
    for (const entry of rawModels) {
      const rawName = typeof entry?.name === 'string' ? entry.name.trim() : ''
      if (!rawName) continue
      const id = rawName.replace(/^models\//i, '')
      const lower = id.toLowerCase()
      const methods = Array.isArray(entry?.supportedGenerationMethods)
        ? entry.supportedGenerationMethods
        : []

      if (!methods.includes('generateContent')) continue
      if (!lower.includes('image')) continue
      if (
        lower.includes('embedding') ||
        lower.includes('tts') ||
        lower.includes('audio') ||
        lower.includes('aqa') ||
        lower.includes('veo')
      ) {
        continue
      }
      discovered.push(id)
    }
  }

  if (discovered.length === 0) {
    return [...CURATED_GEMINI_IMAGE_MODELS].slice(0, maxModels)
  }

  const scoreGemini = (id: string): number => {
    const lower = id.toLowerCase()
    let score = extractNumericVersion(lower) * 100
    if (lower.includes('flash')) score += 20
    if (lower.includes('lite')) score -= 5
    if (lower.includes('preview') || lower.includes('exp')) score -= 8
    return score
  }

  const unique = Array.from(new Set(discovered)).sort((a, b) => scoreGemini(b) - scoreGemini(a))
  return unique.slice(0, maxModels)
}

export interface RawOpenAiModelEntry {
  id?: string
}

/**
 * Filters and ranks live OpenAI `/v1/models` entries to find active GPT Image
 * models (never selecting retired `dall-e-*` models).
 */
export function pickOpenAiImageModels(
  rawModels: RawOpenAiModelEntry[] | null | undefined,
  maxModels = 4
): string[] {
  const discovered: string[] = []
  if (Array.isArray(rawModels)) {
    for (const entry of rawModels) {
      const id = typeof entry?.id === 'string' ? entry.id.trim() : ''
      if (!id) continue
      const lower = id.toLowerCase()
      if (!lower.startsWith('gpt-image-') && !lower.startsWith('chatgpt-image-')) continue
      if (lower.includes('realtime') || lower.includes('audio') || lower.includes('embedding')) continue
      discovered.push(id)
    }
  }

  if (discovered.length === 0) {
    return [...CURATED_OPENAI_IMAGE_MODELS].slice(0, maxModels)
  }

  const scoreOpenAi = (id: string): number => {
    const lower = id.toLowerCase()
    let score = extractNumericVersion(lower) * 100
    if (lower.includes('flare')) score += 15
    if (lower.includes('sunburst')) score += 10
    if (lower.includes('mini')) score -= 4
    if (lower.includes('latest')) score += 5
    return score
  }

  const unique = Array.from(new Set(discovered)).sort((a, b) => scoreOpenAi(b) - scoreOpenAi(a))
  return unique.slice(0, maxModels)
}

/**
 * Builds a clean OpenAI `/v1/images/generations` payload for GPT Image models.
 * Deliberately omits `response_format`, which GPT Image models reject as an
 * unknown parameter (they return `b64_json` natively).
 */
export function buildOpenAiImagePayload(
  model: string,
  prompt: string,
  options: { includeSize?: boolean } = { includeSize: true }
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    model,
    prompt,
    n: 1,
  }
  if (options.includeSize !== false) {
    payload.size = '1536x1024'
  }
  return payload
}

/**
 * Picks the most actionable error message from a sequence of model attempts,
 * preferring quota/billing/auth errors over generic 404 model-not-found errors.
 */
export function pickMostActionableError(attempts: Array<{ model: string; error: string }>): string {
  if (attempts.length === 0) return 'Image generation failed'
  const meaningful = attempts.find(
    (a) => !/not found|does not exist|not supported|unknown model|404/i.test(a.error)
  )
  const chosen = meaningful || attempts[0]
  return `${chosen.model}: ${chosen.error}`
}
