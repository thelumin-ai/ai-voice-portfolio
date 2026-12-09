import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Generates an AI cover image via `/api/generate-image` (Gemini with OpenAI fallback)
 * and uploads it directly into Supabase Storage (`portfolio_media/<folder>/...`).
 */
export async function generateAndUploadAiCover(params: {
  supabase: SupabaseClient
  prompt: string
  folder?: string
}): Promise<{ publicUrl: string; provider?: string }> {
  const response = await fetch('/api/generate-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: params.prompt }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || 'Failed to generate image')
  }

  const res = await fetch(`data:${data.mimeType};base64,${data.base64}`)
  const blob = await res.blob()
  const mimeExt =
    (String(data.mimeType || 'image/png').split('/')[1] || 'png')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'png'

  const unique =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  const fileName = `ai-cover-${Date.now()}-${unique}.${mimeExt}`
  const file = new File([blob], fileName, { type: data.mimeType || 'image/png' })

  const folder = (params.folder || 'covers').replace(/^\/+|\/+$/g, '')
  const filePath = `${folder}/${fileName}`
  const { error: uploadError } = await params.supabase.storage
    .from('portfolio_media')
    .upload(filePath, file)

  if (uploadError) {
    throw uploadError
  }

  const { data: publicData } = params.supabase.storage
    .from('portfolio_media')
    .getPublicUrl(filePath)

  return { publicUrl: publicData.publicUrl, provider: data.provider }
}
