import { getPublishedBlogIndex } from "@/app/admin/(protected)/blog/actions"
import Link from "next/link"
import Image from "next/image"
import { Calendar, ChevronRight, User } from "lucide-react"
import { format } from "date-fns"
import { getSeoSettings } from "@/app/admin/(protected)/seo/actions"
import { isSafeHttpUrl } from "@/lib/url"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSiteUrl } from "@/lib/seo/site"
import { serializeJsonLd } from "@/lib/seo/jsonLd"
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
    return format(d, 'MMM d, yyyy');
}

function isSafeImage(src?: string | null): boolean {
    if (!src) return false;
    const trimmed = src.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'));
}

export async function generateMetadata() {
    try {
        const { data: settings } = await getSeoSettings();
        const seo = settings?.find((s: { page_path?: string }) => s.page_path === '/blog');

        if (seo) {
            return buildPageMetadata({
                title: seo.title || "Blog & Insights | Abimbola.AI",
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
        title: "Blog & Insights | Abimbola.AI",
        description:
            "Read the latest insights, architectures, and case studies on AI Voice automation.",
        canonicalPath: '/blog',
    });
}

export default async function BlogIndexPage() {
    const { data: posts } = await getPublishedBlogIndex()
    const publishedPosts = posts || []
    const siteUrl = getSiteUrl()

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

                <div className="mb-12">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-black dark:text-white mb-4 transition-colors duration-300">
                        Insights &amp; <span className="text-blue-600 dark:text-blue-500">Case Studies</span>
                    </h1>
                    <p className="text-xl text-gray-600 dark:text-gray-400 transition-colors duration-300">
                        Thoughts, learnings, and deep dives into AI voice automation.
                    </p>
                </div>

                {publishedPosts.length === 0 ? (
                    <div className="text-center py-20 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 rounded-2xl">
                        <p className="text-gray-600 dark:text-gray-400">No published posts yet. Check back later!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {(publishedPosts as Partial<BlogPostRecord>[]).map((post) => {
                            const formattedDate = formatSafeDate(post.published_at || post.created_at);
                            const cleanExcerpt = stripMarkdownPreview(post.excerpt);
                            const hasCover = isSafeImage(post.cover_image_url);
                            return (
                                <Link href={`/blog/${post.slug}`} key={post.id || post.slug} className="group flex flex-col bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all duration-300 shadow-sm dark:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                                    {hasCover ? (
                                        <div className="relative w-full h-48 overflow-hidden bg-gray-100 dark:bg-zinc-800">
                                            <Image
                                                src={post.cover_image_url!.trim()}
                                                alt={post.title || 'Blog post cover'}
                                                fill
                                                sizes="(max-width: 768px) 100vw, 50vw"
                                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                        </div>
                                    ) : (
                                        <div className="w-full h-48 bg-gradient-to-br from-blue-600/10 via-indigo-500/10 to-purple-500/10 flex items-center justify-center">
                                            <span className="text-blue-700/50 dark:text-blue-400/50 text-4xl font-bold tracking-tight" aria-hidden="true">AI</span>
                                        </div>
                                    )}

                                    <div className="p-6 flex flex-col flex-grow">
                                        <h2 className="text-2xl font-bold text-black dark:text-white mb-3 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                                            {post.title}
                                        </h2>
                                        <p className="text-gray-600 dark:text-gray-400 mb-6 flex-grow line-clamp-3">
                                            {cleanExcerpt}
                                        </p>

                                        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mt-auto pt-4 border-t border-black/5 dark:border-white/5">
                                            <div className="flex items-center">
                                                <User className="w-4 h-4 mr-2" aria-hidden="true" />
                                                {post.author || 'Abimbola Akinsanmi'}
                                            </div>
                                            {formattedDate && (
                                                <div className="flex items-center">
                                                    <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
                                                    {formattedDate}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}
