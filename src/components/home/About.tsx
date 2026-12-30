import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { defaultAboutContent, type AboutContent } from "@/lib/content/defaults";
import { polishAboutSkill, polishBrandText } from "@/lib/content/polish";
import { isSafeHttpUrl, sanitizeHref } from "@/lib/url";

interface AboutProps {
    profileImageUrl?: string;
    consultationLink?: string;
    socialLinks?: { twitter?: string; linkedin?: string; github?: string };
    content?: AboutContent;
}

function getRealProfileUrl(raw?: string | null): string {
    const safe = sanitizeHref(raw, "");
    if (!safe) return "";
    try {
        const parsed = new URL(safe);
        const pathClean = parsed.pathname.replace(/\/+$/, "");
        if (!pathClean || pathClean === "/in") return "";
        return safe;
    } catch {
        return "";
    }
}

export default function About({
    profileImageUrl,
    consultationLink = "/#consultation",
    socialLinks,
    content,
}: AboutProps) {
    const name = polishBrandText(content?.name || defaultAboutContent.name);
    const title = polishBrandText(content?.title || defaultAboutContent.title);
    const bio = (content?.bio || defaultAboutContent.bio).map((p) => polishBrandText(p));
    const skills = (content?.skills || defaultAboutContent.skills).map(polishAboutSkill);
    const ctaText = content?.cta_text || defaultAboutContent.cta_text;
    const linkedinText = content?.linkedin_text || defaultAboutContent.linkedin_text;
    const safeConsultationLink = sanitizeHref(consultationLink, "/#consultation");
    const isExternalConsult = safeConsultationLink.startsWith("http");
    const safeLinkedinUrl = getRealProfileUrl(socialLinks?.linkedin);
    const safeProfileImage =
        profileImageUrl &&
        (isSafeHttpUrl(profileImageUrl) ||
            (profileImageUrl.startsWith("/") && !profileImageUrl.startsWith("//")))
            ? profileImageUrl
            : "https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=1000&auto=format&fit=crop";

    const ampIdx = title.indexOf(" & ");

    return (
        <section
            className="py-24 bg-gray-50 dark:bg-black relative border-t border-black/5 dark:border-white/5 overflow-hidden transition-colors duration-300"
            id="about"
        >
            <div className="absolute top-1/2 right-0 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" aria-hidden="true" />

            <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 max-w-[1400px]">
                <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
                    <div className="w-full lg:w-1/2">
                        <div className="relative">
                            <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-blue-500/30 rounded-tl-xl pointer-events-none" aria-hidden="true" />
                            <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-blue-500/30 rounded-br-xl pointer-events-none" aria-hidden="true" />

                            <div className="aspect-[3/4] rounded-2xl overflow-hidden relative border border-black/10 dark:border-white/10 shadow-sm dark:shadow-none bg-gray-200 dark:bg-zinc-900 transition-colors duration-300 group">
                                <SafeImage
                                    src={safeProfileImage}
                                    alt={`${name} — AI Systems Architect & RevOps Engineer`}
                                    fill
                                    sizes="(max-width: 1024px) 100vw, 50vw"
                                    className="object-cover object-top md:grayscale md:group-hover:grayscale-0 transition-[filter] duration-300"
                                />
                                <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />
                                <div className="absolute bottom-6 left-6 right-6 z-20">
                                    <p className="text-2xl font-bold text-white">{name}</p>
                                    <p className="text-blue-300 font-medium">{title}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="w-full lg:w-1/2">
                        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-6 transition-colors duration-300">
                            {ampIdx !== -1 ? (
                                <>
                                    {title.slice(0, ampIdx)} &amp;{" "}
                                    <span className="text-blue-600 dark:text-blue-500">
                                        {title.slice(ampIdx + 3)}
                                    </span>
                                </>
                            ) : (
                                title
                            )}
                        </h2>
                        <div className="space-y-6 text-lg text-gray-600 dark:text-gray-400 mb-8 transition-colors duration-300">
                            {bio.map((paragraph, i) => (
                                <p key={i}>{paragraph}</p>
                            ))}
                            <ul className="space-y-3 pt-4">
                                {skills.map((skill) => (
                                    <li key={skill} className="flex items-center text-gray-700 dark:text-gray-300 transition-colors duration-300">
                                        <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 mr-3 flex-shrink-0" aria-hidden="true" />
                                        {skill}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="flex flex-wrap gap-4 mt-8">
                            <Link
                                href={safeConsultationLink}
                                target={isExternalConsult ? "_blank" : undefined}
                                rel={isExternalConsult ? "noopener noreferrer" : undefined}
                                className="inline-flex items-center justify-center rounded-lg bg-black dark:bg-white px-8 py-4 text-sm font-semibold text-white dark:text-black shadow-sm hover:bg-gray-800 dark:hover:bg-gray-200 transition-all"
                            >
                                {ctaText}
                            </Link>

                            <Link
                                href="/about"
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-black/15 dark:border-white/20 bg-transparent px-7 py-4 text-sm font-semibold text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-all"
                            >
                                Full Story &amp; Stack
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>

                            {safeLinkedinUrl && (
                                <Link
                                    href={safeLinkedinUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center rounded-lg border border-black/15 dark:border-white/20 bg-transparent px-8 py-4 text-sm font-semibold text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-all"
                                >
                                    <svg className="w-5 h-5 mr-2 -ml-1" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                    </svg>
                                    {linkedinText}
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
