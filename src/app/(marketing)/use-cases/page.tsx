import {
  getHiddenUseCaseSlugs,
  getPublishedUseCases,
} from '@/app/admin/(protected)/use-cases/actions'
import { getSeoSettings } from '@/app/admin/(protected)/seo/actions'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { mergePublishedUseCases } from '@/lib/useCasesData'
import { isSafeHttpUrl } from '@/lib/url'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { getSiteUrl } from '@/lib/seo/site'
import { serializeJsonLd } from '@/lib/seo/jsonLd'

export const revalidate = 300

export async function generateMetadata() {
  try {
    const { data: settings } = await getSeoSettings()
    const seo = settings?.find((s: { page_path?: string }) => s.page_path === '/use-cases')
    if (seo) {
      return buildPageMetadata({
        title: seo.title || 'AI Voice Agent Use Cases & Industry Deployments | Abimbola.AI',
        description:
          seo.description ||
          'Explore dedicated AI voice agent architectures across Real Estate, Solar, Home Services, Consulting, Finance, Support, Sales, IVR 2.0, and CRM Sync.',
        canonicalPath: '/use-cases',
        keywords: seo.keywords,
        ogImageUrl: seo.og_image_url,
      })
    }
  } catch (error) {
    console.error('Error generating metadata for use-cases page:', error)
  }

  return buildPageMetadata({
    title: 'AI Voice Agent Use Cases & Industry Deployments | Abimbola.AI',
    description:
      'Explore dedicated AI voice agent architectures across Real Estate, Solar, Home Services, Consulting, Finance, Support, Sales, IVR 2.0, and CRM Sync.',
    canonicalPath: '/use-cases',
  })
}

export default async function UseCasesIndexPage() {
  const [useCasesRes, hiddenSlugs] = await Promise.all([
    getPublishedUseCases().catch(() => ({ data: null })),
    getHiddenUseCaseSlugs().catch(() => new Set<string>()),
  ])

  const useCases = mergePublishedUseCases(useCasesRes?.data ?? null, hiddenSlugs)
  const siteUrl = getSiteUrl()

  const useCasesJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'AI Voice Agent Use Cases & Industry Deployments',
        description:
          'Dedicated AI voice agent architectures, qualification logic, and CRM integrations by industry.',
        url: `${siteUrl}/use-cases`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Use Cases', item: `${siteUrl}/use-cases` },
        ],
      },
    ],
  }

  return (
    <div className="bg-white dark:bg-black min-h-screen pt-12 pb-20 transition-colors duration-300 overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(useCasesJsonLd) }}
      />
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
            Use Cases
          </span>
        </nav>

        {/* Hero Header */}
        <div className="max-w-3xl mb-16">
          <div className="relative">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-600/20 blur-[50px] rounded-full pointer-events-none" />
            <h1 className="text-4xl md:text-6xl font-extrabold text-black dark:text-white mb-6 leading-tight relative z-10 transition-colors duration-300">
              Dedicated <span className="text-blue-600 dark:text-blue-500">AI Voice</span> Use Cases
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 leading-relaxed transition-colors duration-300">
              Every industry and phone workflow has its own caller psychology, qualification logic, and CRM stack. Select a use case below to explore its full architecture, real call scenarios, and sample conversation transcript.
            </p>
          </div>
        </div>

        {/* Use Cases Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {useCases.map((useCase) => {
            const coverUrl =
              useCase.cover_image_url &&
              (isSafeHttpUrl(useCase.cover_image_url) ||
                (useCase.cover_image_url.startsWith('/') &&
                  !useCase.cover_image_url.startsWith('//')))
                ? useCase.cover_image_url
                : 'https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=1000&auto=format&fit=crop'
            const topStat = useCase.results?.[0]

            return (
              <Link
                key={useCase.industry_slug}
                href={`/use-cases/${useCase.industry_slug}`}
                className="group rounded-3xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-950 overflow-hidden flex flex-col hover:border-blue-500/50 hover:shadow-2xl transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="relative h-52 w-full overflow-hidden bg-zinc-900">
                  <Image
                    src={coverUrl}
                    alt={useCase.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transform scale-100 group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-100">
                      {useCase.categoryTag}
                    </span>
                    {topStat && (
                      <span className="rounded-full bg-blue-600/95 backdrop-blur-md px-2.5 py-1 text-xs font-bold text-white">
                        {topStat.stat}
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-4 left-5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white group-hover:bg-blue-600 group-hover:border-blue-500 transition-colors">
                      <DynamicLucideIcon
                        name={useCase.icon_name}
                        fallback="Briefcase"
                        className="h-5 w-5"
                      />
                    </div>
                    <h2 className="text-xl font-bold text-white">{useCase.name}</h2>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                      {useCase.headline}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                      {useCase.subhead}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between text-xs font-bold text-blue-700 dark:text-blue-400">
                    <span>Explore {useCase.name} Architecture</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
