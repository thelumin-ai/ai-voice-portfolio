import nextDynamic from 'next/dynamic';
import Hero from "@/components/home/Hero";
import Problem from "@/components/home/Problem";
import Solutions from "@/components/home/Solutions";
import UseCases, { type UseCaseCardDto } from "@/components/home/UseCases";
import HowItWorks from "@/components/home/HowItWorks";
import TechStack from "@/components/home/TechStack";
import About from "@/components/home/About";
import LatestInsights from "@/components/home/LatestInsights";
import HomeFaq from "@/components/home/HomeFaq";
import {
  getPublicHiddenUseCaseSlugs,
  getPublicPortfolioProjects,
  getPublicPublishedBlogIndex,
  getPublicPublishedProcessSteps,
  getPublicPublishedServices,
  getPublicPublishedTechStack,
  getPublicPublishedTestimonials,
  getPublicPublishedUseCases,
  getPublicSeoByPath,
  getPublicSiteAndContent,
} from "@/lib/data/public";
import type { PortfolioProject } from "@/lib/types";
import { defaultSiteContentBundle } from "@/lib/content/defaults";
import { mergePublishedUseCases } from "@/lib/useCasesData";
import { normalizeSocialProfileUrl } from "@/lib/content/polish";
import { serializeJsonLd } from "@/lib/seo/jsonLd";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  getSiteUrl,
  resolveConsultationLink,
  resolveSecondaryExternalLink,
} from "@/lib/seo/site";

export const revalidate = 60;

export async function generateMetadata() {
  try {
    const homeSeo = await getPublicSeoByPath('/');

    if (homeSeo) {
      return buildPageMetadata({
        title: homeSeo.title || "AI Systems Architect | RevOps, CRM, Workflow Automation & AI Agents",
        description:
          homeSeo.description ||
          "AI Systems Architect, RevOps & Automation Engineer building CRM pipelines, self-hosted automation stacks, ERP/accounting sync, custom Shopify & web apps, and omnichannel AI agents.",
        canonicalPath: '/',
        keywords: homeSeo.keywords,
        ogImageUrl: homeSeo.og_image_url,
      });
    }
  } catch (error) {
    console.error("Error generating metadata for home page:", error);
  }

  return buildPageMetadata({
    title: "AI Systems Architect | RevOps, CRM, Workflow Automation & AI Agents",
    description:
      "AI Systems Architect, RevOps & Automation Engineer building CRM pipelines, self-hosted automation stacks, ERP/accounting sync, custom Shopify & web apps, and omnichannel AI agents.",
    canonicalPath: '/',
  });
}

const Portfolio = nextDynamic(() => import("@/components/home/Portfolio"));
const Testimonials = nextDynamic(() => import("@/components/home/Testimonials"));
const Consultation = nextDynamic(() => import("@/components/home/Consultation"));
const Estimator = nextDynamic(() => import("@/components/home/Estimator"));
const RoiCalculator = nextDynamic(() => import("@/components/home/RoiCalculator"));

export default async function Home() {
  const [
    siteAndContentRes,
    testimonialsRes,
    servicesRes,
    useCasesRes,
    hiddenUseCaseSlugsRes,
    portfolioRes,
    processStepsRes,
    techStackRes,
    blogRes,
  ] = await Promise.allSettled([
    getPublicSiteAndContent(),
    getPublicPublishedTestimonials(),
    getPublicPublishedServices(),
    getPublicPublishedUseCases(true),
    getPublicHiddenUseCaseSlugs(),
    getPublicPortfolioProjects({ includeBody: false, limit: 6, featuredFirst: true }),
    getPublicPublishedProcessSteps(),
    getPublicPublishedTechStack(),
    getPublicPublishedBlogIndex(),
  ]);

  const settings =
    siteAndContentRes.status === 'fulfilled' ? siteAndContentRes.value?.settings : undefined;
  const contentSettings =
    siteAndContentRes.status === 'fulfilled'
      ? {
          hero: siteAndContentRes.value.hero,
          about: siteAndContentRes.value.about,
          problem: siteAndContentRes.value.problem,
          sections: siteAndContentRes.value.sections,
          estimator: siteAndContentRes.value.estimator,
          roi: siteAndContentRes.value.roi,
          faq: siteAndContentRes.value.faq,
          consultation: siteAndContentRes.value.consultation,
        }
      : {
          hero: defaultSiteContentBundle.hero,
          about: defaultSiteContentBundle.about,
          problem: defaultSiteContentBundle.problem,
          sections: defaultSiteContentBundle.sections,
          estimator: defaultSiteContentBundle.estimator,
          roi: defaultSiteContentBundle.roi,
          faq: defaultSiteContentBundle.faq,
          consultation: defaultSiteContentBundle.consultation,
        };

  const latestPosts =
    blogRes.status === 'fulfilled' ? (blogRes.value?.data || []).slice(0, 3) : [];
  const testimonials =
    testimonialsRes.status === 'fulfilled' ? testimonialsRes.value?.data || [] : [];
  const services = servicesRes.status === 'fulfilled' ? servicesRes.value?.data || [] : [];
  const dbUseCases = useCasesRes.status === 'fulfilled' ? useCasesRes.value?.data || [] : [];
  const hiddenUseCaseSlugs =
    hiddenUseCaseSlugsRes.status === 'fulfilled' ? hiddenUseCaseSlugsRes.value : new Set<string>();

  // Resolve and slim use cases on the server so 74 KB of use-case transcripts stay out of the client bundle
  const useCaseCards: UseCaseCardDto[] = mergePublishedUseCases(
    dbUseCases,
    hiddenUseCaseSlugs
  ).map((uc) => ({
    industry_slug: uc.industry_slug,
    name: uc.name,
    headline: uc.headline,
    cover_image_url: uc.cover_image_url,
    icon_name: uc.icon_name,
  }));

  const portfolioProjects =
    portfolioRes.status === 'fulfilled' ? ((portfolioRes.value || []) as PortfolioProject[]) : [];
  const processSteps =
    processStepsRes.status === 'fulfilled' ? processStepsRes.value?.data || [] : [];
  const techStack = techStackRes.status === 'fulfilled' ? techStackRes.value?.data || [] : [];

  const consultationLink = resolveConsultationLink(settings);
  const secondaryExternalLink = resolveSecondaryExternalLink(settings);
  const siteUrl = getSiteUrl();
  const personName = contentSettings.about?.name || 'Abimbola Akinsanmi';
  const sameAsLinks = [
    settings?.social_links?.linkedin,
    settings?.social_links?.github,
    settings?.social_links?.twitter,
    settings?.social_links?.tiktok,
    normalizeSocialProfileUrl('instagram', settings?.social_links?.instagram) || undefined,
    settings?.social_links?.youtube,
  ].filter((link): link is string => Boolean(link));

  const homeStructuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${siteUrl}/#person`,
        name: personName,
        jobTitle: contentSettings.about?.title || 'AI Systems Architect, RevOps & Automation Engineer',
        url: siteUrl,
        ...(sameAsLinks.length > 0 ? { sameAs: sameAsLinks } : {}),
      },
      {
        '@type': 'ProfessionalService',
        '@id': `${siteUrl}/#service`,
        name: `${personName} — AI Systems Architecture & RevOps`,
        description:
          contentSettings.hero?.subtext ||
          'CRM pipelines, self-hosted automation infrastructure, ERP/accounting integrations, custom Shopify & web tools, and omnichannel AI agents.',
        serviceType: 'AI Systems Architecture, RevOps & Workflow Engineering',
        url: siteUrl,
        provider: { '@id': `${siteUrl}/#person` },
      },
      ...(contentSettings.faq.items.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: contentSettings.faq.items.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-black w-full overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeStructuredData) }}
      />
      <Hero consultationLink={consultationLink} content={contentSettings.hero} />
      <Problem content={contentSettings.problem} />
      <Solutions initialServices={services} heading={contentSettings.sections.solutions} />
      <UseCases initialUseCases={useCaseCards} heading={contentSettings.sections.use_cases} />
      <Portfolio
        initialProjects={portfolioProjects}
        initialVapiPublicKey={settings?.vapi_public_key || ''}
        heading={contentSettings.sections.portfolio}
      />
      <Estimator content={contentSettings.estimator} />
      <RoiCalculator content={contentSettings.roi} />
      <Testimonials
        initialTestimonials={testimonials}
        heading={contentSettings.sections.testimonials}
      />
      <HowItWorks
        initialSteps={processSteps}
        heading={contentSettings.sections.how_it_works}
      />
      <TechStack
        initialTechStack={techStack}
        heading={contentSettings.sections.tech_stack}
      />
      <LatestInsights
        posts={latestPosts}
        heading={contentSettings.sections.latest_insights}
      />
      <About
        profileImageUrl={settings?.profile_image_url}
        consultationLink={consultationLink}
        socialLinks={settings?.social_links}
        content={contentSettings.about}
      />
      <HomeFaq content={contentSettings.faq} />
      <Consultation
        consultationLink={consultationLink}
        secondaryExternalLink={secondaryExternalLink}
        content={contentSettings.consultation}
      />
    </div>
  );
}
