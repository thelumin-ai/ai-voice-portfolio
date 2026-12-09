import Link from 'next/link';
import { Github, Linkedin, Twitter, Rss } from 'lucide-react';
import { getPublicSiteSettings } from '@/lib/data/public';
import { sanitizeHref } from '@/lib/url';
import { resolveConsultationLink } from '@/lib/seo/site';

function getSpecificSocialUrl(raw?: string | null): string {
    const safe = sanitizeHref(raw, '');
    if (!safe) return '';
    try {
        const parsed = new URL(safe);
        const pathClean = parsed.pathname.replace(/\/+$/, '');
        if (!pathClean || pathClean === '/in') return '';
        return safe;
    } catch {
        return '';
    }
}

export default async function Footer() {
    let settings: Awaited<ReturnType<typeof getPublicSiteSettings>>['data'] | undefined;
    try {
        const res = await getPublicSiteSettings();
        settings = res?.data;
    } catch (error) {
        console.error('Failed to fetch settings in Footer:', error);
    }

    const twitterUrl = getSpecificSocialUrl(settings?.social_links?.twitter);
    const linkedinUrl = getSpecificSocialUrl(settings?.social_links?.linkedin);
    const githubUrl = getSpecificSocialUrl(settings?.social_links?.github);
    const brandName = settings?.admin_brand_name?.trim() || 'Abimbola.AI';
    const footerText =
        settings?.footer_text ||
        `© ${new Date().getFullYear()} Abimbola Akinsanmi. All rights reserved.`;

    const consultationLink = resolveConsultationLink(settings);
    const isExternalConsult = consultationLink.startsWith('http');

    return (
        <footer className="border-t border-black/10 dark:border-white/10 bg-gray-50 dark:bg-black pt-12 pb-24 sm:pb-14 transition-colors duration-300">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="space-y-4">
                        <Link
                            href="/"
                            className="text-xl font-bold tracking-tighter text-black dark:text-white transition-colors duration-300"
                        >
                            {brandName.includes('.') ? (
                                <>
                                    {brandName.split('.')[0]}
                                    <span className="text-blue-600 dark:text-blue-500">
                                        .{brandName.split('.').slice(1).join('.')}
                                    </span>
                                </>
                            ) : (
                                brandName
                            )}
                        </Link>
                        <p className="text-gray-600 dark:text-gray-400 text-sm transition-colors duration-300">
                            Designing intelligent voice systems that instantly call leads, qualify prospects, and schedule appointments automatically.
                        </p>
                        <div className="flex items-center gap-1 pt-1 -ml-2.5">
                            {twitterUrl && (
                                <a
                                    href={twitterUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                    aria-label="X (Twitter)"
                                >
                                    <Twitter className="h-5 w-5" aria-hidden="true" />
                                </a>
                            )}
                            {linkedinUrl && (
                                <a
                                    href={linkedinUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                    aria-label="LinkedIn"
                                >
                                    <Linkedin className="h-5 w-5" aria-hidden="true" />
                                </a>
                            )}
                            {githubUrl && (
                                <a
                                    href={githubUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                    aria-label="GitHub"
                                >
                                    <Github className="h-5 w-5" aria-hidden="true" />
                                </a>
                            )}
                            <Link
                                href="/rss.xml"
                                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                aria-label="Blog RSS Feed"
                            >
                                <Rss className="h-5 w-5" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>

                    <div>
                        <h2 className="text-sm font-semibold tracking-wider text-black dark:text-white uppercase mb-4 transition-colors duration-300">
                            Solutions
                        </h2>
                        <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                            <li><Link href="/use-cases/customer-support" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Inbound Calling</Link></li>
                            <li><Link href="/use-cases/sales" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Outbound Systems</Link></li>
                            <li><Link href="/use-cases/real-estate" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Lead Qualification</Link></li>
                            <li><Link href="/use-cases/scheduling" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Appointment Booking</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-sm font-semibold tracking-wider text-black dark:text-white uppercase mb-4 transition-colors duration-300">
                            Explore
                        </h2>
                        <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                            <li><Link href="/portfolio" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Portfolio</Link></li>
                            <li><Link href="/playground" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Voice Playground</Link></li>
                            <li><Link href="/use-cases" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Use Cases</Link></li>
                            <li><Link href="/blog" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">Blog &amp; Insights</Link></li>
                            <li><Link href="/#about" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">About</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-sm font-semibold tracking-wider text-black dark:text-white uppercase mb-4 transition-colors duration-300">
                            Start Here
                        </h2>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 transition-colors duration-300">
                            Ready to automate your calls?
                        </p>
                        <Link
                            href={consultationLink}
                            target={isExternalConsult ? "_blank" : undefined}
                            rel={isExternalConsult ? "noopener noreferrer" : undefined}
                            className="inline-flex items-center justify-center rounded-md bg-black border border-black dark:bg-white/10 dark:border-white/20 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 dark:hover:bg-white/20 transition-all"
                        >
                            Book a Consultation
                        </Link>
                    </div>
                </div>
                <div className="mt-12 border-t border-black/10 dark:border-white/10 pt-8 sm:pr-20 flex flex-col md:flex-row items-center justify-between transition-colors duration-300 gap-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        {footerText}
                    </p>
                    <div className="flex flex-wrap gap-6 text-sm text-gray-600 dark:text-gray-400">
                        <Link href="/privacy" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                            Privacy Policy
                        </Link>
                        <Link href="/terms" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                            Terms of Service
                        </Link>
                        <Link href="/rss.xml" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
                            RSS Feed
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
