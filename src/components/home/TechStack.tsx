import { SafeImage } from "@/components/SafeImage";
import { isSafeHttpUrl } from "@/lib/url";
import {
    DEFAULT_TECH_STACK_SEED,
    defaultSectionsContent,
    type SectionHeadingContent,
} from "@/lib/content/defaults";
import type { TechStackRecord } from "@/lib/types";

interface TechTool {
    name: string;
    icon_url?: string | null;
}

interface TechCategory {
    name: string;
    tools: Array<string | TechTool>;
}

const defaultTechRecords: TechStackRecord[] = DEFAULT_TECH_STACK_SEED.map((item) => ({
    name: item.name,
    category: item.category,
    icon_url: item.icon_url,
    status: item.status,
    display_order: item.display_order,
}));

function groupTechStack(records?: TechStackRecord[]): TechCategory[] {
    const source = records && records.length > 0 ? records : defaultTechRecords;
    const grouped = source.reduce<Record<string, TechCategory>>((acc, curr) => {
        const cat = (curr.category || "Tools").trim();
        if (!acc[cat]) {
            acc[cat] = { name: cat, tools: [] };
        }
        acc[cat].tools.push({ name: curr.name, icon_url: curr.icon_url });
        return acc;
    }, {});
    return Object.values(grouped);
}

function isSafeImage(src?: string | null): boolean {
    if (!src) return false;
    const trimmed = src.trim();
    return isSafeHttpUrl(trimmed) || (trimmed.startsWith("/") && !trimmed.startsWith("//"));
}

export default function TechStack({
    initialTechStack,
    heading,
}: {
    initialTechStack?: TechStackRecord[];
    heading?: SectionHeadingContent;
}) {
    const sectionHeading = { ...defaultSectionsContent.tech_stack, ...(heading || {}) };
    const groupedTech = groupTechStack(initialTechStack);

    return (
        <section
            id="tech-stack"
            className="py-24 bg-white dark:bg-zinc-950 relative border-t border-black/5 dark:border-white/5 transition-colors duration-300"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 max-w-[1400px]">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300">
                        {sectionHeading.title_prefix}{" "}
                        {sectionHeading.title_highlight && (
                            <>
                                <br />
                                <span className="text-blue-600 dark:text-blue-500">
                                    {sectionHeading.title_highlight}
                                </span>
                            </>
                        )}
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400 transition-colors duration-300">
                        {sectionHeading.subtitle}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {groupedTech.map((category, index) => (
                        <div key={category.name + index} className="h-full">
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
                                                    <SafeImage
                                                        src={toolIcon!.trim()}
                                                        alt=""
                                                        width={20}
                                                        height={20}
                                                        className="w-5 h-5 mr-4 object-contain group-hover/item:scale-110 transition-transform"
                                                    />
                                                ) : (
                                                    <div className="w-2 h-2 rounded-full bg-blue-600/70 dark:bg-blue-500/70 mr-4 group-hover/item:bg-blue-500 transition-colors" aria-hidden="true" />
                                                )}
                                                {toolName}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
