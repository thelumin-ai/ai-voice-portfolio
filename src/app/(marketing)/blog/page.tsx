import {
    getPublicPublishedBlogIndex,
    getPublicSeoByPath,
    getPublicSiteAndContent,
} from "@/lib/data/public"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { isSafeHttpUrl } from "@/lib/url"
import { getFallbackBlogCover } from "@/lib/content/polish"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSiteUrl } from "@/lib/seo/site"
import { serializeJsonLd } from "@/lib/seo/jsonLd"
import { BlogIndexClient, type BlogIndexItem } from "@/components/blog/BlogIndexClient"
import type { BlogPostRecord } from "@/lib/types"

export const revalidate = 300;

function stripMarkdownPreview(text?: string | null): string {
    if (!text) return '';
    return text
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[`*_~#>]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function formatSafeDate(raw?: string | null): string {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
}

function isSafeImage(src?: string | null): boolean {
    if (!src) return false;
    const trimmed = src.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'));
}

export async function generateMetadata() {
    try {
        const seo = await getPublicSeoByPath('/blog');

        if (seo) {
            return buildPageMetadata({
                title: seo.title || "Blog & Insights",
                description:
                    seo.description ||
                    "Read architectures, engineering teardowns, and case studies across RevOps, workflow automation, self-hosted stacks, and AI systems.",
                canonicalPath: '/blog',
                keywords: seo.keywords,
                ogImageUrl: seo.og_image_url,
            });
        }
    } catch (error) {
        console.error("Error generating metadata for blog page:", error);
    }

    return buildPageMetadata({
        title: "Blog & Insights",
        description:
            "Read architectures, engineering teardowns, and case studies across RevOps, workflow automation, self-hosted stacks, and AI systems.",
        canonicalPath: '/blog',
    });
}

export default async function BlogIndexPage() {
    const [{ data: posts }, { settings, about, pages }] = await Promise.all([
        getPublicPublishedBlogIndex(),
        getPublicSiteAndContent(),
    ])
    const publishedPosts = (posts || []) as Partial<BlogPostRecord>[]
    const siteUrl = getSiteUrl()
    const brandName = settings?.admin_brand_name?.trim() || 'Abimbola.AI'
    const ownerName = about?.name?.trim() || 'Abimbola Akinsanmi'

    const indexItems: BlogIndexItem[] = publishedPosts
        .filter((p) => Boolean(p.slug && p.title))
        .map((post, idx) => {
            const rawAuthor = (post.author || '').trim()
            const displayAuthor = !rawAuthor || /^admin$/i.test(rawAuthor) ? ownerName : rawAuthor
            const rawExcerpt = stripMarkdownPreview(post.excerpt)
            const displayExcerpt =
                post.slug === 'ai-automation-market-trends-2026'
                    ? rawExcerpt.replace(/\b2024\b/g, '2026')
                    : rawExcerpt
            const resolvedCover = isSafeImage(post.cover_image_url)
                ? post.cover_image_url!.trim()
                : getFallbackBlogCover(post.slug, post.title)

            return {
                id: post.id || post.slug || `post-${idx}`,
                title: post.title || 'Untitled Article',
                slug: post.slug!,
                excerpt: displayExcerpt,
                author: displayAuthor,
                coverImageUrl: resolvedCover,
                formattedDate: formatSafeDate(post.published_at || post.created_at),
            }
        })

    const blogHeadingFull = `${pages.blog_title_prefix} ${pages.blog_title_highlight}`.trim()

    const blogJsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Blog',
                name: `${blogHeadingFull} — ${brandName}`,
                description: pages.blog_subtitle,
                url: `${siteUrl}/blog`,
                author: { '@type': 'Person', name: ownerName },
            },
            {
                '@type': 'ItemList',
                itemListElement: indexItems.slice(0, 20).map((item, idx) => ({
                    '@type': 'ListItem',
                    position: idx + 1,
                    name: item.title,
                    url: `${siteUrl}/blog/${item.slug}`,
                })),
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
                    { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteUrl}/blog` },
                ],
            },
        ],
    }

    return (
        <div className="bg-gray-50 dark:bg-zinc-950 min-h-screen pt-16 pb-16 font-sans transition-colors duration-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(blogJsonLd) }}
            />
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">

                {/* Breadcrumbs */}
                <nav aria-label="Breadcrumb" className="flex items-center text-sm text-gray-600 dark:text-gray-400 mb-8 transition-colors duration-300">
                    <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">Home</Link>
                    <ChevronRight className="h-4 w-4 mx-2" aria-hidden="true" />
                    <span className="text-black dark:text-white bg-black/5 dark:bg-white/10 px-2 py-1 rounded transition-colors duration-300">Blog</span>
                </nav>

                <div className="mb-10">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-black dark:text-white mb-4 transition-colors duration-300">
                        {pages.blog_title_prefix}{" "}
                        {pages.blog_title_highlight && (
                            <span className="text-blue-600 dark:text-blue-500">
                                {pages.blog_title_highlight}
                            </span>
                        )}
                    </h1>
                    <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 transition-colors duration-300">
                        {pages.blog_subtitle}
                    </p>
                </div>

                {indexItems.length === 0 ? (
                    <div className="text-center py-20 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 rounded-2xl">
                        <p className="text-gray-600 dark:text-gray-400">No published posts yet. Check back later!</p>
                    </div>
                ) : (
                    <BlogIndexClient posts={indexItems} />
                )}
            </div>
        </div>
    )
}
