"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { SafeImage } from "@/components/SafeImage";
import { DynamicLucideIcon } from "@/components/DynamicLucideIcon";
import { isSafeHttpUrl } from "@/lib/url";
import { defaultSectionsContent, type SectionHeadingContent } from "@/lib/content/defaults";

export interface UseCaseCardDto {
    industry_slug: string;
    name: string;
    headline: string;
    cover_image_url?: string | null;
    icon_name?: string | null;
}

const FALLBACK_COVER =
    "https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=1000&auto=format&fit=crop";

function resolveCoverUrl(url?: string | null): string {
    if (!url) return FALLBACK_COVER;
    if (isSafeHttpUrl(url) || (url.startsWith("/") && !url.startsWith("//"))) {
        return url;
    }
    return FALLBACK_COVER;
}

export default function UseCases({
    initialUseCases = [],
    heading,
}: {
    initialUseCases?: UseCaseCardDto[];
    heading?: SectionHeadingContent;
}) {
    const [expanded, setExpanded] = useState(false);

    if (initialUseCases.length === 0) return null;

    const sectionHeading = { ...defaultSectionsContent.use_cases, ...(heading || {}) };
    const visibleItems = expanded ? initialUseCases : initialUseCases.slice(0, 6);
    const remaining = Math.max(0, initialUseCases.length - 6);

    return (
        <section
            className="py-24 bg-white dark:bg-black border-t border-black/5 dark:border-white/5 relative transition-colors duration-300"
            id="use-cases"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
                    <div className="max-w-2xl">
                        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300">
                            {sectionHeading.title_prefix}{" "}
                            {sectionHeading.title_highlight && (
                                <>
                                    <br />
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {sectionHeading.title_highlight}
                                    </span>
                                </>
                            )}
                        </h2>
                        <p className="text-lg text-gray-600 dark:text-gray-400 transition-colors duration-300">
                            {sectionHeading.subtitle}
                        </p>
                    </div>
                    <div>
                        <Link
                            href="/use-cases"
                            className="inline-flex items-center text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-semibold group transition-colors duration-300"
                        >
                            View all {initialUseCases.length} use cases{" "}
                            <ArrowRight
                                className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform"
                                aria-hidden="true"
                            />
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 auto-rows-fr">
                    {visibleItems.map((useCase, index) => (
                        <Link
                            key={useCase.industry_slug || index}
                            href={`/use-cases/${useCase.industry_slug}`}
                            className="block group h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-2xl"
                        >
                            <div className="relative overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 h-full min-h-[280px] md:min-h-[340px] flex flex-col justify-end p-6 md:p-8 shadow-sm dark:shadow-none hover:shadow-2xl dark:hover:shadow-none transition-all duration-500">
                                {/* Background Image */}
                                <div className="absolute inset-0 z-0">
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/65 to-black/20 z-10" />
                                    <SafeImage
                                        src={resolveCoverUrl(useCase.cover_image_url)}
                                        alt={useCase.name}
                                        fill
                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                        className="object-cover transform scale-100 group-hover:scale-105 transition-transform duration-700"
                                    />
                                </div>

                                <div className="relative z-20 transition-transform duration-300 group-hover:-translate-y-1">
                                    <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-4 border border-white/20 group-hover:bg-blue-600 group-hover:border-blue-500/50 transition-all duration-300">
                                        <DynamicLucideIcon
                                            name={useCase.icon_name}
                                            fallback="Briefcase"
                                            className="h-6 w-6 text-white"
                                        />
                                    </div>
                                    <h3 className="text-xl md:text-2xl font-bold text-white mb-2">
                                        {useCase.name}
                                    </h3>
                                    <p className="text-gray-200 text-sm mb-4 line-clamp-2">
                                        {useCase.headline}
                                    </p>
                                    <div className="flex items-center text-xs font-bold text-blue-300 group-hover:text-blue-200 transition-colors">
                                        EXPLORE AGENTS{" "}
                                        <span className="sr-only">for {useCase.name}</span>
                                        <ArrowRight
                                            className="ml-2 h-3.5 w-3.5 group-hover:translate-x-1 transition-transform"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>

                {remaining > 0 && (
                    <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => setExpanded((prev) => !prev)}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-black/15 dark:border-white/15 bg-gray-50 dark:bg-zinc-900 text-sm font-semibold text-gray-900 dark:text-white hover:border-blue-500/40 transition-colors"
                        >
                            {expanded ? (
                                <>
                                    <span>Show fewer industries</span>
                                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                                </>
                            ) : (
                                <>
                                    <span>Show {remaining} more industries</span>
                                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                                </>
                            )}
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}
