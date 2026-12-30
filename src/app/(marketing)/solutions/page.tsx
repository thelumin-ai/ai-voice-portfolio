import Link from 'next/link'
import { ArrowRight, Calendar, ChevronRight, ShieldCheck } from 'lucide-react'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { JsonLd } from '@/components/JsonLd'
import { resolveSolutionHref } from '@/lib/solutions'
import {
  getPublicPublishedServices,
  getPublicSeoByPath,
  getPublicSiteAndContent,
} from '@/lib/data/public'
import { DEFAULT_SERVICES_SEED } from '@/lib/content/defaults'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { resolveConsultationLink } from '@/lib/seo/site'
import { SITE_URL } from '@/lib/site-config'
import type { ServiceRecord } from '@/lib/types'

export const revalidate = 300

const DEFAULT_TITLE = 'AI Systems, Voice Agents & RevOps Solutions | Abimbola.AI'
const DEFAULT_DESCRIPTION =
  'Explore production CRM & RevOps architectures, self-hosted n8n stacks, ERP/accounting sync, custom Shopify & Next.js apps, and omnichannel AI voice agents.'

export async function generateMetadata() {
  try {
    const seo = await getPublicSeoByPath('/solutions')
    if (seo) {
      return buildPageMetadata({
        title: seo.title || DEFAULT_TITLE,
        description: seo.description || DEFAULT_DESCRIPTION,
        canonicalPath: '/solutions',
        keywords: seo.keywords,
        ogImageUrl: seo.og_image_url,
      })
    }
  } catch (error) {
    console.error('Error generating metadata for solutions page:', error)
  }

  return buildPageMetadata({
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    canonicalPath: '/solutions',
  })
}

export default async function SolutionsPage() {
  const [servicesRes, { settings, sections }] = await Promise.all([
    getPublicPublishedServices().catch(() => ({ data: [] })),
    getPublicSiteAndContent(),
  ])

  const dbServices = Array.isArray(servicesRes?.data) ? servicesRes.data : []
  const solutions: ServiceRecord[] =
    dbServices.length > 0
      ? dbServices
      : DEFAULT_SERVICES_SEED.map((s) => ({
          title: s.title,
          description: s.description,
          icon_name: s.icon_name,
          link: s.link,
          status: s.status,
          display_order: s.display_order,
        }))

  const consultationLink = resolveConsultationLink(settings)
  const isExternalConsult = consultationLink.startsWith('http')

  const solutionsJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
        url: `${SITE_URL}/solutions`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Solutions', item: `${SITE_URL}/solutions` },
        ],
      },
      ...solutions.map((service) => ({
        '@type': 'Service',
        name: service.title,
        description: service.description,
        provider: {
          '@type': 'Person',
          '@id': `${SITE_URL}/#person`,
          name: 'Abimbola Akinsanmi',
        },
      })),
    ],
  }

  return (
    <div className="bg-white dark:bg-black min-h-screen pt-12 pb-24 transition-colors duration-300 overflow-x-clip">
      <JsonLd data={solutionsJsonLd} />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1360px]">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center text-sm text-gray-600 dark:text-gray-400 mb-8"
        >
          <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-4 w-4 mx-2" aria-hidden="true" />
          <span className="text-black dark:text-white bg-black/5 dark:bg-white/10 px-2 py-1 rounded">
            Solutions
          </span>
        </nav>

        <div className="max-w-3xl mb-16 relative">
          <div
            className="absolute -top-10 -left-10 w-44 h-44 bg-blue-600/20 blur-[60px] rounded-full pointer-events-none"
            aria-hidden="true"
          />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-400 mb-3 relative z-10">
            Production Systems Architecture
          </p>
          <h1 className="text-4xl md:text-6xl font-extrabold text-black dark:text-white mb-6 leading-tight relative z-10">
            {sections.solutions.title_prefix}{' '}
            {sections.solutions.title_highlight && (
              <span className="text-blue-600 dark:text-blue-500">
                {sections.solutions.title_highlight}
              </span>
            )}
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 leading-relaxed relative z-10">
            {sections.solutions.subtitle} Every architecture ships in 2 to 4 weeks with clean CRM
            schemas, HMAC-verified webhooks, automated retry logging, and full infrastructure
            ownership.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-20">
          {solutions.map((solution, index) => {
            const href = resolveSolutionHref(solution)
            return (
              <div
                key={solution.id || `${solution.title}-${index}`}
                className="bg-gray-50/70 dark:bg-zinc-950 border border-black/10 dark:border-white/10 rounded-3xl p-7 md:p-8 flex flex-col group hover:border-blue-500/50 hover:shadow-2xl transition-all duration-300"
              >
                <div className="w-13 h-13 rounded-2xl bg-blue-600/10 dark:bg-blue-500/15 border border-blue-600/20 flex items-center justify-center text-blue-700 dark:text-blue-400 mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <DynamicLucideIcon
                    name={solution.icon_name}
                    fallback="Cpu"
                    className="h-6 w-6"
                  />
                </div>
                <h2 className="text-xl font-bold text-black dark:text-white mb-3">
                  {solution.title}
                </h2>
                <p className="text-gray-600 dark:text-gray-400 text-sm md:text-base leading-relaxed mb-7 flex-grow">
                  {solution.description}
                </p>
                <Link
                  href={href}
                  className="inline-flex items-center text-sm font-bold text-blue-700 dark:text-blue-400 hover:underline mt-auto"
                >
                  Explore architecture
                  <span className="sr-only"> for {solution.title}</span>
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </Link>
              </div>
            )
          })}
        </div>

        {/* Bottom Attribution & CTA */}
        <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-gray-950 dark:bg-zinc-900/90 p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Engineered by Abimbola Akinsanmi — Luminous Automation</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Not sure which pillar will unlock the fastest ROI?
            </h2>
            <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
              Read more about my{' '}
              <Link href="/about" className="text-blue-400 hover:underline font-medium">
                engineering philosophy and full stack
              </Link>
              , browse{' '}
              <Link href="/use-cases" className="text-blue-400 hover:underline font-medium">
                industry system blueprints
              </Link>
              , or book a diagnostic audit to map your exact bottlenecks.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={consultationLink}
              target={isExternalConsult ? '_blank' : undefined}
              rel={isExternalConsult ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-black hover:bg-zinc-200 transition-colors"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Book a Systems Audit
            </Link>
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              View Case Studies
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
