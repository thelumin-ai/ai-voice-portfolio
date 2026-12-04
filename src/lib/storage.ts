import type { SupabaseClient } from '@supabase/supabase-js'

export function extractStoragePathFromUrl(
  url: string | null | undefined,
  bucket = 'portfolio_media'
): string | null {
  if (!url || typeof url !== 'string') return null
  const trimmed = url.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null

    // Enforce origin match against configured Supabase project URL when present
    const configuredSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
    if (configuredSupabaseUrl && !configuredSupabaseUrl.includes('placeholder.supabase.co')) {
      try {
        const expectedOrigin = new URL(configuredSupabaseUrl).origin
        if (parsed.origin !== expectedOrigin) return null
      } catch {
        return null
      }
    }

    const marker = `/storage/v1/object/public/${bucket}/`
    const idx = parsed.pathname.indexOf(marker)
    if (idx === -1) return null
    const relativePath = parsed.pathname.slice(idx + marker.length)
    if (!relativePath) return null

    const decoded = decodeURIComponent(relativePath)
    if (decoded.includes('..') || decoded.includes('\\') || decoded.startsWith('/')) {
      return null
    }
    return decoded
  } catch {
    return null
  }
}

export async function deleteStorageFileByUrl(
  supabase: SupabaseClient,
  url: string | null | undefined,
  bucket = 'portfolio_media'
): Promise<boolean> {
  const path = extractStoragePathFromUrl(url, bucket)
  if (!path) return false

  try {
    const { error } = await supabase.storage.from(bucket).remove([path])
    if (error) {
      console.error(`Failed to delete stale storage object "${path}":`, error.message)
      return false
    }
    return true
  } catch (err) {
    console.error(`Unexpected error deleting storage object "${path}":`, err)
    return false
  }
}
