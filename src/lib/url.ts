/**
 * Client-and-server-safe URL and upload validation helpers.
 * Never imports server-only modules like next/headers.
 */

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  try {
    const parsed = new URL(rawUrl.trim())
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function sanitizeHref(rawUrl: string | null | undefined, fallback = '#'): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback
  const trimmed = rawUrl.trim()
  if (!trimmed) return fallback
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    if (trimmed.startsWith('//')) return fallback
    return trimmed
  }
  try {
    const parsed = new URL(trimmed)
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return trimmed
    }
  } catch {
    return fallback
  }
  return fallback
}

const NEXT_IMAGE_EXACT_HOSTS = new Set([
  'images.unsplash.com',
  'cdn.simpleicons.org',
  'avatars.githubusercontent.com',
  'lh3.googleusercontent.com',
])

/**
 * Returns true if the URL is safe to pass to `next/image` without triggering an
 * unhandled "hostname is not configured under images in your next.config" runtime crash.
 */
export function isWhitelistedNextImageUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  const trimmed = rawUrl.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true

  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.toLowerCase()
    if (parsed.protocol === 'https:') {
      if (NEXT_IMAGE_EXACT_HOSTS.has(host) || host.endsWith('.supabase.co')) {
        return true
      }
      const envSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (envSupabase) {
        try {
          if (new URL(envSupabase).hostname.toLowerCase() === host) return true
        } catch {
          // ignore malformed env
        }
      }
    }
    return false
  } catch {
    return false
  }
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
])

const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB

export function validateImageFile(file: File): string | null {
  if (!file) return 'No file provided'
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image file must be 5 MB or smaller'
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  if (
    !ALLOWED_IMAGE_EXTENSIONS.has(ext) ||
    !file.type ||
    !ALLOWED_IMAGE_MIME_TYPES.has(file.type)
  ) {
    return 'Only JPG, PNG, WebP, GIF, and AVIF images are allowed'
  }
  return null
}
