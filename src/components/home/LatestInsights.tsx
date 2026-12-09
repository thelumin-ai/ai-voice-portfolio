import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { SafeImage } from "@/components/SafeImage";
import { isSafeHttpUrl } from "@/lib/url";
import { defaultSectionsContent, type SectionHeadingContent } from "@/lib/content/defaults";
import type { BlogPostRecord } from "@/lib/types";

function stripPreview(text?: string | null): string {
    if (!text) return "";
    return text
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[`*_~#>]+/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

function formatDate(raw?: string | null): string {
    if (!raw) return "";
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(d);
}

function isSafeImage(src?: string | null): boolean {
    if (!src) return false;
    const trimmed = src.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith("/") && !trimmed.startsWith("//"));
}

export default function LatestInsights({
    posts = [],
    heading,
}: {
    posts?: Partial<BlogPostRecord>[];
    heading?: SectionHeadingContent;
}) {
    const sectionHeading = { ...defaultSectionsContent.latest_insights, ...(heading || {}) };
    const visible = (posts || [])
        .filter((p) => Boolean(p.slug && p.title))
        .slice(0, 3);

    if (visible.length === 0) return null;

    return (
        <section
            id="insights"
            className="py-24 bg-gray-50 dark:bg-zinc-950 border-t border-black/5 dark:border-white/5 transition-colors duration-300"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
                    <div className="max-w-2xl">
                        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-4">
                            {sectionHeading.title_prefix}{" "}
                            {sectionHeading.title_highlight && (
                                <span className="text-blue-600 dark:text-blue-500">
                                    {sectionHeading.title_highlight}
                                </span>
                            )}
                        </h2>
                        <p className="text-lg text-gray-600 dark:text-gray-400">
                            {sectionHeading.subtitle}
                        </p>
                    </div>
                    <Link
                        href="/blog"
                        className="inline-flex items-center text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-semibold group transition-colors"
                    >
                        Read all articles
                        <ArrowRight
                            className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform"
                            aria-hidden="true"
                        />
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 auto-rows-fr">
                    {visible.map((post, idx) => {
                        const hasCover = isSafeImage(post.cover_image_url);
                        const dateStr = formatDate(post.published_at || post.created_at);
                        return (
                            <Link
                                key={post.id || post.slug || idx}
                                href={`/blog/${post.slug}`}
                                className="group flex flex-col bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl overflow-hidden hover:border-blue-500/40 hover:shadow-xl transition-all duration-300"
                            >
                                <div className="relative w-full aspect-[16/9] bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                                    {hasCover ? (
                                        <SafeImage
                                            src={post.cover_image_url!.trim()}
                                            alt={post.title || "Article cover"}
                                            fill
                                            sizes="(max-width: 768px) 100vw, 33vw"
                                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-blue-600/15 via-indigo-500/15 to-purple-500/15 flex items-center justify-center">
                                            <span
                                                className="text-blue-700/40 dark:text-blue-400/40 text-3xl font-extrabold tracking-tight"
                                                aria-hidden="true"
                                            >
                                                AI
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="p-6 flex flex-col flex-grow">
                                    {dateStr && (
                                        <div className="flex items-center text-xs text-gray-600 dark:text-zinc-400 mb-2">
                                            <Calendar className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                                            <span>{dateStr}</span>
                                        </div>
                                    )}
                                    <h3 className="text-lg font-bold text-black dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors mb-2 line-clamp-2">
                                        {post.title}
                                    </h3>
                                    <p className="text-sm text-gray-600 dark:text-zinc-400 line-clamp-3 mb-5 flex-grow">
                                        {stripPreview(post.excerpt)}
                                    </p>
                                    <span className="inline-flex items-center text-xs font-bold text-blue-700 dark:text-blue-400 mt-auto">
                                        Read article
                                        <ArrowRight
                                            className="w-3.5 h-3.5 ml-1.5 group-hover:translate-x-1 transition-transform"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
