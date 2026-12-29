"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { DynamicLucideIcon } from "@/components/DynamicLucideIcon";
import { sanitizeHref } from "@/lib/url";
import {
    DEFAULT_SERVICES_SEED,
    defaultSectionsContent,
    type SectionHeadingContent,
} from "@/lib/content/defaults";
import type { ServiceRecord } from "@/lib/types";

interface SolutionItem
    extends Pick<ServiceRecord, "id" | "title" | "description" | "icon_name" | "link"> {
    href?: string;
}

const SERVICE_SLUG_HINTS: Array<{ match: RegExp; href: string }> = [
    { match: /language|multilingual|bilingual|global|spanish/i, href: "/use-cases/multi-language" },
    { match: /shopify|e-?commerce|store|fitment|docker|self-?hosted|dokploy|vps/i, href: "/portfolio" },
    { match: /omnichannel|voice|chat|sms|retell|elevenlabs|vapi/i, href: "/playground" },
    { match: /crm|revops|hubspot|salesforce|zoho|pipedrive|gohighlevel/i, href: "/use-cases/crm-integration" },
    { match: /erp|quickbooks|xero|invoic|accounting|finance|insur|mortgage/i, href: "/use-cases/finance" },
    { match: /dashboard|analytic|custom web|next\.?js|mvp|tooling/i, href: "/use-cases/custom-dashboards" },
    { match: /ivr|routing|reception|phone menu|switchboard/i, href: "/use-cases/ivr" },
    { match: /schedul|calendar|appointment|booking/i, href: "/use-cases/scheduling" },
    { match: /sales|outbound|qualif|sdr|lead gen/i, href: "/use-cases/sales" },
    { match: /real estate|property|broker/i, href: "/use-cases/real-estate" },
    { match: /solar|energy/i, href: "/use-cases/solar" },
    { match: /home service|hvac|plumb|dispatch/i, href: "/use-cases/home-services" },
    { match: /consult|agency|legal|intake/i, href: "/use-cases/consulting" },
    { match: /customer support|inbound|helpdesk|ticket|support/i, href: "/use-cases/customer-support" },
];

export function resolveSolutionHref(solution: SolutionItem): string {
    const explicit = solution.href || solution.link;
    if (explicit && explicit.trim() && explicit.trim() !== "/use-cases") {
        return sanitizeHref(explicit, "/use-cases");
    }
    const titleOnly = solution.title || "";
    for (const rule of SERVICE_SLUG_HINTS) {
        if (rule.match.test(titleOnly)) {
            return rule.href;
        }
    }
    const haystack = `${titleOnly} ${solution.description || ""}`;
    for (const rule of SERVICE_SLUG_HINTS) {
        if (rule.match.test(haystack)) {
            return rule.href;
        }
    }
    return sanitizeHref(explicit, "/use-cases");
}

const defaultSolutions: SolutionItem[] = DEFAULT_SERVICES_SEED.map((s) => ({
    title: s.title,
    description: s.description,
    icon_name: s.icon_name,
    link: s.link,
    href: s.link,
}));

export default function Solutions({
    initialServices,
    heading,
}: {
    initialServices?: ServiceRecord[];
    heading?: SectionHeadingContent;
}) {
    const [showAll, setShowAll] = useState(false);

    const sectionHeading = { ...defaultSectionsContent.solutions, ...(heading || {}) };
    const solutions: SolutionItem[] =
        Array.isArray(initialServices) && initialServices.length > 0
            ? (initialServices as SolutionItem[])
            : defaultSolutions;

    const visibleSolutions = showAll ? solutions : solutions.slice(0, 6);
    const hiddenCount = Math.max(0, solutions.length - 6);

    return (
        <section
            className="py-24 bg-gray-50 dark:bg-zinc-950 relative border-t border-black/5 dark:border-white/5 transition-colors duration-300"
            id="solutions"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                <div className="text-center max-w-3xl mx-auto mb-16">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 auto-rows-fr">
                    {visibleSolutions.map((solution, index) => {
                        const href = resolveSolutionHref(solution);
                        return (
                            <div
                                key={solution.id || `${solution.title}-${index}`}
                                className="bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-3xl p-6 md:p-8 flex flex-col group hover:border-blue-500/50 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
                            >
                                <div
                                    className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full pointer-events-none transition-transform group-hover:scale-150 duration-500"
                                    aria-hidden="true"
                                />

                                <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-700 dark:text-blue-400 mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                                    <DynamicLucideIcon
                                        name={solution.icon_name}
                                        fallback="Cpu"
                                        className="h-7 w-7"
                                    />
                                </div>

                                <h3 className="text-xl font-bold text-black dark:text-white mb-4 transition-colors duration-300">
                                    {solution.title}
                                </h3>

                                <p className="text-gray-600 dark:text-gray-400 text-sm md:text-base leading-relaxed mb-8 flex-grow transition-colors duration-300">
                                    {solution.description}
                                </p>

                                <Link
                                    href={href}
                                    className="inline-flex items-center text-sm font-bold text-blue-700 dark:text-blue-400 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors mt-auto"
                                >
                                    Learn more
                                    <span className="sr-only"> about {solution.title}</span>
                                    <ArrowRight
                                        className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </div>
                        );
                    })}
                </div>

                {hiddenCount > 0 && (
                    <div className="mt-10 text-center">
                        <button
                            type="button"
                            onClick={() => setShowAll((prev) => !prev)}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-zinc-900 text-sm font-semibold text-gray-900 dark:text-white hover:border-blue-500/40 transition-colors"
                        >
                            {showAll ? (
                                <>
                                    <span>Show fewer solutions</span>
                                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                                </>
                            ) : (
                                <>
                                    <span>Show {hiddenCount} more {hiddenCount === 1 ? "solution" : "solutions"}</span>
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
