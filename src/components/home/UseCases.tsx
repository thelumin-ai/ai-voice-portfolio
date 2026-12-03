"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getPublishedUseCases } from "@/app/admin/(protected)/use-cases/actions";
import { DynamicLucideIcon } from "@/components/DynamicLucideIcon";
import type { UseCaseRecord } from "@/lib/types";
import { RICH_USE_CASES, mergePublishedUseCases } from "@/lib/useCasesData";
import { isSafeHttpUrl } from "@/lib/url";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";

function chunkArray<T>(arr: T[], size: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
        result.push(arr.slice(i, i + size));
    }
    return result;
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

export default function UseCases({ initialUseCases }: { initialUseCases?: UseCaseRecord[] }) {
    const hasInitial = Array.isArray(initialUseCases) && initialUseCases.length > 0;
    const [useCases, setUseCases] = useState<UseCaseRecord[]>(
        hasInitial ? mergePublishedUseCases(initialUseCases) : RICH_USE_CASES
    );

    useEffect(() => {
        if (hasInitial) return;
        const fetchCases = async () => {
            try {
                const { data } = await getPublishedUseCases();
                if (data && data.length > 0) {
                    setUseCases(mergePublishedUseCases(data as UseCaseRecord[]));
                }
            } catch (error) {
                console.error("Failed to fetch use cases:", error);
            }
        };
        fetchCases();
    }, [hasInitial]);

    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const chunkSize = isMobile ? 4 : 9;
    const slides = chunkArray(useCases, chunkSize);

    return (
        <section className="py-24 bg-white dark:bg-black border-t border-black/5 dark:border-white/5 relative transition-colors duration-300" id="use-cases">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
                    <div className="max-w-2xl">
                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300"
                        >
                            Industry-Specific <br /><span className="text-gray-500">Deployments</span>
                        </motion.h2>
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.1 }}
                            className="text-lg text-gray-600 dark:text-gray-400 transition-colors duration-300"
                        >
                            See how different sectors utilize our AI voice agents to dominate their markets.
                        </motion.p>
                    </div>
                    <div>
                        <Link href="/use-cases" className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium group transition-colors duration-300">
                            View all use cases <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>
                </div>

                <div className="relative pb-14">
                    <Swiper
                        key={chunkSize}
                        modules={[Pagination]}
                        spaceBetween={30}
                        slidesPerView={1}
                        pagination={{ clickable: true }}
                        className="w-full"
                    >
                        {slides.map((slideItems, slideIndex) => (
                            <SwiperSlide key={slideIndex}>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 auto-rows-fr">
                                    {slideItems.map((useCase, index) => (
                                        <Link
                                            key={useCase.industry_slug || index}
                                            href={`/use-cases/${useCase.industry_slug}`}
                                            className="block group h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-2xl"
                                        >
                                            <div className="relative overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 h-full min-h-[300px] md:min-h-[380px] flex flex-col justify-end p-6 md:p-8 shadow-sm dark:shadow-none hover:shadow-2xl dark:hover:shadow-none transition-all duration-500">
                                                {/* Background Image */}
                                                <div className="absolute inset-0 z-0">
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/60 to-black/15 z-10" />
                                                    <Image
                                                        src={resolveCoverUrl(useCase.cover_image_url)}
                                                        alt={useCase.name}
                                                        fill
                                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                        className="object-cover transform scale-100 group-hover:scale-110 transition-transform duration-700"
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
                                                    <p className="text-gray-200 text-sm mb-4 opacity-95 group-hover:opacity-100 line-clamp-2">
                                                        {useCase.headline}
                                                    </p>
                                                    <div className="flex items-center text-xs font-bold text-blue-300 group-hover:text-blue-200 transition-colors">
                                                        EXPLORE AGENTS <ArrowRight className="ml-2 h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </SwiperSlide>
                        ))}
                    </Swiper>
                </div>
            </div>
        </section>
    );
}
