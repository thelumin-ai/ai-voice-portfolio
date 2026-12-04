"use client";

import { Calendar, ArrowRight } from "lucide-react";
import { useState } from "react";
import { sanitizeHref } from "@/lib/url";

export default function Consultation({
    consultationLink = "https://www.upwork.com/services/product/development-it-abimbola-1889268991195383021",
}: {
    consultationLink?: string;
}) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
    const [errorMessage, setErrorMessage] = useState<string>("");
    const safeConsultationLink = sanitizeHref(consultationLink, "https://www.upwork.com");
    const isExternalConsult = safeConsultationLink.startsWith("http");

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitStatus("idle");
        setErrorMessage("");

        const formData = new FormData(e.currentTarget);
        const data = {
            name: String(formData.get("name") || "").trim(),
            email: String(formData.get("email") || "").trim(),
            company: String(formData.get("company") || "").trim(),
            phone: String(formData.get("phone") || "").trim(),
            message: String(formData.get("message") || "").trim(),
            website: String(formData.get("website") || "").trim(),
        };

        try {
            const res = await fetch("/api/leads", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (res.ok) {
                setSubmitStatus("success");
            } else {
                const payload = await res.json().catch(() => ({}));
                setErrorMessage(
                    typeof payload?.error === "string" && payload.error.trim()
                        ? payload.error
                        : "There was an error sending your message. Please check your details and try again."
                );
                setSubmitStatus("error");
            }
        } catch {
            setErrorMessage("Network error while sending your message. Please try again.");
            setSubmitStatus("error");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="py-24 bg-blue-950 text-white relative overflow-hidden" id="consultation">
            <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
                <div className="absolute inset-0 bg-[radial-gradient(rgba(96,165,250,0.22)_1px,transparent_1px)] [background-size:24px_24px] opacity-30" />
                <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-blue-900/90 via-transparent to-black" />
            </div>

            <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 max-w-[1400px]">
                <div className="bg-zinc-950/85 backdrop-blur-lg border border-blue-500/30 rounded-2xl p-5 sm:p-8 md:p-14 max-w-4xl mx-auto text-center shadow-2xl">
                    <div>
                        <div className="mx-auto w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-8 border border-blue-500/30">
                            <Calendar className="h-8 w-8 text-blue-400" aria-hidden="true" />
                        </div>

                        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-6">
                            Stop Missing Revenue Opportunities
                        </h2>

                        <p className="text-lg sm:text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
                            Book a discovery call to map out exactly how AI voice agents and smart chatbots can instantly follow up, qualify leads, and pack your calendar.
                        </p>

                        <div className="bg-black/50 p-4 sm:p-6 rounded-xl border border-white/10 mt-8 text-left max-w-xl mx-auto">
                            {submitStatus === "success" ? (
                                <div role="status" aria-live="polite" className="text-center p-6 bg-emerald-500/10 border border-emerald-500/25 rounded-lg space-y-4">
                                    <h3 className="text-xl font-bold text-emerald-300">Message Sent!</h3>
                                    <p className="text-emerald-100 text-sm">
                                        Thanks for reaching out. I&apos;ll get back to you shortly to schedule our strategy session.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setSubmitStatus("idle")}
                                        className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-white/20 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                                    >
                                        Send Another Message
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {/* Anti-spam honeypot */}
                                    <div className="hidden" aria-hidden="true">
                                        <label htmlFor="consultation-website">Website</label>
                                        <input
                                            id="consultation-website"
                                            type="text"
                                            name="website"
                                            tabIndex={-1}
                                            autoComplete="off"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label htmlFor="consultation-name" className="text-sm font-medium text-gray-200">
                                                Name *
                                            </label>
                                            <input
                                                id="consultation-name"
                                                required
                                                type="text"
                                                name="name"
                                                autoComplete="name"
                                                className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-md text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                                                placeholder="John Doe"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label htmlFor="consultation-email" className="text-sm font-medium text-gray-200">
                                                Email *
                                            </label>
                                            <input
                                                id="consultation-email"
                                                required
                                                type="email"
                                                name="email"
                                                autoComplete="email"
                                                className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-md text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                                                placeholder="john@company.com"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label htmlFor="consultation-company" className="text-sm font-medium text-gray-200">
                                                Company
                                            </label>
                                            <input
                                                id="consultation-company"
                                                type="text"
                                                name="company"
                                                autoComplete="organization"
                                                className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-md text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                                                placeholder="Acme Corp"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label htmlFor="consultation-phone" className="text-sm font-medium text-gray-200">
                                                Phone
                                            </label>
                                            <input
                                                id="consultation-phone"
                                                type="tel"
                                                name="phone"
                                                autoComplete="tel"
                                                className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-md text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                                                placeholder="+1 (555) 000-0000"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label htmlFor="consultation-message" className="text-sm font-medium text-gray-200">
                                            Message
                                        </label>
                                        <textarea
                                            id="consultation-message"
                                            name="message"
                                            rows={3}
                                            className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-md text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                                            placeholder="Tell me about your current bottlenecks..."
                                        />
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-stretch gap-4 pt-2">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="w-full min-h-[52px] inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 font-bold text-white shadow-[0_0_40px_-10px_rgba(59,130,246,0.6)] hover:bg-blue-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                                        >
                                            {isSubmitting ? "Sending..." : "Request Consultation"}
                                        </button>
                                        <a
                                            href={safeConsultationLink}
                                            target={isExternalConsult ? "_blank" : undefined}
                                            rel={isExternalConsult ? "noopener noreferrer" : undefined}
                                            className="w-full min-h-[52px] flex items-center justify-center px-6 py-3 border border-white/20 rounded-lg text-white hover:bg-white/10 font-bold transition-all text-center whitespace-nowrap"
                                        >
                                            Schedule Directly
                                            <ArrowRight className="ml-2 h-5 w-5 shrink-0" aria-hidden="true" />
                                        </a>
                                    </div>
                                    {submitStatus === "error" && (
                                        <p role="alert" className="text-red-300 text-sm mt-2">
                                            {errorMessage}
                                        </p>
                                    )}
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
