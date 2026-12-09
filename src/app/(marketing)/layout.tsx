import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import dynamic from "next/dynamic";
import { getPublicSiteSettings } from "@/lib/data/public";
import { resolveConsultationLink } from "@/lib/seo/site";
import type { SiteSettingsRecord } from "@/lib/types";

const FloatingChatbot = dynamic(() => import("@/components/FloatingChatbot"));

interface MarketingLayoutProps {
  children: React.ReactNode;
}

export default async function MarketingLayout({ children }: MarketingLayoutProps) {
  let settings: SiteSettingsRecord | null = null;
  try {
    const res = await getPublicSiteSettings();
    settings = (res?.data as SiteSettingsRecord | undefined) ?? null;
  } catch (error) {
    console.error("Failed to load site settings for marketing layout:", error);
  }

  const consultationLink = resolveConsultationLink(settings);
  const brandName = settings?.admin_brand_name?.trim() || "Abimbola.AI";

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:font-semibold focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>
      <Navbar consultationLink={consultationLink} brandName={brandName} />
      <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">
        {children}
      </main>
      <Footer />
      <FloatingChatbot />
    </>
  );
}
