"use client";

import dynamic from "next/dynamic";
import { PlayCircle, X, ArrowRight, FileJson, Loader2, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { ShareUrlButton } from "@/components/ShareUrlButton";
import { sanitizeHref, isSafeHttpUrl } from "@/lib/url";
import { sanitizeRichHtml } from "@/lib/sanitizeHtml";
import { DEFAULT_VAPI_AGENT_ID, VAPI_DEMO_AGENTS } from "@/lib/vapiConfig";
import { buildPortfolioSlug } from "@/lib/slug";
import { trackEvent } from "@/lib/analytics";
import type { PortfolioMediaFile, PortfolioMetric, PortfolioProject } from "@/lib/types";
import type { VoicePlatformHint } from "@/lib/voiceAgentUrl";
import { defaultSectionsContent, type SectionHeadingContent } from "@/lib/content/defaults";
import {
    getFallbackPortfolioCover,
    isPlaceholderGibberish,
    normalizeIndustryTag,
    normalizeIntegrationName,
    POLISHED_PORTFOLIO_UPGRADES,
    summarizeCardDescription,
} from "@/lib/content/polish";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from "@/components/ui/dialog";

const UniversalVoiceAgentEmbed = dynamic(
    () => import("@/components/UniversalVoiceAgentEmbed"),
    {
        ssr: false,
        loading: () => (
            <div className="w-full max-w-2xl mx-auto h-[540px] sm:h-[600px] rounded-2xl bg-gray-100 dark:bg-zinc-900 border border-black/10 dark:border-white/10 flex flex-col items-center justify-center gap-3 text-gray-600 dark:text-gray-400">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span className="text-sm font-medium">Loading live voice demo...</span>
            </div>
        ),
    }
);

const defaultPortfolioItems: PortfolioProject[] = [
    {
        slug: "ecommerce-inventory-sync-fitment-engine",
        title: "E-Commerce Inventory Sync & Fitment Engine",
        industry_tag: "E-Commerce",
        short_description: "Automated n8n-to-Supabase catalog synchronization paired with a custom Shopify 2.0 Theme App Extension for real-time vehicle and product fitment search.",
        case_study_body: "<h3>Architecture Overview</h3><p>Replaced manual CSV catalog uploads with a fault-tolerant n8n-to-Supabase synchronization pipeline feeding a custom Shopify 2.0 Theme App Extension. Shoppers filter parts by year, make, and model with sub-second accuracy while inventory stays synchronized automatically.</p>",
        metrics: [{ value: "Real-Time", label: "Catalog Sync" }, { value: "Shopify 2.0", label: "Theme Extension" }],
        integrations: ["Shopify", "n8n", "Supabase", "PostgreSQL", "Next.js"],
        cover_image_url: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=1200&auto=format&fit=crop",
        color: "from-blue-500/20 to-indigo-500/20",
        borderClass: "border-black/10 dark:border-blue-500/30",
    },
    {
        slug: "ev-infrastructure-automated-invoicing-pipeline",
        title: "EV Infrastructure to Automated Invoicing Pipeline",
        industry_tag: "ERP & Finance",
        short_description: "Self-hosted n8n and Airtable middleware connecting live EV charger usage telemetry directly into automated accounting and billing workflows.",
        case_study_body: "<h3>Architecture Overview</h3><p>Engineered self-hosted n8n and Airtable staging middleware that ingests EV charger telemetry, reconciles tariff tiers, verifies webhook signatures, and generates reconciled QuickBooks and Xero invoices automatically with zero manual spreadsheet handoffs.</p>",
        metrics: [{ value: "100%", label: "Auto-Invoiced" }, { value: "Zero", label: "Manual Entry" }],
        integrations: ["n8n", "Airtable", "QuickBooks", "Xero", "PostgreSQL"],
        cover_image_url: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?q=80&w=1200&auto=format&fit=crop",
        color: "from-purple-500/20 to-pink-500/20",
        borderClass: "border-black/10 dark:border-purple-500/30",
    },
    {
        slug: "private-self-hosted-operations-stack",
        title: "Private Self-Hosted Operations Stack",
        industry_tag: "Infrastructure",
        short_description: "Multi-container Docker deployment (n8n, Baserow, Listmonk, Cal.com) on an Ubuntu VPS replacing multiple recurring SaaS subscriptions with a unified internal backend.",
        case_study_body: "<h3>Architecture Overview</h3><p>Provisioned a hardened Ubuntu VPS managed via Docker and Dokploy hosting n8n, Baserow, Listmonk, and Cal.com behind automated TLS and off-site backups—cutting recurring per-seat SaaS costs while keeping full data ownership.</p>",
        metrics: [{ value: "65%", label: "SaaS Spend Cut" }, { value: "100%", label: "Data Ownership" }],
        integrations: ["Docker", "Dokploy", "n8n", "Baserow", "Listmonk", "Cal.com"],
        cover_image_url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop",
        color: "from-emerald-500/20 to-teal-500/20",
        borderClass: "border-black/10 dark:border-emerald-500/30",
    },
    {
        slug: "omnichannel-ai-lead-qualification-system",
        title: "Omnichannel AI Lead Qualification System",
        industry_tag: "RevOps & AI",
        short_description: "Outbound AI voice, SMS, and post-call automation pipeline (Retell AI / ElevenLabs, Twilio, n8n, Supabase) with HMAC webhook verification, retry logic, and live CRM sync.",
        case_study_body: "<h3>Architecture Overview</h3><p>Designed an omnichannel execution layer combining AI voice and SMS with HMAC-signed webhooks, Supabase staging tables, automated retry queues, and two-way HubSpot/CRM synchronization so every qualified lead moves straight to booked revenue.</p>",
        metrics: [{ value: "< 5s", label: "Response Speed" }, { value: "HMAC", label: "Verified Sync" }],
        integrations: ["Retell AI", "ElevenLabs", "Twilio", "n8n", "Supabase", "HubSpot"],
        cover_image_url: "https://images.unsplash.com/photo-1551434678-e076c223a692?q=80&w=1200&auto=format&fit=crop",
        color: "from-orange-500/20 to-red-500/20",
        borderClass: "border-black/10 dark:border-orange-500/30",
        project_type: "webrtc",
        media_url: VAPI_DEMO_AGENTS.realEstate,
    },
];

const colorThemes = [
    { color: "from-blue-500/20 to-indigo-500/20", borderClass: "border-black/10 dark:border-blue-500/30" },
    { color: "from-purple-500/20 to-pink-500/20", borderClass: "border-black/10 dark:border-purple-500/30" },
    { color: "from-orange-500/20 to-red-500/20", borderClass: "border-black/10 dark:border-orange-500/30" },
    { color: "from-green-500/20 to-emerald-500/20", borderClass: "border-black/10 dark:border-green-500/30" },
    { color: "from-pink-500/20 to-rose-500/20", borderClass: "border-black/10 dark:border-pink-500/30" },
];

type MediaFilter = "all" | "voice" | "audio" | "video";

function isSafeImageUrl(url?: string | null): boolean {
    if (!url) return false;
    const trimmed = url.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith("/") && !trimmed.startsWith("//"));
}

function buildEmbedVideoUrl(videoSrc: string): { kind: "iframe" | "video"; src: string } {
    if (videoSrc.includes("youtube.com") || videoSrc.includes("youtu.be")) {
        try {
            const url = new URL(videoSrc);
            let id = "";
            if (url.hostname.includes("youtu.be")) {
                id = url.pathname.split("/").filter(Boolean)[0] || "";
            } else if (url.pathname.includes("/embed/")) {
                id = url.pathname.split("/embed/")[1]?.split("/")[0] || "";
            } else if (url.pathname.includes("/shorts/")) {
                id = url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
            } else {
                id = url.searchParams.get("v") || "";
            }
            if (id) {
                return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` };
            }
        } catch {
            // Fall back cleanly
        }
    }
    if (videoSrc.includes("vimeo.com")) {
        try {
            const url = new URL(videoSrc);
            const id = url.pathname.split("/").filter(Boolean).pop() || "";
            if (id && /^\d+$/.test(id)) {
                return { kind: "iframe", src: `https://player.vimeo.com/video/${id}` };
            }
        } catch {
            // Fall back cleanly
        }
    }
    return { kind: "video", src: videoSrc };
}

function polishProjectForDisplay(p: PortfolioProject): PortfolioProject {
    const rawDesc = (p.short_description || "").trim();
    const rawTitle = (p.title || "").trim();
    const isMessyDesc =
        !rawDesc ||
        isPlaceholderGibberish(rawDesc) ||
        rawDesc.toLowerCase() === rawTitle.toLowerCase();

    const preset = POLISHED_PORTFOLIO_UPGRADES.find((u) => u.match(p));
    const normalizedTag = normalizeIndustryTag(p.industry_tag);
    const normalizedIntegrations = Array.isArray(p.integrations)
        ? p.integrations.map(normalizeIntegrationName).filter(Boolean)
        : p.integrations;

    if (!preset) {
        return {
            ...p,
            industry_tag: normalizedTag,
            integrations: normalizedIntegrations,
            cover_image_url: isSafeImageUrl(p.cover_image_url)
                ? p.cover_image_url
                : getFallbackPortfolioCover(normalizedTag),
        };
    }

    const existingBody = (p.case_study_body || "").trim();
    const needsBody = !existingBody || isPlaceholderGibberish(existingBody);
    const needsTitle =
        !rawTitle ||
        isPlaceholderGibberish(rawTitle) ||
        rawTitle.toLowerCase() === normalizedTag.toLowerCase() ||
        /^simple receptionist$/i.test(rawTitle) ||
        /^nurse$/i.test(rawTitle);

    return {
        ...p,
        title: needsTitle ? preset.title : rawTitle,
        industry_tag: preset.industry_tag,
        short_description: isMessyDesc ? preset.short_description : rawDesc,
        case_study_body: needsBody ? preset.case_study_body : existingBody,
        metrics:
            Array.isArray(p.metrics) && p.metrics.length > 0 ? p.metrics : preset.metrics,
        integrations:
            Array.isArray(normalizedIntegrations) && normalizedIntegrations.length > 0
                ? normalizedIntegrations
                : preset.integrations,
        cover_image_url: isSafeImageUrl(p.cover_image_url)
            ? p.cover_image_url
            : preset.cover_image_url,
    };
}

function mapDisplayProjects(published: PortfolioProject[], showAll: boolean): PortfolioProject[] {
    if (!published || published.length === 0) return defaultPortfolioItems;
    const list = showAll
        ? published
        : [
              ...published.filter((p) => p.is_featured),
              ...published.filter((p) => !p.is_featured),
          ].slice(0, 3);

    return list.map((p, index) => ({
        ...polishProjectForDisplay(p),
        color: colorThemes[index % colorThemes.length].color,
        borderClass: colorThemes[index % colorThemes.length].borderClass,
    }));
}

function parseProjectMetrics(metrics: unknown): PortfolioMetric[] {
    if (!metrics) return [];
    if (Array.isArray(metrics)) {
        return (metrics as PortfolioMetric[]).filter(
            (m) => m && typeof m.label === "string" && typeof m.value === "string" && m.label.trim() && m.value.trim()
        );
    }
    if (typeof metrics === "string") {
        try {
            const parsed = JSON.parse(metrics);
            if (Array.isArray(parsed)) {
                return (parsed as PortfolioMetric[]).filter(
                    (m) => m && typeof m.label === "string" && typeof m.value === "string" && m.label.trim() && m.value.trim()
                );
            }
        } catch {
            return [];
        }
    }
    return [];
}

function getSafeTag(tag?: string | null): string {
    return normalizeIndustryTag(tag);
}

export default function Portfolio({
    showAll = false,
    initialProjects,
    initialVapiPublicKey = "",
    heading,
}: {
    showAll?: boolean;
    initialProjects?: PortfolioProject[];
    initialVapiPublicKey?: string;
    heading?: SectionHeadingContent;
}) {
    const sectionHeading = { ...defaultSectionsContent.portfolio, ...(heading || {}) };
    const allItems = useMemo(
        () =>
            mapDisplayProjects(
                Array.isArray(initialProjects) && initialProjects.length > 0 ? initialProjects : defaultPortfolioItems,
                showAll
            ),
        [initialProjects, showAll]
    );

    const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
    const [industryFilter, setIndustryFilter] = useState<string>("All");
    const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");

    const industries = useMemo(() => {
        const set = new Set<string>();
        allItems.forEach((item) => set.add(getSafeTag(item.industry_tag)));
        return ["All", ...Array.from(set)];
    }, [allItems]);

    const filteredItems = useMemo(() => {
        if (!showAll) return allItems;
        return allItems.filter((item) => {
            const matchesIndustry =
                industryFilter === "All" || getSafeTag(item.industry_tag) === industryFilter;
            const matchesMedia =
                mediaFilter === "all" ||
                (mediaFilter === "voice" && (item.project_type === "webrtc" || item.project_type === "iframe")) ||
                (mediaFilter === "audio" && item.project_type === "audio") ||
                (mediaFilter === "video" && item.project_type === "video");
            return matchesIndustry && matchesMedia;
        });
    }, [allItems, showAll, industryFilter, mediaFilter]);

    const modalMetrics = selectedProject ? parseProjectMetrics(selectedProject.metrics) : [];
    const safeCaseStudyHtml =
        selectedProject && typeof selectedProject.case_study_body === "string"
            ? sanitizeRichHtml(selectedProject.case_study_body)
            : "";
    const supplementaryFiles = selectedProject && Array.isArray(selectedProject.media_files)
        ? selectedProject.media_files.filter((f) => f && f.url && sanitizeHref(f.url, ""))
        : [];
    const selectedSlug = selectedProject ? buildPortfolioSlug(selectedProject) : "";

    const handleOpenProject = (item: PortfolioProject) => {
        setSelectedProject(item);
        trackEvent("case_study_viewed", item.title || "portfolio-item");
    };

    return (
        <section
            className={`py-24 bg-gray-50 dark:bg-zinc-950 relative transition-colors duration-300 ${
                showAll ? "min-h-screen pt-12" : "border-t border-black/5 dark:border-white/5"
            }`}
            id="portfolio"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                <div className="text-center max-w-3xl mx-auto mb-12">
                    {showAll ? (
                        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300">
                            {heading?.title_prefix ?? "All"}{" "}
                            {(heading?.title_highlight ?? "Projects") && (
                                <span className="text-blue-600 dark:text-blue-500">
                                    {heading?.title_highlight ?? "Projects"}
                                </span>
                            )}
                        </h1>
                    ) : (
                        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300">
                            {sectionHeading.title_prefix}{" "}
                            {sectionHeading.title_highlight && (
                                <span className="text-blue-600 dark:text-blue-500">
                                    {sectionHeading.title_highlight}
                                </span>
                            )}
                        </h2>
                    )}
                    <p className="text-lg text-gray-600 dark:text-gray-400 transition-colors duration-300">
                        {showAll
                            ? `${filteredItems.length} of ${allItems.length} ${allItems.length === 1 ? "project" : "projects"} — ${
                                  heading?.subtitle?.trim() ||
                                  "open any card for an architecture preview, interactive demo, or full case study."
                              }`
                            : sectionHeading.subtitle}
                    </p>
                    {!showAll && (
                        <div className="mt-6">
                            <Link
                                href="/portfolio"
                                className="inline-flex items-center text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                                View All Systems &amp; Demos →
                            </Link>
                        </div>
                    )}
                </div>

                {showAll && allItems.length > 1 && (
                    <div className="mb-10 flex flex-col gap-4 items-center">
                        {/* Industry Filter Pills */}
                        {industries.length > 2 && (
                            <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Filter projects by industry">
                                {industries.map((ind) => {
                                    const active = industryFilter === ind;
                                    return (
                                        <button
                                            key={ind}
                                            type="button"
                                            onClick={() => setIndustryFilter(ind)}
                                            aria-pressed={active}
                                            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all border ${
                                                active
                                                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                                    : "bg-white dark:bg-zinc-900 text-gray-700 dark:text-gray-300 border-black/10 dark:border-white/10 hover:border-blue-500/40"
                                            }`}
                                        >
                                            {ind}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Media Type Filter */}
                        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10" role="group" aria-label="Filter projects by demo format">
                            {(
                                [
                                    { id: "all", label: "All Formats" },
                                    { id: "voice", label: "Interactive AI" },
                                    { id: "audio", label: "Audio Calls" },
                                    { id: "video", label: "Video Demos" },
                                ] as const
                            ).map((tab) => {
                                const active = mediaFilter === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setMediaFilter(tab.id)}
                                        aria-pressed={active}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                            active
                                                ? "bg-black text-white dark:bg-white dark:text-black"
                                                : "text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {filteredItems.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl max-w-xl mx-auto">
                        <p className="text-gray-700 dark:text-gray-300 font-medium mb-4">
                            No projects match the current filter combination.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setIndustryFilter("All");
                                setMediaFilter("all");
                            }}
                            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                        >
                            Reset Filters
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 auto-rows-fr">
                        {filteredItems.map((item, index) => (
                            <PortfolioCard
                                key={item.id || item.title + index}
                                item={item}
                                headingLevel={showAll ? "h2" : "h3"}
                                onClick={() => handleOpenProject(item)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Focus-trapped Accessible Portfolio Detail Modal */}
            <Dialog
                open={Boolean(selectedProject)}
                onOpenChange={(open) => {
                    if (!open) setSelectedProject(null);
                }}
            >
                <DialogContent
                    overlayClassName="bg-black/85 backdrop-blur-md"
                    className="w-[calc(100vw-1.5rem)] max-w-4xl max-h-[92dvh] flex flex-col bg-white dark:bg-zinc-900 rounded-3xl overflow-hidden shadow-2xl border border-black/10 dark:border-white/10"
                >
                    {selectedProject && (
                        <>
                            <div className="flex items-center justify-between gap-4 p-5 sm:p-6 border-b border-black/5 dark:border-white/5 bg-gray-50 dark:bg-zinc-800/50 shrink-0">
                                <div className="min-w-0">
                                    <DialogTitle className="text-lg sm:text-xl font-bold text-black dark:text-white truncate">
                                        {selectedProject.title}
                                    </DialogTitle>
                                    <DialogDescription className="text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wider mt-0.5">
                                        {getSafeTag(selectedProject.industry_tag)}
                                    </DialogDescription>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    {selectedProject.id && (
                                        <ShareUrlButton
                                            title={selectedProject.title}
                                            path={`/portfolio/${selectedSlug}`}
                                            label="Share"
                                        />
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedProject(null)}
                                        className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                        aria-label="Close project modal"
                                    >
                                        <X className="w-5 h-5 text-gray-600 dark:text-gray-300" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            <div className="p-5 sm:p-8 md:p-10 flex-1 overflow-y-auto custom-scrollbar">
                                {isSafeImageUrl(selectedProject.cover_image_url) && (
                                    <div className="relative mb-8 rounded-2xl overflow-hidden aspect-[16/9] max-h-80 w-full border border-black/10 dark:border-white/10 bg-zinc-950 shadow-md">
                                        <SafeImage
                                            src={selectedProject.cover_image_url!.trim()}
                                            alt={selectedProject.title}
                                            fill
                                            sizes="(max-width: 1024px) 100vw, 896px"
                                            className="object-cover"
                                        />
                                    </div>
                                )}

                                {(selectedProject.project_type === "webrtc" ||
                                    selectedProject.project_type === "iframe") &&
                                    (() => {
                                        const urlOrId = selectedProject.media_url || DEFAULT_VAPI_AGENT_ID;
                                        const hint: VoicePlatformHint =
                                            selectedProject.voice_platform === "elevenlabs"
                                                ? "elevenlabs"
                                                : selectedProject.voice_platform === "retell"
                                                ? "retell"
                                                : selectedProject.project_type === "iframe"
                                                ? "auto"
                                                : "vapi";

                                        return (
                                            <div className="max-w-2xl mx-auto">
                                                <UniversalVoiceAgentEmbed
                                                    agentInput={urlOrId}
                                                    agentRole={selectedProject.title}
                                                    platformHint={hint}
                                                    categoryHint={selectedProject.industry_tag}
                                                    apiKey={selectedProject.api_key || undefined}
                                                    defaultVapiPublicKey={initialVapiPublicKey}
                                                    projectId={selectedProject.id}
                                                />
                                                <p className="text-center text-xs text-gray-600 dark:text-gray-400 mt-5 font-medium">
                                                    Live CRM-connected AI execution layer demo. Ensure your microphone is enabled.
                                                </p>
                                            </div>
                                        );
                                    })()}

                                {selectedProject.project_type === "audio" &&
                                    (() => {
                                        const rawAudioSrc =
                                            selectedProject.media_url ||
                                            (selectedProject.media_files || []).find(
                                                (f: PortfolioMediaFile) => f.type === "audio"
                                            )?.url;
                                        const audioSrc = rawAudioSrc ? sanitizeHref(rawAudioSrc, "") : "";
                                        return (
                                            <div className="flex flex-col items-center justify-center py-10">
                                                <div className="w-24 h-24 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-8">
                                                    <PlayCircle className="w-12 h-12 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                                </div>
                                                <h3 className="text-2xl font-bold mb-6 text-black dark:text-white">
                                                    Call Recording
                                                </h3>
                                                {audioSrc ? (
                                                    <audio
                                                        key={audioSrc}
                                                        src={audioSrc}
                                                        controls
                                                        preload="metadata"
                                                        className="w-full max-w-md shadow-lg rounded-full"
                                                    >
                                                        Your browser does not support the audio element.
                                                    </audio>
                                                ) : (
                                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                                        No audio recording available for this project yet.
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })()}

                                {selectedProject.project_type === "video" &&
                                    (() => {
                                        const rawVideoSrc =
                                            selectedProject.media_url ||
                                            (selectedProject.media_files || []).find(
                                                (f: PortfolioMediaFile) => f.type === "video"
                                            )?.url;
                                        const videoSrc = rawVideoSrc ? sanitizeHref(rawVideoSrc, "") : "";
                                        const resolvedVideo = videoSrc ? buildEmbedVideoUrl(videoSrc) : null;
                                        return (
                                            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-2xl">
                                                {!resolvedVideo ? (
                                                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                                                        No video demo available for this project yet.
                                                    </div>
                                                ) : resolvedVideo.kind === "iframe" ? (
                                                    <iframe
                                                        key={resolvedVideo.src}
                                                        title={`${selectedProject.title} Video Demo`}
                                                        src={resolvedVideo.src}
                                                        className="w-full h-full border-0"
                                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                        allowFullScreen
                                                    />
                                                ) : (
                                                    <video
                                                        key={resolvedVideo.src}
                                                        src={resolvedVideo.src}
                                                        controls
                                                        className="w-full h-full"
                                                    >
                                                        Your browser does not support the video tag.
                                                    </video>
                                                )}
                                            </div>
                                        );
                                    })()}

                                <div className="mt-10 pt-8 border-t border-black/5 dark:border-white/5 space-y-8">
                                    {selectedProject.short_description && (
                                        <div>
                                            <h3 className="font-bold text-black dark:text-white uppercase tracking-wider text-xs mb-3">
                                                Project Overview
                                            </h3>
                                            <div className="p-5 sm:p-6 rounded-2xl bg-gray-50 dark:bg-black/40 border border-black/5 dark:border-white/5 text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                                                {selectedProject.short_description}
                                            </div>
                                        </div>
                                    )}

                                    {safeCaseStudyHtml && (
                                        <div>
                                            <h3 className="font-bold text-black dark:text-white uppercase tracking-wider text-xs mb-3">
                                                Technical Case Study
                                            </h3>
                                            <div
                                                className="prose prose-sm sm:prose-base dark:prose-invert max-w-none p-5 sm:p-6 rounded-2xl bg-gray-50 dark:bg-black/40 border border-black/5 dark:border-white/5"
                                                dangerouslySetInnerHTML={{ __html: safeCaseStudyHtml }}
                                            />
                                        </div>
                                    )}

                                    {Array.isArray(selectedProject.integrations) &&
                                        selectedProject.integrations.filter(Boolean).length > 0 && (
                                            <div>
                                                <h3 className="font-bold text-black dark:text-white mb-3 uppercase tracking-wider text-xs">
                                                    Integrations &amp; Stack
                                                </h3>
                                                <div className="flex flex-wrap gap-2">
                                                    {selectedProject.integrations.filter(Boolean).map((item, idx) => (
                                                        <span
                                                            key={`${item}-${idx}`}
                                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-zinc-800 border border-black/10 dark:border-white/10 text-gray-800 dark:text-gray-200"
                                                        >
                                                            {item}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                    {modalMetrics.length > 0 && (
                                        <div>
                                            <h3 className="font-bold text-black dark:text-white mb-4 uppercase tracking-wider text-xs">
                                                Key Performance Indicators
                                            </h3>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                                {modalMetrics.map((m, i) => (
                                                    <div
                                                        key={i}
                                                        className="bg-gray-50 dark:bg-black/40 border border-black/5 dark:border-white/5 rounded-xl p-4"
                                                    >
                                                        <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                                                            {m.value}
                                                        </div>
                                                        <div className="text-xs text-gray-600 dark:text-gray-400 uppercase font-bold mt-1">
                                                            {m.label}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {supplementaryFiles.length > 0 && (
                                        <div>
                                            <h3 className="font-bold text-black dark:text-white mb-4 uppercase tracking-wider text-xs">
                                                Additional Media &amp; Artifacts
                                            </h3>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {supplementaryFiles.map((file, idx) => {
                                                    const safeUrl = sanitizeHref(file.url, "");
                                                    if (!safeUrl) return null;
                                                    if (file.type === "image" && isSafeImageUrl(safeUrl)) {
                                                        return (
                                                            <div
                                                                key={idx}
                                                                className="rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-gray-100 dark:bg-zinc-950"
                                                            >
                                                                <div className="relative aspect-video w-full">
                                                                    <SafeImage
                                                                        src={safeUrl}
                                                                        alt={file.name || `Project attachment ${idx + 1}`}
                                                                        fill
                                                                        sizes="(max-width: 768px) 100vw, 400px"
                                                                        className="object-cover"
                                                                    />
                                                                </div>
                                                                {file.name && (
                                                                    <p className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400 truncate">
                                                                        {file.name}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        );
                                                    }
                                                    if (file.type === "audio") {
                                                        return (
                                                            <div
                                                                key={idx}
                                                                className="p-4 rounded-xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-black/40 space-y-2"
                                                            >
                                                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate">
                                                                    {file.name || "Call Recording"}
                                                                </p>
                                                                <audio src={safeUrl} controls preload="metadata" className="w-full" />
                                                            </div>
                                                        );
                                                    }
                                                    if (file.type === "video") {
                                                        return (
                                                            <div
                                                                key={idx}
                                                                className="rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-black"
                                                            >
                                                                <video src={safeUrl} controls preload="metadata" className="w-full aspect-video" />
                                                            </div>
                                                        );
                                                    }
                                                    return (
                                                        <a
                                                            key={idx}
                                                            href={safeUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-3 p-4 rounded-xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-black/40 hover:border-blue-500/40 transition-colors"
                                                        >
                                                            <FileJson className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                                                            <span className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                                                                {file.name || "Download Workflow JSON"}
                                                            </span>
                                                        </a>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="p-5 sm:p-6 bg-gray-50 dark:bg-black/60 border-t border-black/5 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                                <div className="flex items-center gap-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                                    <span className="inline-flex items-center">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse" aria-hidden="true" />
                                        Ready for Deployment
                                    </span>
                                    {selectedProject.id && (
                                        <Link
                                            href={`/portfolio/${selectedSlug}`}
                                            onClick={() => setSelectedProject(null)}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                                        >
                                            <span>Open Full Case Study</span>
                                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                        </Link>
                                    )}
                                </div>
                                <Link
                                    href="/#consultation"
                                    onClick={() => {
                                        trackEvent("cta_clicked", `portfolio_modal:${selectedProject.title}`);
                                        setSelectedProject(null);
                                    }}
                                    className="w-full sm:w-auto text-center px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all hover:shadow-lg hover:shadow-blue-600/20 active:scale-95"
                                >
                                    Book a Systems Audit
                                </Link>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </section>
    );
}

function PortfolioCard({
    item,
    headingLevel,
    onClick,
}: {
    item: PortfolioProject;
    headingLevel: "h2" | "h3";
    onClick: () => void;
}) {
    const title = item.title || "AI Automation Suite";
    const tag = getSafeTag(item.industry_tag);
    const previewDesc = summarizeCardDescription(item.short_description, 170);
    const Heading = headingLevel;
    const slug = buildPortfolioSlug(item);
    const hasDedicatedPage = Boolean(item.id);

    return (
        <article className="h-full">
            <div
                className={`p-6 md:p-7 rounded-3xl bg-gradient-to-br ${item.color || "from-blue-500/10 to-indigo-500/10"} border ${item.borderClass || "border-black/10 dark:border-blue-500/20"} backdrop-blur-md relative overflow-hidden group shadow-sm dark:shadow-none bg-white/70 dark:bg-zinc-900/60 transition-all duration-300 hover:scale-[1.01] hover:shadow-xl hover:shadow-blue-500/10 h-full flex flex-col justify-between min-h-[440px] focus-within:ring-2 focus-within:ring-blue-500`}
            >
                <div className="absolute inset-0 bg-white/10 dark:bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" aria-hidden="true" />

                <div className="relative z-10 flex flex-col h-full">
                    {/* 1. PORTFOLIO IMAGE */}
                    <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-zinc-950/80 mb-5 flex-shrink-0 border border-black/5 dark:border-white/10 shadow-inner">
                        {isSafeImageUrl(item.cover_image_url) ? (
                            <SafeImage
                                src={item.cover_image_url!.trim()}
                                alt={title}
                                fill
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-900/40 via-indigo-900/30 to-zinc-900/50 text-zinc-200 text-xs font-bold uppercase tracking-widest p-4 text-center">
                                Systems Architecture
                            </div>
                        )}
                        <div className="absolute top-3 left-3">
                            <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-black/80 backdrop-blur-md text-blue-300 border border-white/10 uppercase tracking-wider">
                                {tag}
                            </span>
                        </div>
                        {item.project_type && (
                            <div className="absolute top-3 right-3">
                                <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-black/75 backdrop-blur-md text-zinc-200 border border-white/10 uppercase tracking-wider">
                                    {item.project_type === "webrtc"
                                        ? "Interactive AI"
                                        : item.project_type === "audio"
                                        ? "Audio Call"
                                        : item.project_type === "video"
                                        ? "Video Demo"
                                        : "Live Demo"}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* 2. Portfolio Title */}
                    <Heading className="text-lg md:text-xl font-bold text-black dark:text-white mb-2 line-clamp-2 min-h-[3.25rem] leading-snug transition-colors duration-300">
                        {title}
                    </Heading>

                    {/* 3. Description preview */}
                    <div className="mb-4 min-h-[4.25rem] overflow-hidden">
                        <p className="text-gray-700 dark:text-gray-300 text-xs md:text-sm line-clamp-3 leading-relaxed">
                            {previewDesc || "Production CRM, workflow automation, and omnichannel AI architecture."}
                        </p>
                    </div>

                    {/* 4. Actions: Quick Preview Modal + Dedicated Case Study Page */}
                    <div className="mt-auto pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={onClick}
                            className="inline-flex items-center text-sm font-bold text-black dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors duration-300 text-left whitespace-nowrap focus:outline-none after:content-[''] after:absolute after:inset-0"
                        >
                            <span>Quick Preview</span>
                            <span className="sr-only"> {title}</span>
                            <ArrowRight className="w-4 h-4 ml-1.5 transform group-hover:translate-x-1 transition-transform flex-shrink-0" aria-hidden="true" />
                        </button>
                        {hasDedicatedPage && (
                            <Link
                                href={`/portfolio/${slug}`}
                                className="relative z-20 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap py-1 px-2 rounded-lg hover:bg-blue-500/10 transition-colors"
                            >
                                <span>Full Case Study</span>
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}
