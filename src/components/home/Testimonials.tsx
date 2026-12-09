"use client";

import { useEffect, useRef, useState } from "react";
import { SafeImage } from "@/components/SafeImage";
import { Pause, Play, PlayCircle, Quote, Star } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y, Autoplay, Keyboard, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import { sanitizeHref, isSafeHttpUrl } from "@/lib/url";
import {
    DEFAULT_TESTIMONIALS_SEED,
    defaultSectionsContent,
    type SectionHeadingContent,
} from "@/lib/content/defaults";
import type { TestimonialRecord } from "@/lib/types";

const defaultTestimonials: TestimonialRecord[] = DEFAULT_TESTIMONIALS_SEED.map((t) => ({
    ...t,
}));

function TestimonialAvatar({ imageUrl, name }: { imageUrl?: string | null; name: string }) {
    const [hasError, setHasError] = useState(false);
    const trimmedUrl = (imageUrl || "").trim();
    const isSafeSrc =
        Boolean(trimmedUrl) &&
        (isSafeHttpUrl(trimmedUrl) || (trimmedUrl.startsWith("/") && !trimmedUrl.startsWith("//")));

    if (isSafeSrc && !hasError) {
        return (
            <SafeImage
                src={trimmedUrl}
                alt={name}
                width={56}
                height={56}
                onError={() => setHasError(true)}
                className="w-14 h-14 rounded-full object-cover border-2 border-blue-100 dark:border-blue-900/30 flex-shrink-0"
            />
        );
    }

    const initials =
        name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")
            .toUpperCase() || name.charAt(0).toUpperCase();

    return (
        <div
            aria-hidden="true"
            className="w-14 h-14 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-700 dark:text-blue-400 font-bold text-lg flex-shrink-0"
        >
            {initials}
        </div>
    );
}

function getSafeRating(raw: unknown): number {
    const n = Number(raw);
    if (!Number.isFinite(n)) return 5;
    return Math.min(5, Math.max(0, Math.round(n)));
}

function chunkArray<T>(arr: T[], size: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
        result.push(arr.slice(i, i + size));
    }
    return result;
}

export default function Testimonials({
    initialTestimonials,
    heading,
}: {
    initialTestimonials?: TestimonialRecord[];
    heading?: SectionHeadingContent;
}) {
    const sectionHeading = { ...defaultSectionsContent.testimonials, ...(heading || {}) };
    const swiperRef = useRef<SwiperInstance | null>(null);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        const sync = () => {
            const reduced = mq.matches;
            setPrefersReducedMotion(reduced);
            if (reduced) {
                swiperRef.current?.autoplay?.stop();
                setIsPaused(true);
            }
        };
        sync();
        mq.addEventListener?.("change", sync);
        return () => mq.removeEventListener?.("change", sync);
    }, []);

    const testimonials = (() => {
        if (!initialTestimonials || initialTestimonials.length === 0) return defaultTestimonials;
        const published = initialTestimonials.filter((t) => t.status === "published");
        return published.length > 0 ? published : defaultTestimonials;
    })();

    const slides = chunkArray(testimonials, 3);

    const toggleAutoplay = () => {
        const instance = swiperRef.current;
        if (!instance?.autoplay) return;
        if (isPaused) {
            instance.autoplay.start();
            setIsPaused(false);
        } else {
            instance.autoplay.stop();
            setIsPaused(true);
        }
    };

    const renderCard = (testimonial: TestimonialRecord, index: number) => {
        const starCount = getSafeRating(testimonial.rating);
        const videoHref = testimonial.video_url ? sanitizeHref(testimonial.video_url, "") : "";
        return (
            <div
                key={testimonial.id || index}
                className="bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-3xl p-6 md:p-8 flex flex-col shadow-sm hover:shadow-lg transition-all duration-300 h-full"
            >
                <div className="flex items-center gap-4 mb-6">
                    <TestimonialAvatar imageUrl={testimonial.image_url} name={testimonial.client_name} />
                    <div className="min-w-0">
                        <h3 className="font-bold text-black dark:text-white text-lg truncate">
                            {testimonial.client_name}
                        </h3>
                        {testimonial.company && (
                            <p className="text-sm text-blue-700 dark:text-blue-400 font-medium truncate">
                                {testimonial.company}
                            </p>
                        )}
                    </div>
                </div>

                <div
                    className="flex text-amber-500 dark:text-amber-400 mb-4"
                    aria-label={`${starCount} out of 5 stars`}
                >
                    {[...Array(starCount)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" aria-hidden="true" />
                    ))}
                </div>

                <div className="relative flex-grow">
                    <Quote className="absolute -top-2 -left-2 w-8 h-8 text-black/5 dark:text-white/5 rotate-180" aria-hidden="true" />
                    <p className="text-gray-700 dark:text-gray-300 relative z-10 leading-relaxed text-sm md:text-base">
                        &ldquo;{testimonial.content}&rdquo;
                    </p>
                </div>

                {videoHref && (
                    <div className="mt-6 pt-6 border-t border-black/5 dark:border-white/5">
                        <a
                            href={videoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-sm font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                        >
                            <PlayCircle className="w-4 h-4 mr-2" aria-hidden="true" /> Watch Video Testimonial
                        </a>
                    </div>
                )}
            </div>
        );
    };

    return (
        <section
            className="py-24 bg-gray-50 dark:bg-zinc-950 relative border-t border-black/5 dark:border-white/5 transition-colors duration-300"
            id="testimonials"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                <div className="text-center max-w-3xl mx-auto mb-12">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300">
                        {sectionHeading.title_prefix}{" "}
                        {sectionHeading.title_highlight && (
                            <span className="text-blue-600 dark:text-blue-500">
                                {sectionHeading.title_highlight}
                            </span>
                        )}
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400 transition-colors duration-300">
                        {sectionHeading.subtitle}
                    </p>
                </div>

                {slides.length > 1 && !prefersReducedMotion && (
                    <div className="flex justify-end mb-4">
                        <button
                            type="button"
                            onClick={toggleAutoplay}
                            aria-pressed={isPaused}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                            {isPaused ? (
                                <>
                                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                    Resume Autoplay
                                </>
                            ) : (
                                <>
                                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                                    Pause Autoplay
                                </>
                            )}
                        </button>
                    </div>
                )}

                <div className="relative pb-14">
                    <Swiper
                        onSwiper={(swiper) => {
                            swiperRef.current = swiper;
                            if (prefersReducedMotion) {
                                swiper.autoplay?.stop();
                            }
                        }}
                        modules={[Pagination, Autoplay, Keyboard, A11y]}
                        spaceBetween={30}
                        slidesPerView={1}
                        keyboard={{ enabled: true }}
                        pagination={{ clickable: true }}
                        autoplay={
                            slides.length > 1 && !prefersReducedMotion
                                ? { delay: 6500, disableOnInteraction: true, pauseOnMouseEnter: true }
                                : false
                        }
                        loop={slides.length > 2}
                        a11y={{
                            enabled: true,
                            prevSlideMessage: "Previous client testimonials",
                            nextSlideMessage: "Next client testimonials",
                            paginationBulletMessage: "Go to testimonial page {{index}}",
                        }}
                        className="w-full"
                    >
                        {slides.map((slideItems, slideIndex) => (
                            <SwiperSlide key={slideIndex}>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 auto-rows-fr">
                                    {slideItems.map((testimonial, index) => renderCard(testimonial, index))}
                                </div>
                            </SwiperSlide>
                        ))}
                    </Swiper>
                </div>
            </div>
        </section>
    );
}
