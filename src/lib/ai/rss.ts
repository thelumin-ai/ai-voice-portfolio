export interface CuratedFeedSource {
  id: string
  name: string
  category: 'voice-ai' | 'llms' | 'automation' | 'tech'
  url: string
}

export interface NewsFeedItem {
  id: string
  title: string
  link: string
  source: string
  publishedAt: string
  summary: string
}

export const CURATED_NEWS_FEEDS: CuratedFeedSource[] = [
  {
    id: 'voice-ai-news',
    name: 'Voice AI & Agents Pulse',
    category: 'voice-ai',
    url: 'https://news.google.com/rss/search?q=%22AI+voice+agents%22+OR+%22voice+AI%22+OR+ElevenLabs+OR+Vapi+OR+%22Retell+AI%22&hl=en-US&gl=US&ceid=US:en',
  },
  {
    id: 'call-center-ai',
    name: 'Call Center & IVR Automation',
    category: 'voice-ai',
    url: 'https://news.google.com/rss/search?q=%22conversational+IVR%22+OR+%22AI+receptionist%22+OR+%22contact+center+AI%22+OR+%22Twilio+AI%22&hl=en-US&gl=US&ceid=US:en',
  },
  {
    id: 'openai-news',
    name: 'OpenAI News',
    category: 'llms',
    url: 'https://openai.com/news/rss.xml',
  },
  {
    id: 'google-ai-blog',
    name: 'Google AI Blog',
    category: 'llms',
    url: 'https://blog.google/technology/ai/rss/',
  },
  {
    id: 'techcrunch-ai',
    name: 'TechCrunch AI',
    category: 'tech',
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
  },
  {
    id: 'venturebeat-ai',
    name: 'VentureBeat AI',
    category: 'tech',
    url: 'https://venturebeat.com/category/ai/feed/',
  },
  {
    id: 'theverge-ai',
    name: 'The Verge AI',
    category: 'tech',
    url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
  },
  {
    id: 'industry-automation',
    name: 'Business & Sales Automation',
    category: 'automation',
    url: 'https://news.google.com/rss/search?q=%22AI+agents%22+(%22real+estate%22+OR+%22home+services%22+OR+%22outbound+sales%22+OR+%22CRM+automation%22)&hl=en-US&gl=US&ceid=US:en',
  },
]

/**
 * Validates that an RSS/Atom feed URL is strictly public HTTPS and blocks localhost,
 * private IPv4/IPv6 ranges, link-local metadata IPs, and internal hostnames (SSRF defense).
 */
export function isSafePublicFeedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:') return false
    if (parsed.username || parsed.password) return false

    const host = parsed.hostname.toLowerCase()
    if (!host || !host.includes('.')) return false
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('[')
    ) {
      return false
    }

    // Block raw IPv4 private / loopback / link-local / CGNAT / multicast addresses
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
    if (ipv4Match) {
      const octets = ipv4Match.slice(1).map((n) => Number(n))
      if (octets.some((o) => Number.isNaN(o) || o < 0 || o > 255)) return false
      const [a, b] = octets
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127) ||
        a >= 224
      ) {
        return false
      }
    }

    return true
  } catch {
    return false
  }
}

export function buildGoogleNewsSearchRssUrl(
  query: string,
  timeframe: '24h' | '7d' | '30d' = '7d'
): string {
  const cleanQuery = query.trim().slice(0, 160)
  const whenToken = timeframe === '24h' ? 'when:1d' : timeframe === '30d' ? 'when:30d' : 'when:7d'
  const fullQuery = `${cleanQuery} ${whenToken}`.trim()
  return `https://news.google.com/rss/search?q=${encodeURIComponent(fullQuery)}&hl=en-US&gl=US&ceid=US:en`
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec)
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : ''
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : ''
    })
}

function stripHtmlToText(input: string): string {
  return decodeXmlEntities(input)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractTagContent(block: string, tagNames: string[]): string {
  for (const tag of tagNames) {
    const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i')
    const match = block.match(regex)
    if (match?.[1]) {
      return match[1].trim()
    }
  }
  return ''
}

function extractAtomLink(block: string): string {
  const altMatch = block.match(
    /<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i
  )
  if (altMatch?.[1]) return altMatch[1].trim()

  const hrefMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i)
  if (hrefMatch?.[1]) return hrefMatch[1].trim()

  return extractTagContent(block, ['link'])
}

function normalizeHttpLink(rawLink: string): string {
  const decoded = decodeXmlEntities(rawLink).trim()
  try {
    const parsed = new URL(decoded)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return ''
  } catch {
    return ''
  }
}

function toIsoDate(rawDate: string): string {
  if (!rawDate) return new Date().toISOString()
  const parsed = new Date(decodeXmlEntities(rawDate).trim())
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString()
  }
  return parsed.toISOString()
}

/**
 * Zero-dependency parser for RSS 2.0 (<item>) and Atom (<entry>) feeds.
 */
export function parseRssOrAtomXml(xml: string, fallbackSource = 'News Feed'): NewsFeedItem[] {
  if (!xml || typeof xml !== 'string') return []

  const channelTitleRaw = extractTagContent(
    xml.split(/<item[\s>]|<entry[\s>]/i)[0] || '',
    ['title']
  )
  const feedTitle = stripHtmlToText(channelTitleRaw) || fallbackSource

  const itemBlocks: string[] = []
  const rssRegex = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi
  let match: RegExpExecArray | null
  while ((match = rssRegex.exec(xml)) !== null) {
    itemBlocks.push(match[1])
  }

  if (itemBlocks.length === 0) {
    const atomRegex = /<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi
    while ((match = atomRegex.exec(xml)) !== null) {
      itemBlocks.push(match[1])
    }
  }

  const results: NewsFeedItem[] = []
  const seenLinks = new Set<string>()

  for (const block of itemBlocks) {
    const rawTitle = extractTagContent(block, ['title'])
    let title = stripHtmlToText(rawTitle)
    if (!title) continue

    const rawSourceTag = stripHtmlToText(extractTagContent(block, ['source']))
    let source = rawSourceTag || fallbackSource || feedTitle

    // Google News titles often end with " - Publisher Name"
    if (!rawSourceTag && title.includes(' - ')) {
      const lastDash = title.lastIndexOf(' - ')
      const trailingPublisher = title.slice(lastDash + 3).trim()
      if (trailingPublisher.length > 1 && trailingPublisher.length <= 45) {
        source = trailingPublisher
        title = title.slice(0, lastDash).trim()
      }
    } else if (rawSourceTag && title.endsWith(` - ${rawSourceTag}`)) {
      title = title.slice(0, title.length - ` - ${rawSourceTag}`.length).trim()
    }

    const link = normalizeHttpLink(extractAtomLink(block))
    if (!link || seenLinks.has(link)) continue
    seenLinks.add(link)

    const rawSummary = extractTagContent(block, [
      'description',
      'summary',
      'content:encoded',
      'content',
    ])
    let summary = stripHtmlToText(rawSummary)
    if (summary === title || summary.startsWith(title)) {
      summary = summary.slice(title.length).replace(/^[\s\-–—:]+/, '').trim()
    }
    if (summary.length > 300) {
      summary = `${summary.slice(0, 297).trim()}...`
    }

    const rawDate = extractTagContent(block, [
      'pubDate',
      'published',
      'updated',
      'dc:date',
    ])
    const publishedAt = toIsoDate(rawDate)

    results.push({
      id: `${source}:${link}`.slice(0, 220),
      title,
      link,
      source,
      publishedAt,
      summary,
    })
  }

  return results
}
