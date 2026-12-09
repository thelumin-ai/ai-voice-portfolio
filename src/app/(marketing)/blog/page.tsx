import { getPublicPublishedBlogIndex, getPublicSeoByPath } from "@/lib/data/public"
import Link from "next/link"
import { ChevronRight, Rss } from "lucide-react"
import { isSafeHttpUrl } from "@/lib/url"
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
                    "Read the latest insights, architectures, and case studies on AI Voice automation.",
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
            "Read the latest insights, architectures, and case studies on AI Voice automation.",
        canonicalPath: '/blog',
    });
}

export default async function BlogIndexPage() {
    const { data: posts } = await getPublicPublishedBlogIndex()
    const publishedPosts = (posts || []) as Partial<BlogPostRecord>[]
    const siteUrl = getSiteUrl()

    const indexItems: BlogIndexItem[] = publishedPosts
        .filter((p) => Boolean(p.slug && p.title))
        .map((post, idx) => ({
            id: post.id || post.slug || `post-${idx}`,
            title: post.title || 'Untitled Article',
            slug: post.slug!,
            excerpt: stripMarkdownPreview(post.excerpt),
            author: post.author || 'Abimbola Akinsanmi',
            coverImageUrl: isSafeImage(post.cover_image_url) ? post.cover_image_url!.trim() : null,
            formattedDate: formatSafeDate(post.published_at || post.created_at),
        }))

    const blogJsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Blog',
                name: 'Insights & Case Studies — Abimbola.AI',
                description:
                    'Thoughts, architectures, and deep dives into AI voice automation and workflow engineering.',
                url: `${siteUrl}/blog`,
                author: { '@type': 'Person', name: 'Abimbola Akinsanmi' },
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

                <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-extrabold text-black dark:text-white mb-4 transition-colors duration-300">
                            Insights &amp; <span className="text-blue-600 dark:text-blue-500">Case Studies</span>
                        </h1>
                        <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 transition-colors duration-300">
                            Architectures, engineering teardowns, and production lessons from AI voice deployments.
                        </p>
                    </div>
                    <Link
                        href="/rss.xml"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-xs font-semibold text-gray-700 dark:text-zinc-300 hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-400 transition-colors self-start sm:self-auto"
                    >
                        <Rss className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
                        <span>RSS Feed</span>
                    </Link>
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
