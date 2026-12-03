"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getPublishedTechStack } from "@/app/admin/(protected)/tech-stack/actions";
import { isSafeHttpUrl } from "@/lib/url";
import type { TechStackRecord } from "@/lib/types";

interface TechTool {
    name: string;
    icon_url?: string | null;
}

interface TechCategory {
    name: string;
    tools: Array<string | TechTool>;
}

const defaultCategories: TechCategory[] = [
    {
        name: "Voice & Chat Infrastructure",
        tools: ["Vapi.ai", "Retell AI", "ElevenLabs", "Twilio", "LiveKit"]
    },
    {
        name: "Automation Engines",
        tools: ["Make.com", "n8n", "Zapier", "Custom Webhooks"]
    },
    {
        name: "Voice & Text Generation",
        tools: ["ElevenLabs", "GPT-5 / GPT-4.1", "Deepgram", "Claude Sonnet"]
    },
    {
        name: "Core Intelligence",
        tools: ["OpenAI Assistants", "RAG Workflows", "LangChain"]
    },
    {
        name: "CRM & Integrations",
        tools: ["GoHighLevel", "HubSpot", "Google Calendar", "Slack"]
    }
];

function groupTechStack(records?: TechStackRecord[]): TechCategory[] {
    if (!records || records.length === 0) return defaultCategories;
    const grouped = records.reduce<Record<string, TechCategory>>((acc, curr) => {
        if (!acc[curr.category]) {
            acc[curr.category] = { name: curr.category, tools: [] };
        }
        acc[curr.category].tools.push({ name: curr.name, icon_url: curr.icon_url });
        return acc;
    }, {});
    const groupedArray = Object.values(grouped);
    if (groupedArray.length < 3) {
        return [...groupedArray, ...defaultCategories.slice(groupedArray.length)];
    }
    return groupedArray;
}

function isSafeImage(src?: string | null): boolean {
    if (!src) return false;
    const trimmed = src.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith("/") && !trimmed.startsWith("//"));
}

export default function TechStack({ initialTechStack }: { initialTechStack?: TechStackRecord[] }) {
    const hasInitial = Array.isArray(initialTechStack) && initialTechStack.length > 0;
    const [groupedTech, setGroupedTech] = useState<TechCategory[]>(
        hasInitial ? groupTechStack(initialTechStack) : defaultCategories
    );

    useEffect(() => {
        if (hasInitial) return;
        const fetchTech = async () => {
            try {
                const { data } = await getPublishedTechStack();
                if (data && data.length > 0) {
                    setGroupedTech(groupTechStack(data as TechStackRecord[]));
                }
            } catch (error) {
                console.error("Failed to fetch tech stack:", error);
            }
        };
        fetchTech();
    }, [hasInitial]);

    return (
        <section
            id="tech-stack"
            className="py-24 bg-white dark:bg-zinc-950 relative border-t border-black/5 dark:border-white/5 transition-colors duration-300"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 max-w-[1400px]">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300"
                    >
                        Powered by the <br />{" "}
                        <span className="text-blue-600 dark:text-blue-500">Best Tools on Earth</span>
                    </motion.h2>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="text-lg text-gray-600 dark:text-gray-400 transition-colors duration-300"
                    >
                        We wire together industry-leading platforms to create robust, low-latency, and highly intelligent systems.
                    </motion.p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {groupedTech.map((category, index) => (
                        <motion.div
                            key={category.name + index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: Math.min(index * 0.08, 0.3) }}
                            className="h-full"
                        >
                            <div className="glass-panel p-8 group border border-black/5 dark:border-white/5 hover:border-blue-500/30 transition-all bg-gray-50 dark:bg-black/40 shadow-sm dark:shadow-none duration-500 h-full">
                                <h3 className="text-xl font-bold text-black dark:text-white mb-6 border-b border-black/5 dark:border-white/5 pb-6 transition-colors duration-300 tracking-tight">
                                    {category.name}
                                </h3>
                                <ul className="space-y-4">
                                    {category.tools.map((tool, i) => {
                                        const toolName = typeof tool === "string" ? tool : tool.name;
                                        const toolIcon = typeof tool === "string" ? null : tool.icon_url;
                                        return (
                                            <li
                                                key={toolName + i}
                                                className="flex items-center text-gray-700 dark:text-gray-300 font-medium transition-colors duration-300 group/item"
                                            >
                                                {isSafeImage(toolIcon) ? (
                                                    <Image
                                                        src={toolIcon!.trim()}
                                                        alt={toolName}
                                                        width={20}
                                                        height={20}
                                                        unoptimized
                                                        className="w-5 h-5 mr-4 object-contain group-hover/item:scale-110 transition-transform"
                                                    />
                                                ) : (
                                                    <div className="w-2 h-2 rounded-full bg-blue-500/60 mr-4 group-hover/item:bg-blue-500 transition-colors" />
                                                )}
                                                {toolName}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
