import {
    getPublicBlogPostBySlug,
    getPublicPublishedBlogIndex,
    getPublicSiteAndContent,
} from "@/lib/data/public"
import Link from "next/link"
import { Calendar, User, ArrowLeft, Clock, ChevronRight, ArrowRight, PhoneCall } from "lucide-react"
import { SafeImage } from "@/components/SafeImage"
import { notFound } from "next/navigation"
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { serializeJsonLd } from "@/lib/seo/jsonLd"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSiteUrl, resolveConsultationLink } from "@/lib/seo/site"
import { isSafeHttpUrl } from "@/lib/url"
import { getFallbackBlogCover, polishBlogContent } from "@/lib/content/polish"
import { slugifyText } from "@/lib/slug"
import {
    BlogShareBar,
    BlogTableOfContents,
    CopyCodeBlock,
    type TocHeading,
} from "@/components/blog/BlogReaderExtras"
import type { ReactNode } from "react"

export const revalidate = 3600

export async function generateStaticParams() {
    try {
        const { data: posts } = await getPublicPublishedBlogIndex()
        return (posts || [])
            .filter((p) => typeof p.slug === 'string' && p.slug.trim())
            .map((p) => ({ slug: p.slug }))
    } catch {
        return []
    }
}

function formatSafeLongDate(raw?: string | null): string {
    if (!raw) return ''
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(d)
}

function isSafeImage(src?: string | null): boolean {
    if (!src) return false
    const trimmed = src.trim()
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'))
}

function computeReadingStats(markdown: string): { words: number; minutes: number } {
    const plain = (markdown || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`[^`]*`/g, ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[#>*_~\-|]/g, ' ')
    const words = plain.trim().split(/\s+/).filter(Boolean).length
    const minutes = Math.max(1, Math.round(words / 220))
    return { words, minutes }
}

function extractHeadings(markdown: string): TocHeading[] {
    const lines = (markdown || '').split('\n')
    const headings: TocHeading[] = []
    const seen = new Map<string, number>()
    let inFence = false

    for (const line of lines) {
        if (/^\s*```/.test(line)) {
            inFence = !inFence
            continue
        }
        if (inFence) continue

        const match = line.match(/^(#{1,3})\s+(.+?)\s*#*$/)
        if (!match) continue
        const hashes = match[1].length
        const rawText = match[2]
            .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/[`*_~]/g, '')
            .trim()
        if (!rawText) continue

        const baseId = slugifyText(rawText, 64) || 'section'
        const count = seen.get(baseId) || 0
        seen.set(baseId, count + 1)
        const id = count === 0 ? baseId : `${baseId}-${count}`
        headings.push({
            id,
            text: rawText,
            level: hashes === 3 ? 3 : 2,
        })
    }

    return headings
}

function extractNodeText(children: ReactNode): string {
    if (typeof children === 'string' || typeof children === 'number') return String(children)
    if (Array.isArray(children)) return children.map(extractNodeText).join('')
    if (children && typeof children === 'object' && 'props' in children) {
        const props = (children as { props?: { children?: ReactNode } }).props
        return extractNodeText(props?.children)
    }
    return ''
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const resolvedParams = await params
    const { data: post } = await getPublicBlogPostBySlug(resolvedParams.slug)

    if (!post) {
        return buildPageMetadata({
            title: 'Post Not Found | Abimbola.AI',
            description: 'The requested article could not be found.',
            canonicalPath: `/blog/${resolvedParams.slug}`,
            noIndex: true,
        })
    }

    const rawDesc = (post.excerpt || '').replace(/[`*_~#>]+/g, '').trim() || post.title
    const cleanDesc =
        resolvedParams.slug === 'ai-automation-market-trends-2026'
            ? rawDesc.replace(/\b2024\b/g, '2026')
            : rawDesc
    const publishedTime = post.published_at || post.created_at || null
    const modifiedTime = post.updated_at || publishedTime
    const rawMetaAuthor = (post.author || '').trim()
    const metaAuthor =
        !rawMetaAuthor || /^admin$/i.test(rawMetaAuthor) ? 'Abimbola Akinsanmi' : rawMetaAuthor
    const metaCoverUrl = isSafeImage(post.cover_image_url)
        ? post.cover_image_url!.trim()
        : getFallbackBlogCover(resolvedParams.slug, post.title)

    return buildPageMetadata({
        title: `${post.title} | Abimbola.AI`,
        description: cleanDesc,
        canonicalPath: `/blog/${resolvedParams.slug}`,
        ogImageUrl: metaCoverUrl,
        ogType: 'article',
        publishedTime,
        modifiedTime,
        authors: [metaAuthor],
    })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
    const resolvedParams = await params
    const [{ data: post }, { data: allPosts }, { settings, about, pages }] = await Promise.all([
        getPublicBlogPostBySlug(resolvedParams.slug),
        getPublicPublishedBlogIndex(),
        getPublicSiteAndContent(),
    ])

    if (!post) {
        notFound()
    }

    const dateStr = post.published_at || post.created_at
    const modifiedStr = post.updated_at || dateStr
    const formattedDate = formatSafeLongDate(dateStr)
    const effectiveCoverUrl = isSafeImage(post.cover_image_url)
        ? post.cover_image_url!.trim()
        : getFallbackBlogCover(resolvedParams.slug, post.title)
    const hasSafeCover = Boolean(effectiveCoverUrl)
    const polishedContent = polishBlogContent(resolvedParams.slug, post.content || '')
    const polishedExcerptRaw = (post.excerpt || '').replace(/[`*_~#>]+/g, '').trim()
    const polishedExcerpt =
        resolvedParams.slug === 'ai-automation-market-trends-2026'
            ? polishedExcerptRaw.replace(/\b2024\b/g, '2026')
            : polishedExcerptRaw
    const siteUrl = getSiteUrl()
    const postPath = `/blog/${resolvedParams.slug}`
    const postUrl = `${siteUrl}${postPath}`
    const consultationLink = resolveConsultationLink(settings)
    const isExternalConsult = consultationLink.startsWith('http')
    const brandName = settings?.admin_brand_name?.trim() || 'Abimbola.AI'

    const { words, minutes } = computeReadingStats(polishedContent)
    const tocHeadings = extractHeadings(polishedContent)
    const rawAuthor = (post.author || '').trim()
    const authorName =
        !rawAuthor || /^admin$/i.test(rawAuthor)
            ? about?.name?.trim() || 'Abimbola Akinsanmi'
            : rawAuthor

    // Deterministic heading ID queue so rendered H2/H3 match TOC links even on duplicate headings
    const headingIdSeen = new Map<string, number>()
    const nextHeadingId = (text: string) => {
        const baseId = slugifyText(text, 64) || 'section'
        const count = headingIdSeen.get(baseId) || 0
        headingIdSeen.set(baseId, count + 1)
        return count === 0 ? baseId : `${baseId}-${count}`
    }

    const relatedPosts = (allPosts || [])
        .filter((p) => p.slug && p.slug !== post.slug)
        .slice(0, 3)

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
                description: polishedExcerpt,
                url: postUrl,
                wordCount: words,
                ...(dateStr ? { datePublished: dateStr } : {}),
                ...(modifiedStr ? { dateModified: modifiedStr } : {}),
                image: hasSafeCover ? effectiveCoverUrl : `${siteUrl}/opengraph-image`,
                author: {
                    '@type': 'Person',
                    name: authorName,
                    url: siteUrl,
                },
                publisher: {
                    '@type': 'Organization',
                    name: brandName,
                    url: siteUrl,
                    logo: {
                        '@type': 'ImageObject',
                        url: `${siteUrl}/apple-icon`,
                    },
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
    }

    const showToc = tocHeadings.length >= 2

    return (
        <div className="bg-white dark:bg-zinc-950 min-h-screen pt-14 pb-24 font-sans transition-colors duration-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(blogStructuredData) }}
            />
            <div className={`container mx-auto px-4 sm:px-6 lg:px-8 ${showToc ? 'max-w-6xl' : 'max-w-3xl'}`}>
                {/* Breadcrumbs */}
                <nav
                    aria-label="Breadcrumb"
                    className="flex flex-wrap items-center text-sm text-gray-600 dark:text-zinc-400 mb-8 gap-1"
                >
                    <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
                        Home
                    </Link>
                    <ChevronRight className="h-4 w-4 mx-1 opacity-60" aria-hidden="true" />
                    <Link href="/blog" className="hover:text-black dark:hover:text-white transition-colors">
                        Blog
                    </Link>
                    <ChevronRight className="h-4 w-4 mx-1 opacity-60" aria-hidden="true" />
                    <span className="font-medium text-gray-900 dark:text-white line-clamp-1 max-w-[260px] sm:max-w-md">
                        {post.title}
                    </span>
                </nav>

                <div className={showToc ? 'grid grid-cols-1 lg:grid-cols-12 gap-10 items-start' : ''}>
                    <article className={showToc ? 'lg:col-span-8 min-w-0' : ''}>
                        <header className="mb-10">
                            <Link
                                href="/blog"
                                className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400 mb-6 transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" /> Back to all articles
                            </Link>

                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-black dark:text-white mb-6 leading-tight tracking-tight transition-colors duration-300">
                                {post.title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-600 dark:text-zinc-400">
                                <div className="flex items-center">
                                    <User className="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                    <span className="font-medium text-gray-900 dark:text-zinc-200">{authorName}</span>
                                </div>
                                {formattedDate && (
                                    <div className="flex items-center">
                                        <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
                                        <time dateTime={dateStr || undefined}>{formattedDate}</time>
                                    </div>
                                )}
                                <div className="flex items-center">
                                    <Clock className="w-4 h-4 mr-2" aria-hidden="true" />
                                    <span>{minutes} min read</span>
                                </div>
                            </div>
                        </header>

                        {hasSafeCover && (
                            <div className="relative w-full aspect-video rounded-2xl overflow-hidden mb-10 shadow-lg bg-gray-100 dark:bg-zinc-900 border border-black/5 dark:border-white/10">
                                <SafeImage
                                    src={effectiveCoverUrl}
                                    alt={post.title}
                                    fill
                                    sizes="(max-width: 1024px) 100vw, 768px"
                                    className="object-cover"
                                    priority
                                />
                            </div>
                        )}

                        <div className="prose prose-lg dark:prose-invert prose-blue max-w-none prose-headings:font-bold prose-headings:scroll-mt-24 prose-a:text-blue-700 dark:prose-a:text-blue-400 hover:prose-a:text-blue-600 transition-colors">
                            <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                    // Demote markdown H1 headings inside article body to H2 so the page strictly maintains a single H1
                                    h1: ({ children, ...props }) => (
                                        <h2 id={nextHeadingId(extractNodeText(children))} {...props}>
                                            {children}
                                        </h2>
                                    ),
                                    h2: ({ children, ...props }) => (
                                        <h2 id={nextHeadingId(extractNodeText(children))} {...props}>
                                            {children}
                                        </h2>
                                    ),
                                    h3: ({ children, ...props }) => (
                                        <h3 id={nextHeadingId(extractNodeText(children))} {...props}>
                                            {children}
                                        </h3>
                                    ),
                                    a: ({ href, children, ...props }) => {
                                        const isExternal = typeof href === 'string' && /^https?:\/\//i.test(href)
                                        return (
                                            <a
                                                href={href}
                                                {...(isExternal
                                                    ? { target: '_blank', rel: 'noopener noreferrer' }
                                                    : {})}
                                                {...props}
                                            >
                                                {children}
                                            </a>
                                        )
                                    },
                                    pre: ({ children }) => <CopyCodeBlock>{children}</CopyCodeBlock>,
                                    table: (props) => (
                                        <div className="overflow-x-auto my-6">
                                            <table {...props} />
                                        </div>
                                    ),
                                }}
                            >
                                {polishedContent}
                            </ReactMarkdown>
                        </div>

                        {/* Share Bar */}
                        <div className="mt-12">
                            <BlogShareBar title={post.title} url={postUrl} path={postPath} />
                        </div>

                        {/* Author Bio Card */}
                        <div className="mt-8 rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/80 dark:bg-zinc-900/70 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-md">
                                {authorName.slice(0, 1).toUpperCase()}
                            </div>
                            <div className="space-y-1.5">
                                <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                                    Written By
                                </p>
                                <h2 className="text-lg font-bold text-black dark:text-white">{authorName}</h2>
                                <p className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">
                                    {pages.blog_author_bio}
                                </p>
                            </div>
                        </div>

                        {/* End-of-Article CTA */}
                        <div className="mt-8 rounded-3xl bg-gray-950 dark:bg-zinc-900 border border-black/10 dark:border-white/15 p-7 sm:p-9 text-white">
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3">
                                {pages.blog_cta_heading}
                            </h2>
                            <p className="text-zinc-300 text-sm sm:text-base mb-6 max-w-xl leading-relaxed">
                                {pages.blog_cta_subtext}
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <Link
                                    href={consultationLink}
                                    target={isExternalConsult ? '_blank' : undefined}
                                    rel={isExternalConsult ? 'noopener noreferrer' : undefined}
                                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black hover:bg-zinc-200 font-bold text-sm transition-colors"
                                >
                                    <PhoneCall className="w-4 h-4" aria-hidden="true" />
                                    <span>{pages.blog_cta_button}</span>
                                </Link>
                                <Link
                                    href="/playground"
                                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/20 text-white hover:bg-white/10 font-semibold text-sm transition-colors"
                                >
                                    <span>Explore Interactive Demos</span>
                                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                </Link>
                            </div>
                        </div>
                    </article>

                    {/* Sticky Desktop Table of Contents */}
                    {showToc && (
                        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 space-y-5">
                            <BlogTableOfContents headings={tocHeadings} />
                            <div className="rounded-2xl border border-blue-500/20 bg-blue-50/70 dark:bg-blue-950/20 p-5 space-y-3">
                                <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                                    {pages.blog_sidebar_title}
                                </p>
                                <p className="text-sm text-gray-800 dark:text-zinc-200 font-medium leading-snug">
                                    {pages.blog_sidebar_text}
                                </p>
                                <Link
                                    href="/playground"
                                    className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                                >
                                    <span>Open Interactive Demos</span>
                                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </Link>
                            </div>
                        </aside>
                    )}
                </div>

                {/* Related Articles */}
                {relatedPosts.length > 0 && (
                    <section className="mt-20 pt-14 border-t border-black/10 dark:border-white/10">
                        <div className="flex items-end justify-between gap-4 mb-8">
                            <h2 className="text-2xl sm:text-3xl font-bold text-black dark:text-white">
                                Continue Reading
                            </h2>
                            <Link
                                href="/blog"
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                                <span>All articles</span>
                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {relatedPosts.map((rel) => (
                                <Link
                                    key={rel.id || rel.slug}
                                    href={`/blog/${rel.slug}`}
                                    className="group rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/60 p-5 flex flex-col justify-between hover:border-blue-500/40 transition-all"
                                >
                                    <div>
                                        <p className="text-xs text-gray-600 dark:text-zinc-400 mb-2">
                                            {formatSafeLongDate(rel.published_at || rel.created_at) || 'Engineering Guide'}
                                        </p>
                                        <h3 className="text-base font-bold text-black dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                                            {rel.title}
                                        </h3>
                                        {rel.excerpt && (
                                            <p className="text-xs text-gray-600 dark:text-zinc-400 mt-2 line-clamp-2">
                                                {rel.excerpt.replace(/[`*_~#>]+/g, '').trim()}
                                            </p>
                                        )}
                                    </div>
                                    <span className="mt-4 inline-flex items-center text-xs font-bold text-blue-700 dark:text-blue-400">
                                        Read article
                                        <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    )
}
