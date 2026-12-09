import sanitizeHtml from 'sanitize-html'

const ALLOWED_TAGS = [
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
]

function isSafeLinkHref(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  try {
    const parsed = new URL(trimmed)
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    )
  } catch {
    return false
  }
}

/**
 * Strict AST-backed HTML sanitizer (via sanitize-html) for TipTap rich-text case study content.
 * Prevents tag-recombination XSS, strips scripts/styles/iframes/SVG/event handlers,
 * neutralizes unsafe link protocols, and hardens external links with noopener noreferrer.
 */
export function sanitizeRichHtml(rawHtml?: string | null): string {
  if (!rawHtml || typeof rawHtml !== 'string') return ''

  const cleaned = sanitizeHtml(rawHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    nonTextTags: [
      'script',
      'style',
      'textarea',
      'option',
      'noscript',
      'iframe',
      'object',
      'embed',
      'svg',
      'math',
      'template',
    ],
    transformTags: {
      a: (tagName, attribs) => {
        const rawHref = (attribs.href || '').trim()
        if (!isSafeLinkHref(rawHref)) {
          const empty: sanitizeHtml.Attributes = {}
          return { tagName, attribs: empty }
        }
        const isExternal = /^https?:\/\//i.test(rawHref)
        const nextAttribs: sanitizeHtml.Attributes = isExternal
          ? { href: rawHref, target: '_blank', rel: 'noopener noreferrer' }
          : { href: rawHref }
        return {
          tagName,
          attribs: nextAttribs,
        }
      },
    },
  })

  return cleaned.trim()
}
