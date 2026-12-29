"use client";

import { useState } from "react";
import Link from "next/link";
import {
    CheckCircle2,
    ChevronRight,
    Loader2,
    Zap,
    Clock,
    DollarSign,
    Calendar,
} from "lucide-react";
import { DynamicLucideIcon } from "@/components/DynamicLucideIcon";
import {
    defaultEstimatorContent,
    type EstimatorContent,
} from "@/lib/content/defaults";
import { trackEvent } from "@/lib/analytics";

const steps = [
    { id: 1, title: "System Scope", desc: "What are we architecting?" },
    { id: 2, title: "Modules", desc: "Select key capabilities" },
    { id: 3, title: "Timeline", desc: "How soon do you need it?" },
    { id: 4, title: "Your Quote", desc: "Get your estimate" },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Estimator({ content }: { content?: EstimatorContent }) {
    const cfg = {
        ...defaultEstimatorContent,
        ...(content || {}),
        use_cases:
            Array.isArray(content?.use_cases) && content.use_cases.length > 0
                ? content.use_cases
                : defaultEstimatorContent.use_cases,
        features: Array.isArray(content?.features)
            ? content.features
            : defaultEstimatorContent.features,
        timelines:
            Array.isArray(content?.timelines) && content.timelines.length > 0
                ? content.timelines
                : defaultEstimatorContent.timelines,
    };
    const useCases = cfg.use_cases;
    const features = cfg.features;
    const timelines = cfg.timelines;
    const [step, setStep] = useState(1);
    const [selectedUseCase, setSelectedUseCase] = useState<string | null>(null);
    const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
    const [selectedTimeline, setSelectedTimeline] = useState<string | null>(null);
    const [formData, setFormData] = useState({ name: "", email: "", business: "", website: "" });
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const getBase = () => useCases.find((u) => u.id === selectedUseCase)?.base || 0;
    const getFeatureCost = () =>
        selectedFeatures.reduce((acc, fId) => acc + (features.find((f) => f.id === fId)?.cost || 0), 0);
    const getMultiplier = () => timelines.find((t) => t.id === selectedTimeline)?.multiplier || 1;
    const totalEstimate = Math.round((getBase() + getFeatureCost()) * getMultiplier());

    const toggleFeature = (id: string) => {
        setSelectedFeatures((prev) =>
            prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
        );
    };

    const prefillConsultationFromEstimate = () => {
        const useCaseLabel = useCases.find((u) => u.id === selectedUseCase)?.label || "AI Systems Architecture";
        const featureLabels = selectedFeatures
            .map((fId) => features.find((f) => f.id === fId)?.label)
            .filter(Boolean)
            .join(", ");
        const timelineLabel = timelines.find((t) => t.id === selectedTimeline)?.label || "Standard";
        const note = `Scope Estimate Request (~$${totalEstimate.toLocaleString()}): ${useCaseLabel}${
            featureLabels ? ` with ${featureLabels}` : ""
        }. Target timeline: ${timelineLabel}.`;
        try {
            window.sessionStorage.setItem("consultation_prefill", note);
            window.dispatchEvent(new CustomEvent("consultation:prefill", { detail: note }));
        } catch {
            // ignore storage errors
        }
    };

    const handleSubmit = async () => {
        setSubmitError(null);
        if (!formData.name.trim()) {
            setSubmitError("Please enter your name.");
            return;
        }
        if (!EMAIL_REGEX.test(formData.email.trim())) {
            setSubmitError("Please enter a valid email address.");
            return;
        }

        setSubmitting(true);
        try {
            const useCaseLabel =
                useCases.find((u) => u.id === selectedUseCase)?.label || selectedUseCase || "";
            const featureLabels = selectedFeatures.map(
                (fId) => features.find((f) => f.id === fId)?.label || fId
            );
            const timelineLabel =
                timelines.find((t) => t.id === selectedTimeline)?.label || selectedTimeline || "";

            const res = await fetch("/api/estimate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: formData.name.trim(),
                    email: formData.email.trim(),
                    business: formData.business.trim(),
                    website: formData.website,
                    useCase: useCaseLabel,
                    features: featureLabels,
                    timeline: timelineLabel,
                    totalEstimate,
                }),
            });

            if (res.ok) {
                setSubmitted(true);
                trackEvent("estimator_completed", useCaseLabel, totalEstimate);
            } else {
                const payload = await res.json().catch(() => ({}));
                setSubmitError(
                    payload?.error || "There was an issue submitting your request. Please try again."
                );
            }
        } catch (err) {
            console.error(err);
            setSubmitError("Failed to send request. Please check your internet connection.");
        } finally {
            setSubmitting(false);
        }
    };

    const canProceed = () => {
        if (step === 1) return !!selectedUseCase;
        if (step === 2) return true;
        if (step === 3) return !!selectedTimeline;
        if (step === 4)
            return formData.name.trim().length > 0 && EMAIL_REGEX.test(formData.email.trim());
        return false;
    };

    const resetEstimator = () => {
        setStep(1);
        setSelectedUseCase(null);
        setSelectedFeatures([]);
        setSelectedTimeline(null);
        setFormData({ name: "", email: "", business: "", website: "" });
        setSubmitted(false);
        setSubmitError(null);
    };

    return (
        <section
            className="py-24 bg-gray-50 dark:bg-zinc-950 border-t border-black/5 dark:border-white/5"
            id="estimator"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
                <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-4">
                        {cfg.title_prefix}{" "}
                        {cfg.title_highlight && (
                            <span className="text-blue-600 dark:text-blue-500">{cfg.title_highlight}</span>
                        )}
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400">
                        {cfg.subtitle}
                    </p>
                </div>

                {/* Step Indicators */}
                <ol aria-label="Estimator progress" className="flex flex-wrap items-center justify-center mb-10 gap-2">
                    {steps.map((s, i) => (
                        <li
                            key={s.id}
                            aria-current={step === s.id ? "step" : undefined}
                            className="flex items-center"
                        >
                            <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300 ${
                                    step > s.id
                                        ? "bg-blue-600 border-blue-600 text-white"
                                        : step === s.id
                                        ? "border-blue-600 text-blue-700 dark:text-blue-400 bg-blue-600/10"
                                        : "border-gray-300 dark:border-zinc-600 text-gray-600 dark:text-gray-400"
                                }`}
                            >
                                {step > s.id ? (
                                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                    s.id
                                )}
                            </div>
                            <span
                                className={`hidden sm:block ml-2 text-sm font-medium mr-4 ${
                                    step === s.id
                                        ? "text-black dark:text-white"
                                        : "text-gray-600 dark:text-gray-400"
                                }`}
                            >
                                {s.title}
                            </span>
                            {i < steps.length - 1 && (
                                <ChevronRight
                                    className="w-4 h-4 text-gray-400 dark:text-zinc-600 mr-2"
                                    aria-hidden="true"
                                />
                            )}
                        </li>
                    ))}
                </ol>

                {/* Card */}
                <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-xl border border-black/5 dark:border-white/5 overflow-hidden">
                    {/* Running Ballpark Ribbon during steps 1–3 */}
                    {!submitted && step < 4 && totalEstimate > 0 && (
                        <div className="px-6 sm:px-8 md:px-12 py-3 bg-blue-50/80 dark:bg-blue-950/30 border-b border-blue-500/15 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                            <span className="font-medium text-blue-900 dark:text-blue-200">
                                Current ballpark estimate
                            </span>
                            <span className="font-extrabold text-blue-700 dark:text-blue-300 tabular-nums">
                                ${totalEstimate.toLocaleString()}
                            </span>
                        </div>
                    )}

                    {/* Step 1 - Use Case */}
                    {step === 1 && (
                        <div className="p-6 sm:p-8 md:p-12 transition-opacity duration-200">
                            <h3 className="text-2xl font-bold text-black dark:text-white mb-2">
                                What system are you building?
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-8">
                                Choose the primary pillar for your RevOps, workflow automation, web, or AI engagement.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {useCases.map((uc) => {
                                    const isSelected = selectedUseCase === uc.id;
                                    return (
                                        <button
                                            key={uc.id}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() => setSelectedUseCase(uc.id)}
                                            className={`p-6 rounded-2xl border-2 text-left transition-all duration-200 ${
                                                isSelected
                                                    ? "border-blue-600 bg-blue-600/5 dark:bg-blue-600/10"
                                                    : "border-gray-200 dark:border-zinc-700 hover:border-blue-300 dark:hover:border-blue-700"
                                            }`}
                                        >
                                            <div
                                                className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
                                                    isSelected
                                                        ? "bg-blue-600 text-white"
                                                        : "bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300"
                                                }`}
                                            >
                                                <DynamicLucideIcon
                                                    name={uc.icon}
                                                    fallback="PhoneCall"
                                                    className="w-5 h-5"
                                                />
                                            </div>
                                            <div className="font-bold text-black dark:text-white mb-1">
                                                {uc.label}
                                            </div>
                                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                                {uc.desc}
                                            </div>
                                            <div className="text-xs text-blue-700 dark:text-blue-400 font-semibold mt-3">
                                                From ${uc.base.toLocaleString()}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Step 2 - Features */}
                    {step === 2 && (
                        <div className="p-6 sm:p-8 md:p-12 transition-opacity duration-200">
                            <h3 className="text-2xl font-bold text-black dark:text-white mb-2">
                                Select additional features
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-8">
                                Choose any integrations or capabilities. You can skip this step.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {features.map((f) => {
                                    const isSelected = selectedFeatures.includes(f.id);
                                    return (
                                        <button
                                            key={f.id}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() => toggleFeature(f.id)}
                                            className={`p-5 rounded-2xl border-2 text-left transition-all duration-200 relative ${
                                                isSelected
                                                    ? "border-blue-600 bg-blue-600/5 dark:bg-blue-600/10"
                                                    : "border-gray-200 dark:border-zinc-700 hover:border-blue-300 dark:hover:border-blue-700"
                                            }`}
                                        >
                                            {isSelected && (
                                                <div className="absolute top-3 right-3">
                                                    <CheckCircle2
                                                        className="w-4 h-4 text-blue-600 dark:text-blue-400"
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                            )}
                                            <div className="font-semibold text-black dark:text-white mb-1 pr-6">
                                                {f.label}
                                            </div>
                                            <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                                                {f.desc}
                                            </div>
                                            <div className="text-xs text-blue-700 dark:text-blue-400 font-bold">
                                                +${f.cost.toLocaleString()}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Step 3 - Timeline */}
                    {step === 3 && (
                        <div className="p-6 sm:p-8 md:p-12 transition-opacity duration-200">
                            <h3 className="text-2xl font-bold text-black dark:text-white mb-2">
                                What&apos;s your timeline?
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-8">
                                Select how quickly you want to go live in production.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {timelines.map((t) => {
                                    const Icon =
                                        t.multiplier > 1 ? Zap : t.multiplier < 1 ? DollarSign : Clock;
                                    const color =
                                        t.multiplier > 1
                                            ? "text-orange-700 dark:text-orange-400 border-orange-500/30 bg-orange-500/10"
                                            : t.multiplier < 1
                                            ? "text-emerald-700 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                                            : "text-blue-700 dark:text-blue-400 border-blue-500/30 bg-blue-500/10";
                                    const noteText =
                                        t.note ||
                                        (t.multiplier > 1
                                            ? `+${Math.round((t.multiplier - 1) * 100)}% priority sprint`
                                            : t.multiplier < 1
                                            ? `${Math.round((1 - t.multiplier) * 100)}% flexible savings`
                                            : "");
                                    const isSelected = selectedTimeline === t.id;
                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() => setSelectedTimeline(t.id)}
                                            className={`p-6 rounded-2xl border-2 text-left transition-all duration-200 ${
                                                isSelected
                                                    ? "border-blue-600 bg-blue-600/5 dark:bg-blue-600/10"
                                                    : "border-gray-200 dark:border-zinc-700 hover:border-blue-300 dark:hover:border-blue-700"
                                            }`}
                                        >
                                            <div
                                                className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border mb-4 ${color}`}
                                            >
                                                <Icon className="w-5 h-5" aria-hidden="true" />
                                            </div>
                                            <div className="font-bold text-black dark:text-white">
                                                {t.label}
                                            </div>
                                            {noteText && (
                                                <div
                                                    className={`text-xs font-medium mt-1 ${
                                                        t.multiplier > 1
                                                            ? "text-orange-700 dark:text-orange-400"
                                                            : t.multiplier < 1
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-blue-700 dark:text-blue-400"
                                                    }`}
                                                >
                                                    {noteText}
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Step 4 - Quote */}
                    {step === 4 && !submitted && (
                        <div className="p-6 sm:p-8 md:p-12 transition-opacity duration-200">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                                {/* Estimate Summary */}
                                <div>
                                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 sm:p-8 text-white mb-6">
                                        <div className="text-sm font-semibold opacity-90 uppercase tracking-wider mb-2">
                                            Your Estimated Investment
                                        </div>
                                        <div className="text-4xl sm:text-5xl font-black mb-1 tabular-nums">
                                            ${totalEstimate.toLocaleString()}
                                        </div>
                                        <div className="text-blue-100 text-sm">
                                            One-time architecture &amp; deployment fee
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                                            <span>
                                                Base: {useCases.find((u) => u.id === selectedUseCase)?.label}
                                            </span>
                                            <span className="font-semibold text-black dark:text-white">
                                                ${getBase().toLocaleString()}
                                            </span>
                                        </div>
                                        {selectedFeatures.map((fId) => {
                                            const f = features.find((item) => item.id === fId);
                                            return f ? (
                                                <div
                                                    key={fId}
                                                    className="flex justify-between text-sm text-gray-600 dark:text-gray-400"
                                                >
                                                    <span>+ {f.label}</span>
                                                    <span className="font-semibold text-black dark:text-white">
                                                        +${f.cost.toLocaleString()}
                                                    </span>
                                                </div>
                                            ) : null;
                                        })}
                                        {selectedTimeline &&
                                            timelines.find((t) => t.id === selectedTimeline)
                                                ?.multiplier !== 1 && (
                                                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                                                    <span>Timeline adjustment</span>
                                                    <span
                                                        className={`font-semibold ${
                                                            getMultiplier() > 1
                                                                ? "text-orange-700 dark:text-orange-400"
                                                                : "text-emerald-700 dark:text-emerald-400"
                                                        }`}
                                                    >
                                                        {getMultiplier() > 1
                                                            ? `+${Math.round((getMultiplier() - 1) * 100)}%`
                                                            : `-${Math.round((1 - getMultiplier()) * 100)}%`}
                                                    </span>
                                                </div>
                                            )}
                                    </div>
                                </div>

                                {/* Contact Form */}
                                <form
                                    id="estimator-quote-form"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        if (!submitting) void handleSubmit();
                                    }}
                                    noValidate
                                >
                                    <h3 className="text-xl font-bold text-black dark:text-white mb-2">
                                        {cfg.proposal_heading}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
                                        {cfg.proposal_subtext}
                                    </p>
                                    {submitError && (
                                        <div
                                            role="alert"
                                            className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 text-sm"
                                        >
                                            {submitError}
                                        </div>
                                    )}
                                    <div className="space-y-4">
                                        <div>
                                            <label
                                                htmlFor="estimator-name"
                                                className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block"
                                            >
                                                Your Name *
                                            </label>
                                            <input
                                                id="estimator-name"
                                                type="text"
                                                required
                                                autoComplete="name"
                                                value={formData.name}
                                                onChange={(e) => {
                                                    setFormData((p) => ({ ...p, name: e.target.value }));
                                                    if (submitError) setSubmitError(null);
                                                }}
                                                placeholder="John Smith"
                                                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="estimator-email"
                                                className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block"
                                            >
                                                Email Address *
                                            </label>
                                            <input
                                                id="estimator-email"
                                                type="email"
                                                required
                                                autoComplete="email"
                                                aria-invalid={
                                                    formData.email.trim().length > 0 &&
                                                    !EMAIL_REGEX.test(formData.email.trim())
                                                }
                                                aria-describedby={
                                                    formData.email.trim().length > 0 &&
                                                    !EMAIL_REGEX.test(formData.email.trim())
                                                        ? "estimator-email-error"
                                                        : undefined
                                                }
                                                value={formData.email}
                                                onChange={(e) => {
                                                    setFormData((p) => ({ ...p, email: e.target.value }));
                                                    if (submitError) setSubmitError(null);
                                                }}
                                                placeholder="john@company.com"
                                                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                            {formData.email.trim().length > 0 &&
                                                !EMAIL_REGEX.test(formData.email.trim()) && (
                                                    <p
                                                        id="estimator-email-error"
                                                        className="mt-1 text-xs text-amber-700 dark:text-amber-400"
                                                    >
                                                        Please enter a valid email address (e.g. name@company.com).
                                                    </p>
                                                )}
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="estimator-business"
                                                className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block"
                                            >
                                                Business / Company
                                            </label>
                                            <input
                                                id="estimator-business"
                                                type="text"
                                                autoComplete="organization"
                                                value={formData.business}
                                                onChange={(e) =>
                                                    setFormData((p) => ({ ...p, business: e.target.value }))
                                                }
                                                placeholder="Your company name"
                                                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        <input
                                            type="text"
                                            name="website"
                                            value={formData.website}
                                            onChange={(e) =>
                                                setFormData((p) => ({ ...p, website: e.target.value }))
                                            }
                                            tabIndex={-1}
                                            autoComplete="off"
                                            aria-hidden="true"
                                            className="hidden"
                                        />
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* Submitted */}
                    {submitted && (
                        <div className="p-8 sm:p-12 text-center">
                            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                                <CheckCircle2 className="w-10 h-10 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                            </div>
                            <h3 className="text-3xl font-bold text-black dark:text-white mb-3">
                                {cfg.success_heading}
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-2">
                                Your estimate has been received.
                            </p>
                            <p className="text-gray-600 dark:text-gray-400 mb-8">
                                {cfg.success_subtext}{" "}
                                <span className="text-blue-700 dark:text-blue-400 font-semibold">
                                    ({formData.email})
                                </span>
                            </p>
                            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-6 max-w-sm mx-auto mb-6">
                                <div className="text-3xl font-black text-blue-700 dark:text-blue-400 mb-1 tabular-nums">
                                    ${totalEstimate.toLocaleString()}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                    Estimated project investment
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Link
                                    href="/#consultation"
                                    onClick={prefillConsultationFromEstimate}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md transition-colors"
                                >
                                    <Calendar className="w-4 h-4" aria-hidden="true" />
                                    <span>Book a Systems Audit Now</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={resetEstimator}
                                    className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                                >
                                    Start New Estimate
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Navigation Footer */}
                    {!submitted && (
                        <div className="px-4 sm:px-8 md:px-12 pb-6 sm:pb-8 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 dark:border-white/5 pt-6">
                            <button
                                type="button"
                                onClick={() => setStep((s) => Math.max(1, s - 1))}
                                disabled={step === 1}
                                className="px-4 sm:px-6 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white disabled:opacity-30 transition-colors"
                            >
                                ← Back
                            </button>

                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                Step {step} of {steps.length}
                            </div>

                            {step < 4 ? (
                                <button
                                    type="button"
                                    onClick={() => setStep((s) => s + 1)}
                                    disabled={!canProceed()}
                                    className="px-6 sm:px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                                >
                                    Continue →
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    form="estimator-quote-form"
                                    disabled={!canProceed() || submitting}
                                    title={
                                        !canProceed()
                                            ? "Enter your name and a valid email address to continue"
                                            : undefined
                                    }
                                    className="px-6 sm:px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Sending...
                                        </>
                                    ) : (
                                        cfg.submit_label || "Get My Proposal →"
                                    )}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
