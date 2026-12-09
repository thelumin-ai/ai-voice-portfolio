import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { checkRateLimitAsync } from '@/lib/server/rateLimit'
import { safeFetchPublicHttps } from '@/lib/server/safeFetch'
import { getSiteUrl } from '@/lib/seo/site'
import {
  CURATED_NEWS_FEEDS,
  buildGoogleNewsSearchRssUrl,
  isSafePublicFeedUrl,
  parseRssOrAtomXml,
  type NewsFeedItem,
} from '@/lib/ai/rss'

export const maxDuration = 30

const MAX_XML_BYTES = 1_500_000
const MAX_CUSTOM_FEEDS = 8

interface FeedTarget {
  name: string
  url: string
}

async function fetchRssFeed(target: FeedTarget): Promise<{ items: NewsFeedItem[]; error?: string }> {
  if (!isSafePublicFeedUrl(target.url)) {
    return { items: [], error: `Blocked unsafe feed URL: ${target.name}` }
  }

  try {
    const { response, text, finalUrl } = await safeFetchPublicHttps(target.url, {
      headers: {
        'User-Agent': `AbimbolaAI-EditorialStudio/1.0 (+${getSiteUrl()})`,
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
      },
      timeoutMs: 7_500,
      maxBytes: MAX_XML_BYTES,
      allowRedirects: true,
    })

    if (!response.ok) {
      return { items: [], error: `${target.name} returned HTTP ${response.status}` }
    }

    if (finalUrl && !isSafePublicFeedUrl(finalUrl)) {
      return { items: [], error: `Blocked redirected feed URL for ${target.name}` }
    }

    const items = parseRssOrAtomXml(text, target.name)
    return { items }
  } catch (err) {
    console.warn(`Feed fetch failed for ${target.name}:`, err instanceof Error ? err.message : err)
    return {
      items: [],
      error: `${target.name}: Feed could not be loaded`,
    }
  }
}

async function fetchHackerNewsStories(query: string): Promise<NewsFeedItem[]> {
  try {
    const q = query.trim() || 'AI voice agent OR LLM OR ElevenLabs OR Vapi'
    const res = await fetch(
      `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
        q
      )}&tags=story&hitsPerPage=10`,
      { signal: AbortSignal.timeout(5_000), cache: 'no-store' }
    )
    if (!res.ok) return []
    const json = await res.json().catch(() => ({}))
    const hits = Array.isArray(json?.hits) ? json.hits : []

    const items: NewsFeedItem[] = []
    for (const hit of hits) {
      const title = typeof hit?.title === 'string' ? hit.title.trim() : ''
      const link =
        typeof hit?.url === 'string' && /^https?:\/\//i.test(hit.url)
          ? hit.url
          : hit?.objectID
          ? `https://news.ycombinator.com/item?id=${encodeURIComponent(String(hit.objectID))}`
          : ''
      if (!title || !link) continue
      const points = typeof hit?.points === 'number' ? hit.points : 0
      const comments = typeof hit?.num_comments === 'number' ? hit.num_comments : 0
      items.push({
        id: `hn:${hit.objectID || link}`,
        title,
        link,
        source: 'Hacker News',
        publishedAt:
          typeof hit?.created_at === 'string' ? hit.created_at : new Date().toISOString(),
        summary: `Trending Hacker News discussion (${points} pts, ${comments} comments).`,
      })
    }
    return items
  } catch {
    return []
  }
}

export async function POST(req: Request) {
  try {
    const originCheck = verifySameOriginRequest(req)
    if (!originCheck.ok) {
      return NextResponse.json({ error: originCheck.error }, { status: 403 })
    }

    const auth = await requireAdmin()
    if (auth.error || !auth.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rl = await checkRateLimitAsync(`admin-news-trends:${auth.user.id}`, 30, 15 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many news refresh requests. Please wait a few minutes.' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 160) : ''
    const category = typeof body?.category === 'string' ? body.category : 'all'
    const timeframe: '24h' | '7d' | '30d' =
      body?.timeframe === '24h' || body?.timeframe === '30d' ? body.timeframe : '7d'
    const rawCustomFeeds = Array.isArray(body?.customFeeds) ? body.customFeeds : []

    const customTargets: FeedTarget[] = []
    const rejectedCustomUrls: string[] = []
    for (const entry of rawCustomFeeds.slice(0, MAX_CUSTOM_FEEDS)) {
      const url = typeof entry === 'string' ? entry.trim() : typeof entry?.url === 'string' ? entry.url.trim() : ''
      if (!url) continue
      if (!isSafePublicFeedUrl(url)) {
        rejectedCustomUrls.push(url)
        continue
      }
      let hostLabel = 'Custom RSS'
      try {
        hostLabel = new URL(url).hostname.replace(/^www\./, '')
      } catch {
        // Use fallback label
      }
      const name =
        typeof entry === 'object' && entry && typeof entry.name === 'string' && entry.name.trim()
          ? entry.name.trim()
          : hostLabel
      customTargets.push({ name, url })
    }

    const targets: FeedTarget[] = []

    if (query) {
      targets.push({
        name: `Live News: ${query}`,
        url: buildGoogleNewsSearchRssUrl(query, timeframe),
      })
    } else if (category === 'custom') {
      targets.push(...customTargets)
    } else {
      const selectedCurated =
        category === 'all'
          ? CURATED_NEWS_FEEDS
          : CURATED_NEWS_FEEDS.filter((f) => f.category === category)
      targets.push(...selectedCurated.map((f) => ({ name: f.name, url: f.url })))
      if (category === 'all' && customTargets.length > 0) {
        targets.push(...customTargets)
      }
    }

    const includeHackerNews = Boolean(query) || category === 'all' || category === 'voice-ai' || category === 'tech'

    const [feedResults, hnItems] = await Promise.all([
      Promise.all(targets.map((t) => fetchRssFeed(t))),
      includeHackerNews ? fetchHackerNewsStories(query) : Promise.resolve([]),
    ])

    const allItems: NewsFeedItem[] = [...hnItems]
    const warnings: string[] = rejectedCustomUrls.map(
      (u) => `Skipped unsafe custom RSS URL (HTTPS public domain required): ${u}`
    )

    for (const res of feedResults) {
      if (res.error) warnings.push(res.error)
      allItems.push(...res.items)
    }

    // Deduplicate by normalized link & lowercase title, filter by timeframe if query/category active
    const cutoffMs =
      Date.now() -
      (timeframe === '24h' ? 2 : timeframe === '30d' ? 35 : 10) * 24 * 60 * 60 * 1000
    const seenKeys = new Set<string>()
    const deduped: NewsFeedItem[] = []

    for (const item of allItems) {
      const normTitle = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      if (!normTitle || seenKeys.has(item.link) || seenKeys.has(normTitle)) continue
      seenKeys.add(item.link)
      seenKeys.add(normTitle)
      deduped.push(item)
    }

    deduped.sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )

    // Prefer items within timeframe, but always return at least the freshest items if feeds are quieter
    const recentFiltered = deduped.filter(
      (item) => new Date(item.publishedAt).getTime() >= cutoffMs
    )
    const finalItems = (recentFiltered.length >= 6 ? recentFiltered : deduped).slice(0, 40)

    return NextResponse.json({
      items: finalItems,
      feedsChecked: targets.length + (includeHackerNews ? 1 : 0),
      warnings,
      fetchedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error fetching news trends:', error)
    return NextResponse.json(
      { error: 'Failed to fetch news trends' },
      { status: 500 }
    )
  }
}
