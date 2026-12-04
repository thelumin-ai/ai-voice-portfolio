import Link from "next/link";
import { ChevronRight } from "lucide-react";
import Portfolio from "@/components/home/Portfolio";
import { getPublicPortfolioProjects } from "@/app/admin/(protected)/portfolio/actions";
import { getSiteSettings } from "@/app/admin/(protected)/settings/actions";
import { getSeoSettings } from "@/app/admin/(protected)/seo/actions";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/seo/site";
import { serializeJsonLd } from "@/lib/seo/jsonLd";
import type { PortfolioProject } from "@/lib/types";

export const revalidate = 300;

export async function generateMetadata() {
    try {
        const { data: settings } = await getSeoSettings();
        const seo = settings?.find((s: { page_path?: string }) => s.page_path === "/portfolio");
        if (seo) {
            return buildPageMetadata({
                title: seo.title || "Portfolio | Abimbola.AI — AI Voice Systems",
                description:
                    seo.description ||
                    "Explore all AI voice architectures, live WebRTC demos, and automation systems built for industry-leading companies.",
                canonicalPath: "/portfolio",
                keywords: seo.keywords,
                ogImageUrl: seo.og_image_url,
            });
        }
    } catch (error) {
        console.error("Error generating metadata for portfolio page:", error);
    }

    return buildPageMetadata({
        title: "Portfolio | Abimbola.AI — AI Voice Systems",
        description:
            "Explore all AI voice architectures, live WebRTC demos, and automation systems built for industry-leading companies.",
        canonicalPath: "/portfolio",
    });
}

export default async function PortfolioPage() {
    const [projectsRaw, settingsRes] = await Promise.all([
        getPublicPortfolioProjects(),
        getSiteSettings(),
    ]);

    const initialProjects = (projectsRaw || []) as PortfolioProject[];
    const initialVapiPublicKey = settingsRes?.data?.vapi_public_key || "";
    const siteUrl = getSiteUrl();

    const portfolioJsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                name: "AI Voice Automation Portfolio | Abimbola Akinsanmi",
                description:
                    "Explore AI voice architectures, live WebRTC demos, call recordings, and workflow automation systems.",
                url: `${siteUrl}/portfolio`,
            },
            {
                "@type": "BreadcrumbList",
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
                    { "@type": "ListItem", position: 2, name: "Portfolio", item: `${siteUrl}/portfolio` },
                ],
            },
        ],
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 transition-colors duration-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(portfolioJsonLd) }}
            />
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px] pt-10">
                <nav
                    aria-label="Breadcrumb"
                    className="flex items-center text-sm text-gray-600 dark:text-gray-400"
                >
                    <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
                        Home
                    </Link>
                    <ChevronRight className="h-4 w-4 mx-2" aria-hidden="true" />
                    <span className="text-black dark:text-white bg-black/5 dark:bg-white/10 px-2 py-1 rounded">
                        Portfolio
                    </span>
                </nav>
            </div>
            <Portfolio
                showAll
                initialProjects={initialProjects}
                initialVapiPublicKey={initialVapiPublicKey}
            />
        </div>
    );
}
