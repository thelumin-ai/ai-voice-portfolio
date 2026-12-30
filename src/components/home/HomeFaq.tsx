import {
    defaultFaqContent,
    type FaqContent,
    type FaqItemContent,
} from "@/lib/content/defaults";
import { polishBrandText } from "@/lib/content/polish";

export type FaqItem = FaqItemContent;
export const HOME_FAQ_ITEMS: FaqItem[] = defaultFaqContent.items;

export default function HomeFaq({ content }: { content?: FaqContent }) {
    const rawItems = Array.isArray(content?.items) ? content.items : defaultFaqContent.items;
    const cfg = {
        ...defaultFaqContent,
        ...(content || {}),
        items: rawItems.map((item) => ({
            question: polishBrandText(item.question),
            answer: polishBrandText(item.answer),
        })),
    };

    if (cfg.items.length === 0) return null;

    return (
        <section
            id="faq"
            className="py-24 bg-white dark:bg-black border-t border-black/5 dark:border-white/5 transition-colors duration-300"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
                <div className="text-center max-w-2xl mx-auto mb-14">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-4">
                        {cfg.title_prefix}{" "}
                        {cfg.title_highlight && (
                            <span className="text-blue-600 dark:text-blue-500">
                                {cfg.title_highlight}
                            </span>
                        )}
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400">
                        {cfg.subtitle}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {cfg.items.map((item, idx) => (
                        <details
                            key={`${item.question}-${idx}`}
                            open={idx < 2}
                            className="group rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/60 p-6 transition-colors hover:border-blue-500/30"
                        >
                            <summary className="cursor-pointer list-none font-bold text-black dark:text-white flex items-start justify-between gap-4 text-base">
                                <h3 className="text-base font-bold text-black dark:text-white m-0">
                                    {item.question}
                                </h3>
                                <span
                                    className="text-blue-700 dark:text-blue-400 font-mono text-lg leading-none shrink-0 group-open:rotate-45 transition-transform"
                                    aria-hidden="true"
                                >
                                    +
                                </span>
                            </summary>
                            <p className="mt-3 text-sm text-gray-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                                {item.answer}
                            </p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}
