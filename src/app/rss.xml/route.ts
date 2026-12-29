import { getPublicPublishedBlogIndex } from '@/lib/data/public'
import { getSiteUrl } from '@/lib/seo/site'

export const revalidate = 3600

function escapeXml(value: string): string {
  return (value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function stripMarkdown(value: string): string {
  return (value || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function GET() {
  const siteUrl = getSiteUrl()
  const { data: posts } = await getPublicPublishedBlogIndex().catch(() => ({ data: [] }))
  const list = Array.isArray(posts) ? posts : []

  const itemsXml = list
    .filter((p) => p.slug && p.title)
    .slice(0, 50)
    .map((post) => {
      const link = `${siteUrl}/blog/${post.slug}`
      const pubDate = new Date(post.published_at || post.created_at || Date.now()).toUTCString()
      const description = escapeXml(stripMarkdown(post.excerpt || post.title || ''))
      const author = escapeXml(post.author || 'Abimbola Akinsanmi')

      return [
        '    <item>',
        `      <title>${escapeXml(post.title || 'Untitled')}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <dc:creator>${author}</dc:creator>`,
        `      <description>${description}</description>`,
        '    </item>',
      ].join('\n')
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Abimbola.AI — AI Systems Architecture &amp; Automation</title>
    <link>${escapeXml(`${siteUrl}/blog`)}</link>
    <description>Production RevOps schemas, self-hosted n8n stacks, ERP/accounting syncs, custom web engineering, and omnichannel AI architectures by Abimbola Akinsanmi.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${siteUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
