"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getPublishedProcessSteps } from "@/app/admin/(protected)/process-steps/actions";
import { DynamicLucideIcon } from "@/components/DynamicLucideIcon";
import { isSafeHttpUrl } from "@/lib/url";
import type { ProcessStepRecord } from "@/lib/types";

const DEFAULT_ICONS = ["MessageSquare", "Headphones", "Cpu", "Zap", "Rocket"];

const defaultSteps: ProcessStepRecord[] = [
    {
        title: "Consultation & Strategy",
        description: "We analyze your current sales process, identify bottlenecks, and map out where AI voice agents will have the biggest ROI.",
        icon_url: "MessageSquare",
    },
    {
        title: "Conversation Design",
        description: "Crafting the perfect script, objection handling protocols, and dynamic variable routing so the AI sounds human and persuasive.",
        icon_url: "Headphones",
    },
    {
        title: "Voice Agent Development",
        description: "Building the core intelligence using LLMs, text-to-speech engines, and connecting it to our ultra-low latency WebRTC infrastructure.",
        icon_url: "Cpu",
    },
    {
        title: "Testing & Optimization",
        description: "Rigorous stress testing with hundreds of simulated calls to ensure flawless performance and zero hallucinations.",
        icon_url: "Zap",
    },
    {
        title: "Deployment & Automation",
        description: "Connecting the agent to your CRM, calendar, and phone lines. The system goes live and starts handling calls automatically.",
        icon_url: "Rocket",
    },
];

function isSafeImageSrc(val?: string | null): boolean {
    if (!val) return false;
    const trimmed = val.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith("/") && !trimmed.startsWith("//"));
}

export default function HowItWorks({ initialSteps }: { initialSteps?: ProcessStepRecord[] }) {
    const hasInitial = Array.isArray(initialSteps) && initialSteps.length > 0;
    const [processSteps, setProcessSteps] = useState<ProcessStepRecord[]>(
        hasInitial ? initialSteps : defaultSteps
    );

    useEffect(() => {
        if (hasInitial) return;
        const fetchSteps = async () => {
            try {
                const { data } = await getPublishedProcessSteps();
                if (data && data.length > 0) {
                    setProcessSteps(data as ProcessStepRecord[]);
                }
            } catch (error) {
                console.error("Failed to fetch process steps:", error);
            }
        };
        fetchSteps();
    }, [hasInitial]);

    return (
        <section className="py-24 bg-white dark:bg-black relative border-t border-black/5 dark:border-white/5 overflow-hidden transition-colors duration-300" id="how-it-works">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 max-w-[1400px]">
                <div className="text-center max-w-3xl mx-auto mb-20">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300"
                    >
                        How We Build <span className="text-blue-600 dark:text-blue-500">Your System</span>
                    </motion.h2>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="text-lg text-gray-600 dark:text-gray-400 transition-colors duration-300"
                    >
                        A battle-tested {processSteps.length}-step process to deploy enterprise AI voice automation in under 14 days.
                    </motion.p>
                </div>

                <div className="max-w-6xl mx-auto relative">
                    {/* Continuous Vertical Trunk Line */}
                    <div className="absolute top-0 bottom-0 left-[19px] md:left-1/2 md:-translate-x-1/2 w-[2px] bg-gradient-to-b from-blue-500/10 via-blue-500/35 to-blue-500/10 z-0" />

                    {processSteps.map((step, index) => {
                        const stepNum = String(index + 1).padStart(2, "0");
                        const fallbackIcon = DEFAULT_ICONS[index % DEFAULT_ICONS.length] || "Rocket";
                        const hasImageIcon = isSafeImageSrc(step.icon_url);
                        return (
                            <motion.div
                                key={step.id || step.title + index}
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: "-80px" }}
                                transition={{ delay: Math.min(index * 0.08, 0.3), duration: 0.45 }}
                                className={`relative flex items-center mb-14 md:mb-24 last:mb-0 ${index % 2 === 0 ? "md:flex-row-reverse" : "md:flex-row"} flex-col w-full group`}
                            >
                                {/* Timeline dot (Step Number Node) */}
                                <div className="absolute left-0 md:left-1/2 -translate-x-0 md:-translate-x-1/2 top-1/2 -translate-y-1/2 w-10 h-10 md:w-14 md:h-14 z-20 flex items-center justify-center">
                                    <div className="w-full h-full rounded-full bg-white dark:bg-zinc-950 border-2 border-blue-500/30 flex items-center justify-center transition-all duration-300 shadow-md shadow-blue-500/5 group-hover:border-blue-500 group-hover:shadow-lg group-hover:shadow-blue-500/20">
                                        <div className="w-7 h-7 md:w-10 md:h-10 rounded-full bg-blue-50/50 dark:bg-blue-950/20 flex items-center justify-center font-black text-xs md:text-sm text-blue-600 dark:text-blue-400 group-hover:text-blue-500 transition-colors">
                                            {stepNum}
                                        </div>
                                    </div>
                                </div>

                                {/* Mobile horizontal connector */}
                                <div className="absolute left-10 w-2 h-[2px] top-1/2 -translate-y-1/2 bg-blue-500/30 md:hidden z-0" />

                                {/* Desktop Animated Connector Line */}
                                {index % 2 === 0 ? (
                                    <div className="hidden md:block absolute left-1/2 right-[calc(45%-3rem)] h-[2px] top-1/2 -translate-y-1/2 z-0 overflow-hidden">
                                        <div className="h-full bg-blue-500/30 relative w-full overflow-hidden">
                                            <motion.div
                                                animate={{ x: ["-100%", "300%"] }}
                                                transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                                                className="absolute top-0 bottom-0 w-16 bg-gradient-to-r from-transparent via-blue-500 to-transparent"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="hidden md:block absolute right-1/2 left-[calc(45%-3rem)] h-[2px] top-1/2 -translate-y-1/2 z-0 overflow-hidden">
                                        <div className="h-full bg-blue-500/30 relative w-full overflow-hidden">
                                            <motion.div
                                                animate={{ x: ["300%", "-100%"] }}
                                                transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                                                className="absolute top-0 bottom-0 w-16 bg-gradient-to-r from-transparent via-blue-500 to-transparent"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Content box (Card) */}
                                <div className={`w-full md:w-[45%] pl-12 md:pl-0 ${index % 2 === 0 ? "md:pl-12" : "md:pr-12"} z-10`}>
                                    <div className="bg-white/80 dark:bg-zinc-900/80 p-6 md:p-10 rounded-3xl relative overflow-hidden transition-all duration-300 border border-black/10 dark:border-white/10 hover:border-blue-500/40 hover:shadow-2xl hover:shadow-blue-500/5 hover:-translate-y-1">
                                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500/0 via-blue-500/60 to-blue-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                        <div className="flex items-center mb-6">
                                            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 mr-4 shrink-0 overflow-hidden">
                                                {hasImageIcon ? (
                                                    <Image
                                                        src={step.icon_url!.trim()}
                                                        alt={step.title}
                                                        width={24}
                                                        height={24}
                                                        unoptimized
                                                        className="w-6 h-6 object-contain"
                                                    />
                                                ) : (
                                                    <DynamicLucideIcon
                                                        name={step.icon_url}
                                                        fallback={fallbackIcon}
                                                        className="h-6 w-6"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <span className="text-[10px] font-black tracking-[0.2em] text-blue-600 dark:text-blue-500 uppercase">
                                                    Step {stepNum}
                                                </span>
                                                <h3 className="text-xl sm:text-2xl font-bold text-black dark:text-white transition-colors duration-300">
                                                    {step.title}
                                                </h3>
                                            </div>
                                        </div>
                                        <p className="text-gray-600 dark:text-gray-400 text-sm md:text-base leading-relaxed transition-colors duration-300">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>

                                <div className="hidden md:block md:w-[45%]" />
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
