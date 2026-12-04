const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'code',
  'pre',
  'hr',
  'a',
])

const VOID_TAGS = new Set(['br', 'hr'])

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function isSafeLinkHref(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:'
  } catch {
    return false
  }
}

/**
 * Strict allowlist HTML sanitizer for TipTap rich-text case study content.
 * Strips scripts, styles, iframes, event handlers, javascript: links, and unknown tags.
 */
export function sanitizeRichHtml(rawHtml?: string | null): string {
  if (!rawHtml || typeof rawHtml !== 'string') return ''

  // Remove dangerous block tags together with their contents
  let cleaned = rawHtml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|svg|math|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|math|noscript|template)[^>]*\/?>/gi, '')

  // Sanitize remaining HTML tags against the strict allowlist
  cleaned = cleaned.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (fullMatch, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase()
    const isClosing = fullMatch.startsWith('</')

    if (!ALLOWED_TAGS.has(tag)) {
      return ''
    }

    if (isClosing) {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`
    }

    if (VOID_TAGS.has(tag)) {
      return `<${tag} />`
    }

    if (tag === 'a') {
      const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i)
      const rawHref = (hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? '').trim()
      if (!isSafeLinkHref(rawHref)) {
        return '<a>'
      }
      const isExternal = /^https?:\/\//i.test(rawHref)
      return isExternal
        ? `<a href="${escapeAttr(rawHref)}" target="_blank" rel="noopener noreferrer">`
        : `<a href="${escapeAttr(rawHref)}">`
    }

    return `<${tag}>`
  })

  return cleaned.trim()
}
