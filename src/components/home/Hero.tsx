import Link from "next/link";
import { Calendar, Mic } from "lucide-react";
import { DynamicLucideIcon } from "@/components/DynamicLucideIcon";
import { defaultHeroContent, type HeroContent } from "@/lib/content/defaults";
import { polishBrandText } from "@/lib/content/polish";
import { sanitizeHref } from "@/lib/url";

interface HeroProps {
    consultationLink?: string;
    content?: HeroContent;
}

export default function Hero({
    consultationLink = "/#consultation",
    content,
}: HeroProps) {
    const showBadge = content?.show_badge === true;
    const hasCustomBadge = typeof content?.badge === "string";
    const rawBadge = hasCustomBadge ? content.badge : defaultHeroContent.badge;
    const badge = showBadge ? rawBadge.replace(/\.{3,}$/, "").trim() : "";
    const headline = polishBrandText(
        content?.headline ||
        defaultHeroContent.headline
    );
    const subtext = polishBrandText(
        content?.subtext ||
        defaultHeroContent.subtext
    );
    const ctaPrimary = content?.cta_primary || defaultHeroContent.cta_primary;
    const ctaSecondary = content?.cta_secondary || defaultHeroContent.cta_secondary;
    const proofMetrics = Array.isArray(content?.proof_metrics)
        ? content.proof_metrics
        : defaultHeroContent.proof_metrics;
    const safeConsultationLink = sanitizeHref(consultationLink, "/#consultation");
    const isExternalConsult = safeConsultationLink.startsWith("http");
    const primaryTargetsConsult = /audit|book|consult|strategy|call/i.test(ctaPrimary);
    const primaryHref = primaryTargetsConsult ? safeConsultationLink : "/playground";
    const primaryExternal = primaryTargetsConsult && isExternalConsult;
    const secondaryHref = primaryTargetsConsult
        ? /playground|voice|agent/i.test(ctaSecondary)
            ? "/playground"
            : "/#portfolio"
        : safeConsultationLink;
    const secondaryExternal = !primaryTargetsConsult && isExternalConsult;

    return (
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-white dark:from-zinc-950 dark:via-black dark:to-black text-gray-950 dark:text-white pt-16 pb-20 lg:pt-24 lg:pb-28 transition-colors duration-300">
            {/* Background glow effects */}
            <div className="absolute top-0 left-1/2 w-full -translate-x-1/2 h-[500px] opacity-25 dark:opacity-20 pointer-events-none" aria-hidden="true">
                <div className="absolute inset-0 bg-gradient-to-b from-blue-500/30 to-transparent blur-3xl rounded-full" />
            </div>

            <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 z-10 max-w-[1400px]">
                <div className="text-center max-w-4xl mx-auto">
                    {badge && (
                        <div>
                            <span className="inline-flex items-center rounded-full bg-blue-600/10 dark:bg-blue-500/10 px-3.5 py-1 text-sm font-medium text-blue-700 dark:text-blue-400 ring-1 ring-inset ring-blue-600/20 dark:ring-blue-500/25 mb-8">
                                <span className="relative flex h-2 w-2 mr-2" aria-hidden="true">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 dark:bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600 dark:bg-blue-500"></span>
                                </span>
                                {badge}
                            </span>
                        </div>
                    )}

                    <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-gray-950 dark:text-white mb-6">
                        {headline}
                    </h1>

                    <p className="mt-6 text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-10">
                        {subtext}
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link
                            href={primaryHref}
                            target={primaryExternal ? "_blank" : undefined}
                            rel={primaryExternal ? "noopener noreferrer" : undefined}
                            className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-blue-600 dark:bg-white px-8 py-3.5 text-sm font-semibold text-white dark:text-black shadow-md hover:bg-blue-700 dark:hover:bg-gray-100 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 group"
                        >
                            {primaryTargetsConsult ? (
                                <Calendar className="mr-2 h-4 w-4 text-white dark:text-black group-hover:scale-110 transition-transform" aria-hidden="true" />
                            ) : (
                                <Mic className="mr-2 h-4 w-4 text-white dark:text-black group-hover:scale-110 transition-transform" aria-hidden="true" />
                            )}
                            {ctaPrimary}
                        </Link>
                        <Link
                            href={secondaryHref}
                            target={secondaryExternal ? "_blank" : undefined}
                            rel={secondaryExternal ? "noopener noreferrer" : undefined}
                            className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-blue-600/10 dark:bg-blue-600/15 px-8 py-3.5 text-sm font-semibold text-blue-700 dark:text-blue-400 ring-1 ring-inset ring-blue-600/25 dark:ring-blue-500/30 hover:bg-blue-600/15 dark:hover:bg-blue-600/25 transition-all"
                        >
                            {ctaSecondary}
                        </Link>
                    </div>

                    {/* Above-the-fold Engineering Proof Strip */}
                    {proofMetrics.length > 0 && (
                        <div className="mt-14 pt-8 border-t border-black/5 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto">
                            {proofMetrics.map((item, idx) => (
                                <div key={`${item.label}-${idx}`} className="flex flex-col items-center text-center">
                                    <div className="inline-flex items-center gap-1.5 text-lg sm:text-xl font-extrabold text-gray-950 dark:text-white">
                                        <DynamicLucideIcon
                                            name={item.icon}
                                            fallback="Sparkles"
                                            className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
                                        />
                                        <span>{item.value}</span>
                                    </div>
                                    <span className="text-xs font-medium text-gray-600 dark:text-zinc-400 mt-0.5">
                                        {item.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
