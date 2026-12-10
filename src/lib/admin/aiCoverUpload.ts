import type { SupabaseClient } from '@supabase/supabase-js'

function base64ToBlob(base64: string, mimeType: string): Blob {
  // Decode base64 directly without calling `fetch("data:...")`, which is blocked
  // by strict admin Content-Security-Policy (`connect-src`).
  const clean = base64.replace(/\s+/g, '')
  const binary = window.atob(clean)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mimeType })
}

/**
 * Generates an AI cover image via `/api/generate-image` (Gemini, OpenAI, or OpenRouter)
 * and uploads it into Supabase Storage (`portfolio_media/<folder>/...`).
 * Uses the server-uploaded `publicUrl` when available, with a CSP-safe client fallback.
 */
export async function generateAndUploadAiCover(params: {
  supabase: SupabaseClient
  prompt: string
  folder?: string
}): Promise<{ publicUrl: string; provider?: string; model?: string }> {
  const folder = (params.folder || 'covers').replace(/^\/+|\/+$/g, '')

  const response = await fetch('/api/generate-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: params.prompt, folder }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || `Failed to generate image (HTTP ${response.status})`)
  }

  // Preferred path: server already uploaded directly to Supabase Storage
  if (typeof data.publicUrl === 'string' && data.publicUrl.trim()) {
    return {
      publicUrl: data.publicUrl.trim(),
      provider: typeof data.provider === 'string' ? data.provider : undefined,
      model: typeof data.model === 'string' ? data.model : undefined,
    }
  }

  if (typeof data.base64 !== 'string' || !data.base64) {
    throw new Error(data.uploadWarning || 'Image generation returned no image data')
  }

  const mimeType = typeof data.mimeType === 'string' && data.mimeType ? data.mimeType : 'image/png'
  const blob = base64ToBlob(data.base64, mimeType)
  const mimeExt =
    (mimeType.split('/')[1] || 'png')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace('jpeg', 'jpg') || 'png'

  const unique =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  const fileName = `ai-cover-${Date.now()}-${unique}.${mimeExt}`
  const file = new File([blob], fileName, { type: mimeType })

  const filePath = `${folder}/${fileName}`
  const { error: uploadError } = await params.supabase.storage
    .from('portfolio_media')
    .upload(filePath, file)

  if (uploadError) {
    throw new Error(
      uploadError.message ||
        data.uploadWarning ||
        'Generated image could not be uploaded to Supabase Storage'
    )
  }

  const { data: publicData } = params.supabase.storage
    .from('portfolio_media')
    .getPublicUrl(filePath)

  return {
    publicUrl: publicData.publicUrl,
    provider: typeof data.provider === 'string' ? data.provider : undefined,
    model: typeof data.model === 'string' ? data.model : undefined,
  }
}
