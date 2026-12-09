export interface FaqItem {
    question: string;
    answer: string;
}

export const HOME_FAQ_ITEMS: FaqItem[] = [
    {
        question: "How realistic and fast are your AI voice agents?",
        answer:
            "Production deployments run on sub-500ms turn-taking pipelines using Vapi, Retell AI, or ElevenLabs Conversational AI with Deepgram streaming ASR and natural voice synthesis. Agents handle barge-in interruptions, filler pacing, and warm handoffs seamlessly.",
    },
    {
        question: "Which CRMs, calendars, and phone systems can you integrate?",
        answer:
            "Every system connects natively via webhooks and APIs to GoHighLevel, HubSpot, Salesforce, Follow Up Boss, Google Calendar, Calendly, Cal.com, Shopify, and custom ERP/PostgreSQL backends—plus Twilio, Telnyx, or existing SIP trunks.",
    },
    {
        question: "How long does it take to launch a production voice AI system?",
        answer:
            "A focused inbound receptionist or speed-to-lead outbound agent typically launches in 10 to 14 days, including conversation design, tool-calling integration, call stress-testing, and live call monitoring.",
    },
    {
        question: "Can the AI transfer a live caller to my team mid-conversation?",
        answer:
            "Yes. Warm SIP transfers pass a concise caller summary and qualification score to your rep before bridging the line, with automatic fallback routing or voicemail capture if no human is available.",
    },
    {
        question: "How are call data, recordings, and compliance handled?",
        answer:
            "Calls run over encrypted TLS/SRTP transport with configurable call-recording disclosures, PII redaction options, zero-retention LLM endpoints where required, and architecture patterns suitable for HIPAA-ready and SOC2-aligned environments.",
    },
    {
        question: "What does an AI voice automation engagement typically cost?",
        answer:
            "One-time architecture and deployment projects typically range from $1,500 to $5,000+ depending on call flows, CRM integrations, and multi-language requirements. Ongoing carrier/LLM usage is billed directly through your own provider accounts with zero hidden markup.",
    },
];

export default function HomeFaq() {
    return (
        <section
            id="faq"
            className="py-24 bg-white dark:bg-black border-t border-black/5 dark:border-white/5 transition-colors duration-300"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
                <div className="text-center max-w-2xl mx-auto mb-14">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-4">
                        Frequently Asked <span className="text-blue-600 dark:text-blue-500">Questions</span>
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400">
                        Straight engineering answers on latency, integrations, security, and rollout timelines.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {HOME_FAQ_ITEMS.map((item, idx) => (
                        <details
                            key={item.question}
                            open={idx < 2}
                            className="group rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/60 p-6 transition-colors hover:border-blue-500/30"
                        >
                            <summary className="cursor-pointer list-none font-bold text-black dark:text-white flex items-start justify-between gap-4 text-base">
                                <span>{item.question}</span>
                                <span
                                    className="text-blue-700 dark:text-blue-400 font-mono text-lg leading-none shrink-0 group-open:rotate-45 transition-transform"
                                    aria-hidden="true"
                                >
                                    +
                                </span>
                            </summary>
                            <p className="mt-3 text-sm text-gray-600 dark:text-zinc-300 leading-relaxed">
                                {item.answer}
                            </p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}
