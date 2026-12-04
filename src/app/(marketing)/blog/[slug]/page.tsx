import { getBlogPostBySlug, getPublishedBlogIndex } from "@/app/admin/(protected)/blog/actions"
import Link from "next/link"
import Image from "next/image"
import { Calendar, User, ArrowLeft } from "lucide-react"
import { format } from "date-fns"
import { notFound } from "next/navigation"
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { serializeJsonLd } from "@/lib/seo/jsonLd"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSiteUrl } from "@/lib/seo/site"
import { isSafeHttpUrl } from "@/lib/url"

export const revalidate = 3600

export async function generateStaticParams() {
    try {
        const { data: posts } = await getPublishedBlogIndex()
        return (posts || [])
            .filter((p) => typeof p.slug === 'string' && p.slug.trim())
            .map((p) => ({ slug: p.slug }))
    } catch {
        return []
    }
}

function formatSafeLongDate(raw?: string | null): string {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '';
    return format(d, 'MMMM d, yyyy');
}

function isSafeImage(src?: string | null): boolean {
    if (!src) return false;
    const trimmed = src.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const resolvedParams = await params
    const { data: post } = await getBlogPostBySlug(resolvedParams.slug)

    if (!post) {
        return buildPageMetadata({
            title: 'Post Not Found | Abimbola.AI',
            description: 'The requested article could not be found.',
            canonicalPath: `/blog/${resolvedParams.slug}`,
            noIndex: true,
        })
    }

    const cleanDesc = (post.excerpt || '').replace(/[`*_~#>]+/g, '').trim() || post.title

    return buildPageMetadata({
        title: `${post.title} | Abimbola.AI`,
        description: cleanDesc,
        canonicalPath: `/blog/${resolvedParams.slug}`,
        ogImageUrl: isSafeImage(post.cover_image_url) ? post.cover_image_url : null,
        ogType: 'article',
    })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
    const resolvedParams = await params
    const { data: post } = await getBlogPostBySlug(resolvedParams.slug)

    if (!post) {
        notFound()
    }

    const dateStr = post.published_at || post.created_at;
    const modifiedStr = post.updated_at || dateStr;
    const formattedDate = formatSafeLongDate(dateStr);
    const hasSafeCover = isSafeImage(post.cover_image_url);
    const siteUrl = getSiteUrl();
    const postUrl = `${siteUrl}/blog/${resolvedParams.slug}`;
    const blogStructuredData = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BlogPosting',
                mainEntityOfPage: {
                    '@type': 'WebPage',
                    '@id': postUrl,
                },
                headline: post.title,
                description: (post.excerpt || '').replace(/[`*_~#>]+/g, '').trim(),
                url: postUrl,
                ...(dateStr ? { datePublished: dateStr } : {}),
                ...(modifiedStr ? { dateModified: modifiedStr } : {}),
                image: hasSafeCover ? post.cover_image_url : `${siteUrl}/og-image.png`,
                author: {
                    '@type': 'Person',
                    name: post.author || 'Abimbola Akinsanmi',
                    url: siteUrl,
                },
                publisher: {
                    '@type': 'Person',
                    name: 'Abimbola Akinsanmi',
                    url: siteUrl,
                },
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
                    { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteUrl}/blog` },
                    { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
                ],
            },
        ],
    };

    return (
        <div className="bg-white dark:bg-zinc-950 min-h-screen pt-16 pb-24 font-sans transition-colors duration-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(blogStructuredData) }}
            />
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">

                <Link href="/blog" className="inline-flex items-center text-sm text-gray-600 hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-400 mb-8 transition-colors">
                    <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" /> Back to Blog
                </Link>

                <article>
                    <header className="mb-10 text-center">
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-black dark:text-white mb-6 leading-tight transition-colors duration-300">
                            {post.title}
                        </h1>

                        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-600 dark:text-gray-400">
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
                    </header>

                    {hasSafeCover && (
                        <div className="relative w-full aspect-video rounded-2xl overflow-hidden mb-12 shadow-lg bg-gray-100 dark:bg-zinc-900">
                            <Image
                                src={post.cover_image_url!.trim()}
                                alt={post.title}
                                fill
                                sizes="(max-width: 768px) 100vw, 768px"
                                className="object-cover"
                                priority
                            />
                        </div>
                    )}

                    <div className="prose prose-lg dark:prose-invert prose-blue max-w-none prose-headings:font-bold prose-a:text-blue-700 dark:prose-a:text-blue-400 hover:prose-a:text-blue-600 prose-pre:overflow-x-auto transition-colors">
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                                // Demote markdown H1 headings inside article body to H2 so the page strictly maintains a single H1
                                h1: ({ children, ...props }) => <h2 {...props}>{children}</h2>,
                                table: (props) => (
                                    <div className="overflow-x-auto my-6">
                                        <table {...props} />
                                    </div>
                                ),
                            }}
                        >
                            {post.content}
                        </ReactMarkdown>
                    </div>
                </article>

            </div>
        </div>
    )
}
