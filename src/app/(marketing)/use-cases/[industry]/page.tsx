import {
  getPublicHiddenUseCaseSlugs,
  getPublicPublishedUseCases,
  getPublicPublishedUseCaseSlugs,
  getPublicSiteSettings,
  getPublicUseCaseBySlug,
} from '@/lib/data/public'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { SafeImage } from '@/components/SafeImage'
import { JsonLd } from '@/components/JsonLd'
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  MessageSquareQuote,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import LazyVoiceDemoFacade from '@/components/LazyVoiceDemoFacade'
import { isSafeHttpUrl } from '@/lib/url'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { resolveConsultationLink } from '@/lib/seo/site'
import { SITE_URL } from '@/lib/site-config'
import {
  RICH_USE_CASES,
  mergePublishedUseCases,
  resolveRichUseCase,
  type UseCaseAccent,
} from '@/lib/useCasesData'

export const revalidate = 3600

export async function generateStaticParams() {
  try {
    const [dbSlugs, hiddenSlugs] = await Promise.all([
      getPublicPublishedUseCaseSlugs(),
      getPublicHiddenUseCaseSlugs(),
    ])
    const allSlugs = new Set<string>()
    for (const row of dbSlugs) {
      if (row.industry_slug) allSlugs.add(row.industry_slug)
    }
    for (const preset of RICH_USE_CASES) {
      if (!hiddenSlugs.has(preset.industry_slug)) {
        allSlugs.add(preset.industry_slug)
      }
    }
    return Array.from(allSlugs).map((industry) => ({ industry }))
  } catch {
    return RICH_USE_CASES.map((u) => ({ industry: u.industry_slug }))
  }
}

const ACCENT_STYLES: Record<
  UseCaseAccent,
  {
    badge: string
    glow: string
    iconBox: string
    statText: string
    stepBadge: string
    borderHover: string
    ctaBtn: string
    aiBubble: string
  }
> = {
  blue: {
    badge:
      'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
    glow: 'bg-blue-600/20',
    iconBox: 'bg-blue-600 text-white shadow-blue-600/25',
    statText: 'from-blue-600 to-indigo-500 dark:from-white dark:to-blue-400',
    stepBadge:
      'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
    borderHover: 'hover:border-blue-500/40',
    ctaBtn: 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20',
    aiBubble:
      'bg-blue-600/10 border-blue-500/25 text-gray-900 dark:text-zinc-100',
  },
  amber: {
    badge:
      'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
    glow: 'bg-amber-500/20',
    iconBox: 'bg-amber-500 text-zinc-950 shadow-amber-500/25',
    statText: 'from-amber-600 to-orange-500 dark:from-white dark:to-amber-400',
    stepBadge:
      'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
    borderHover: 'hover:border-amber-500/40',
    ctaBtn: 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-amber-500/20',
    aiBubble:
      'bg-amber-500/10 border-amber-500/25 text-gray-900 dark:text-zinc-100',
  },
  emerald: {
    badge:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
    glow: 'bg-emerald-500/20',
    iconBox: 'bg-emerald-600 text-white shadow-emerald-600/25',
    statText:
      'from-emerald-600 to-teal-500 dark:from-white dark:to-emerald-400',
    stepBadge:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    borderHover: 'hover:border-emerald-500/40',
    ctaBtn:
      'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20',
    aiBubble:
      'bg-emerald-500/10 border-emerald-500/25 text-gray-900 dark:text-zinc-100',
  },
  violet: {
    badge:
      'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
    glow: 'bg-violet-600/20',
    iconBox: 'bg-violet-600 text-white shadow-violet-600/25',
    statText:
      'from-violet-600 to-purple-500 dark:from-white dark:to-violet-400',
    stepBadge:
      'bg-violet-500/15 text-violet-700 dark:text-violet-400 border-violet-500/30',
    borderHover: 'hover:border-violet-500/40',
    ctaBtn: 'bg-violet-600 hover:bg-violet-500 text-white shadow-violet-600/20',
    aiBubble:
      'bg-violet-500/10 border-violet-500/25 text-gray-900 dark:text-zinc-100',
  },
  cyan: {
    badge:
      'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25',
    glow: 'bg-cyan-500/20',
    iconBox: 'bg-cyan-600 text-white shadow-cyan-600/25',
    statText: 'from-cyan-600 to-blue-500 dark:from-white dark:to-cyan-400',
    stepBadge:
      'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/30',
    borderHover: 'hover:border-cyan-500/40',
    ctaBtn: 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/20',
    aiBubble:
      'bg-cyan-500/10 border-cyan-500/25 text-gray-900 dark:text-zinc-100',
  },
  rose: {
    badge:
      'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
    glow: 'bg-rose-500/20',
    iconBox: 'bg-rose-600 text-white shadow-rose-600/25',
    statText: 'from-rose-600 to-pink-500 dark:from-white dark:to-rose-400',
    stepBadge:
      'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
    borderHover: 'hover:border-rose-500/40',
    ctaBtn: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20',
    aiBubble:
      'bg-rose-500/10 border-rose-500/25 text-gray-900 dark:text-zinc-100',
  },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ industry: string }>
}) {
  const { industry } = await params
  const [{ data: dbUseCase }, hiddenSlugs] = await Promise.all([
    getPublicUseCaseBySlug(industry),
    getPublicHiddenUseCaseSlugs(),
  ])
  const data = resolveRichUseCase(industry, dbUseCase, hiddenSlugs)

  if (!data) {
    return buildPageMetadata({
      title: 'Use Case Not Found | Abimbola.AI',
      description: 'The requested industry automation blueprint could not be found.',
      canonicalPath: `/use-cases/${industry}`,
      noIndex: true,
    })
  }

  return buildPageMetadata({
    title: data.metaTitle,
    description: data.metaDescription,
    canonicalPath: `/use-cases/${industry}`,
    ogImageUrl: data.cover_image_url,
  })
}

export default async function IndustryPage({
  params,
}: {
  params: Promise<{ industry: string }>
}) {
  const { industry } = await params

  const [{ data: dbUseCase }, hiddenSlugs, { data: settings }, { data: allDbUseCases }] =
    await Promise.all([
      getPublicUseCaseBySlug(industry),
      getPublicHiddenUseCaseSlugs(),
      getPublicSiteSettings(),
      getPublicPublishedUseCases(true),
    ])
  const data = resolveRichUseCase(industry, dbUseCase, hiddenSlugs)

  if (!data) {
    notFound()
  }

  const palette = ACCENT_STYLES[data.accent] || ACCENT_STYLES.blue
  const consultationLink = resolveConsultationLink(settings)
  const isExternalConsult = consultationLink.startsWith('http')
  const vapiPublicKey = settings?.vapi_public_key || undefined
  const liveAgentInput = (data.voice_agent_url || data.vapiAgentId || '').trim()

  const profileImageUrl = settings?.profile_image_url
  const safeProfileImage =
    profileImageUrl &&
    (isSafeHttpUrl(profileImageUrl) ||
      (profileImageUrl.startsWith('/') && !profileImageUrl.startsWith('//')))
      ? profileImageUrl
      : 'https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=400&auto=format&fit=crop'

  const pageUrl = `${SITE_URL}/use-cases/${industry}`
  const industryFaqs = data.faqs

  const useCaseStructuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: data.headline,
        description: data.metaDescription,
        serviceType: `${data.name} Systems Architecture & Automation`,
        url: pageUrl,
        provider: {
          '@type': 'Person',
          '@id': `${SITE_URL}/#person`,
          name: 'Abimbola Akinsanmi',
          url: `${SITE_URL}/about`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Use Cases',
            item: `${SITE_URL}/use-cases`,
          },
          { '@type': 'ListItem', position: 3, name: data.name, item: pageUrl },
        ],
      },
      ...(industryFaqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: industryFaqs.map((faq) => ({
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
  }

  const hasSafeCover =
    Boolean(data.cover_image_url) &&
    (isSafeHttpUrl(data.cover_image_url) ||
      (data.cover_image_url.startsWith('/') && !data.cover_image_url.startsWith('//')))

  const visiblePool = mergePublishedUseCases(allDbUseCases || null, hiddenSlugs)
  const currentIdx = visiblePool.findIndex((u) => u.industry_slug === data.industry_slug)
  const candidates = visiblePool.filter((u) => u.industry_slug !== data.industry_slug)
  const startOffset =
    candidates.length > 3 && currentIdx >= 0 ? currentIdx % Math.max(1, candidates.length - 3) : 0
  const relatedUseCases = candidates.slice(startOffset, startOffset + 3)

  return (
    <div className="bg-white dark:bg-black text-gray-900 dark:text-white min-h-screen pt-14 pb-24 transition-colors duration-300 overflow-x-clip">
      <JsonLd data={useCaseStructuredData} />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1320px]">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center text-sm text-gray-600 dark:text-zinc-400 mb-8 gap-1"
        >
          <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-4 w-4 mx-1 opacity-60" aria-hidden="true" />
          <Link
            href="/use-cases"
            className="hover:text-black dark:hover:text-white transition-colors"
          >
            Use Cases
          </Link>
          <ChevronRight className="h-4 w-4 mx-1 opacity-60" aria-hidden="true" />
          <span className="font-medium text-gray-900 dark:text-white bg-black/5 dark:bg-white/10 px-2.5 py-0.5 rounded-md">
            {data.name}
          </span>
        </nav>

        {/* Tailored Industry Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-20 relative">
          <div
            className={`absolute -top-16 -left-16 w-72 h-72 ${palette.glow} blur-[90px] rounded-full pointer-events-none`}
            aria-hidden="true"
          />

          <div className="lg:col-span-7 relative z-10 space-y-6">
            <div
              className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider backdrop-blur-sm ${palette.badge}`}
            >
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-full shadow-sm ${palette.iconBox}`}
              >
                <DynamicLucideIcon name={data.icon_name} fallback="Cpu" className="h-3.5 w-3.5" />
              </span>
              <span className="text-gray-800 dark:text-zinc-200">{data.categoryTag}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-gray-950 dark:text-white leading-[1.1]">
              {data.headline}
            </h1>

            <p className="text-lg sm:text-xl text-gray-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
              {data.subhead}
            </p>

            {/* Hero Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={consultationLink}
                target={isExternalConsult ? '_blank' : undefined}
                rel={isExternalConsult ? 'noopener noreferrer' : undefined}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold shadow-lg transition-all ${palette.ctaBtn}`}
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Architect My {data.name} System</span>
              </Link>
              <Link
                href={`/playground?agent=${encodeURIComponent(data.industry_slug)}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/15 dark:border-white/15 bg-black/[0.03] dark:bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-gray-900 dark:text-white hover:bg-black/[0.07] dark:hover:bg-white/10 transition-colors"
              >
                <span>Test Interactive AI Demos</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Key Operational Metrics Strip */}
            {data.results && data.results.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                {data.results.map((result, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/90 dark:bg-zinc-900/70 p-4"
                  >
                    <div
                      className={`text-2xl sm:text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r ${palette.statText}`}
                    >
                      {result.stat}
                    </div>
                    <div className="text-xs font-medium text-gray-600 dark:text-zinc-400 uppercase tracking-wider mt-1">
                      {result.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hero Visual Card */}
          <div className="lg:col-span-5 relative z-10">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-black/10 dark:border-white/15 shadow-2xl bg-zinc-900">
              {hasSafeCover && (
                <SafeImage
                  src={data.cover_image_url}
                  alt={data.imageAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/80 mb-1.5">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{data.imageCaptionTitle}</span>
                </div>
                <p className="text-sm text-zinc-200 leading-snug">{data.imageCaptionText}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Two-Column Deep Dive */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 Columns */}
          <div className="lg:col-span-7 space-y-16">
            {/* 1. The Industry Bottleneck */}
            <section className="rounded-3xl border border-black/10 dark:border-white/10 bg-gray-50/80 dark:bg-zinc-950 p-6 sm:p-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                <Zap className="h-4 w-4" aria-hidden="true" />
                <span>{data.bottleneckEyebrow}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                {data.bottleneckTitle}
              </h2>
              <p className="text-gray-700 dark:text-zinc-300 text-base sm:text-lg leading-relaxed">
                {data.problem}
              </p>
            </section>

            {/* 2. Deep-Dive Architecture Narrative + Contextual Internal Links */}
            <section className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                {data.deepDive.title}
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-zinc-300 text-base sm:text-lg leading-relaxed">
                {data.deepDive.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
                <p className="text-sm sm:text-base text-gray-600 dark:text-zinc-400 pt-1">
                  This blueprint follows the same{' '}
                  <Link href="/about" className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
                    systems-first engineering methodology
                  </Link>{' '}
                  behind our{' '}
                  <Link href="/solutions" className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
                    full-stack CRM, ERP &amp; RevOps solutions
                  </Link>{' '}
                  and production builds showcased in the{' '}
                  <Link href="/portfolio" className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
                    systems architecture portfolio
                  </Link>
                  .
                </p>
              </div>
            </section>

            {/* 3. High-Impact Industry Workflows */}
            <section className="space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                  {data.workflowsTitle}
                </h2>
                <p className="text-sm sm:text-base text-gray-600 dark:text-zinc-400 mt-1">
                  {data.workflowsSubtitle}
                </p>
              </div>

              <div className="space-y-4">
                {data.scenarios.map((scenario, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900/70 p-6 transition-colors ${palette.borderHover}`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold ${palette.stepBadge}`}
                      >
                        0{idx + 1}
                      </span>
                      <h3 className="text-lg font-bold text-gray-950 dark:text-white">
                        {scenario.title}
                      </h3>
                    </div>

                    <div className="grid gap-2.5 text-sm">
                      <p className="text-gray-600 dark:text-zinc-400">
                        <strong className="text-gray-900 dark:text-zinc-200">Trigger: </strong>
                        {scenario.trigger}
                      </p>
                      <p className="text-gray-600 dark:text-zinc-400">
                        <strong className="text-gray-900 dark:text-zinc-200">System Action: </strong>
                        {scenario.action}
                      </p>
                      <p className="text-gray-800 dark:text-zinc-200 font-medium pt-1">
                        <strong className="text-emerald-600 dark:text-emerald-400">Outcome: </strong>
                        {scenario.outcome}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Omnichannel System Architecture (replaces redundant generic call-flow step list) */}
            <section className="space-y-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <Workflow className="h-6 w-6 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                    {data.architectureTitle}
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-gray-600 dark:text-zinc-400 mt-1.5">
                  {data.architectureSubtitle}
                </p>
              </div>

              <div className="space-y-4">
                {data.flow.map((step, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/60 p-5 sm:p-6 flex gap-4 items-start"
                  >
                    <div
                      className={`flex-shrink-0 w-9 h-9 rounded-full border flex items-center justify-center font-bold text-sm ${palette.stepBadge}`}
                    >
                      {i + 1}
                    </div>
                    <div>
                      <h3 className="text-gray-950 dark:text-white font-bold text-base sm:text-lg mb-1">
                        {step.step}
                      </h3>
                      <p className="text-gray-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. Compliance & Production Reliability Built In (when specified, e.g. Real Estate) */}
            {data.complianceSection && (
              <section className="rounded-3xl border border-blue-500/20 bg-blue-50/40 dark:bg-blue-950/15 p-6 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Compliance &amp; Production Safeguards</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                    {data.complianceSection.title}
                  </h2>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-zinc-300 leading-relaxed">
                    {data.complianceSection.subtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.complianceSection.items.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-950 p-4 space-y-1.5"
                    >
                      <h3 className="text-sm font-bold text-gray-950 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 6. Built-In Capabilities */}
            <section className="space-y-6">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                Built-In {data.name} Capabilities
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {data.features.map((feature, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900/50 p-4"
                  >
                    <CheckCircle2
                      className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-gray-800 dark:text-zinc-200">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 7. Stack & API Integrations (Strict H2 heading) */}
            {data.integrations && data.integrations.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                  Common {data.name} Stack &amp; API Integrations
                </h2>
                <p className="text-sm text-gray-600 dark:text-zinc-400">
                  Engineered via HMAC-verified webhooks, self-hosted n8n middleware, and native REST APIs—see the{' '}
                  <Link
                    href="/use-cases/crm-integration"
                    className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    CRM &amp; ERP integration blueprint
                  </Link>{' '}
                  for full sync patterns.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {data.integrations.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-lg border border-black/10 dark:border-white/10 bg-gray-100 dark:bg-zinc-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-gray-800 dark:text-zinc-200"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right 5 Columns: Lazy Click-to-Activate Voice Demo + Realistic Transcript */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            {liveAgentInput && (
              <div className="rounded-3xl border border-black/10 dark:border-white/15 bg-gray-50 dark:bg-zinc-900/90 p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-gray-950 dark:text-white">
                    Live {data.name} Voice Demo
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    On Demand
                  </span>
                </div>
                <LazyVoiceDemoFacade
                  agentInput={liveAgentInput}
                  agentRole={`${data.name} Agent`}
                  categoryHint={data.categoryTag}
                  platformHint="auto"
                  defaultVapiPublicKey={vapiPublicKey}
                  useCaseId={data.id}
                  consultationLink={consultationLink}
                  description={`Launch an interactive browser microphone session to test real-time ${data.name.toLowerCase()} qualification and interruption handling.`}
                />
              </div>
            )}

            {/* Realistic Industry Call Transcript Card */}
            <div className="rounded-3xl border border-black/10 dark:border-white/15 bg-gray-50/90 dark:bg-zinc-900/90 p-6 shadow-xl space-y-5">
              <div className="border-b border-black/10 dark:border-white/10 pb-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-1">
                  <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                  <span>Example {data.name} Call Flow</span>
                </div>
                <h2 className="sr-only">Example {data.name} Conversation Transcript</h2>
                <h3 className="text-lg font-bold text-gray-950 dark:text-white">
                  {data.sampleDialogue.agentName}
                </h3>
                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                  Scenario: {data.sampleDialogue.context}
                </p>
              </div>

              <div className="space-y-3">
                {data.sampleDialogue.turns.map((turn, idx) => {
                  const isAi = turn.speaker === 'AI'
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-3.5 text-sm leading-relaxed ${
                        isAi
                          ? palette.aiBubble
                          : 'bg-white dark:bg-black/60 border-black/10 dark:border-white/10 text-gray-700 dark:text-zinc-300 ml-4'
                      }`}
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-1">
                        {isAi ? data.sampleDialogue.agentName : 'Prospect'}
                      </p>
                      <p>{turn.text}</p>
                    </div>
                  )
                })}
              </div>

              <div className="pt-2 space-y-2.5">
                <Link
                  href={`/playground?agent=${encodeURIComponent(data.industry_slug)}`}
                  className={`flex w-full items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all shadow-md ${palette.ctaBtn}`}
                >
                  <span>Test Live Execution Layer in Playground</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/#estimator"
                  className="block w-full text-center py-2.5 px-4 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  Estimate Scope &amp; Pricing for {data.name}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Industry FAQ Section (mirrors FAQPage JSON-LD, semantic H3 per question) */}
        {industryFaqs.length > 0 && (
          <section className="mt-20 pt-14 border-t border-black/10 dark:border-white/10">
            <div className="max-w-3xl mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                {data.name} Automation — Frequently Asked Questions
              </h2>
              <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1">
                Architecture, compliance, and implementation questions specific to {data.name.toLowerCase()} deployments.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {industryFaqs.map((faq, idx) => (
                <details
                  key={idx}
                  open={idx < 2}
                  className="group rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/60 p-5"
                >
                  <summary className="cursor-pointer list-none font-bold text-gray-950 dark:text-white flex items-start justify-between gap-3">
                    <h3 className="text-sm sm:text-base font-bold text-gray-950 dark:text-white m-0 leading-snug">
                      {faq.question}
                    </h3>
                    <span
                      className="text-xs font-mono text-gray-500 dark:text-zinc-400 shrink-0 mt-0.5 group-open:rotate-45 transition-transform"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* E-E-A-T Attribution Card */}
        <section className="mt-16 rounded-3xl border border-black/10 dark:border-white/10 bg-gray-50/80 dark:bg-zinc-950 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="relative h-20 w-20 rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shrink-0 bg-zinc-200 dark:bg-zinc-900">
            <SafeImage
              src={safeProfileImage}
              alt="Abimbola Akinsanmi — AI Systems Architect & RevOps Engineer"
              fill
              sizes="80px"
              className="object-cover object-top"
            />
          </div>
          <div className="space-y-2 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Systems Attribution
            </p>
            <h2 className="text-xl font-bold text-gray-950 dark:text-white">
              Engineered by Abimbola Akinsanmi
            </h2>
            <p className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
              Founder of Luminous Automation (thelumin.io), certified n8n engineer, and AI Systems
              Architect designing production voice AI, self-hosted workflow engines, and CRM/ERP
              pipelines built to handle real-world edge cases.
            </p>
          </div>
          <Link
            href="/about"
            className="inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-zinc-900 px-5 py-3 text-sm font-semibold text-gray-950 dark:text-white hover:border-blue-500/40 transition-colors shrink-0"
          >
            <span>About Abimbola</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Related Use Cases Cross-Navigation */}
        {relatedUseCases.length > 0 && (
          <section className="mt-20 pt-14 border-t border-black/10 dark:border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 dark:text-white">
                  Explore Adjacent System Blueprints
                </h2>
                <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1">
                  See how CRM workflows, backend automation, and AI layers deploy across adjacent industries.
                </p>
              </div>
              <Link
                href="/use-cases"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                <span>View all use cases</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedUseCases.map((item) => (
                <Link
                  key={item.industry_slug}
                  href={`/use-cases/${item.industry_slug}`}
                  className="group rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/60 p-6 flex flex-col justify-between hover:border-blue-500/40 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="h-10 w-10 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <DynamicLucideIcon name={item.icon_name} fallback="Cpu" className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                        {item.categoryTag}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-950 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1.5 line-clamp-2">
                      {item.subhead}
                    </p>
                  </div>
                  <div className="mt-5 inline-flex items-center text-xs font-bold text-blue-600 dark:text-blue-400">
                    <span>Read {item.name} breakdown</span>
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Tailored Bottom CTA */}
        <div className="mt-20 text-center bg-gray-950 dark:bg-zinc-900/90 rounded-3xl p-8 sm:p-12 border border-black/10 dark:border-white/15 text-white relative overflow-hidden">
          <div
            className={`absolute -bottom-20 left-1/2 -translate-x-1/2 w-96 h-48 ${palette.glow} blur-[90px] pointer-events-none`}
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ready to architect end-to-end automation for {data.name}?
            </h2>
            <p className="text-zinc-300 text-base sm:text-lg">
              Let&apos;s map your {data.name.toLowerCase()} CRM data schema, workflow pipelines
              {Array.isArray(data.integrations) && data.integrations.length > 0
                ? `, and ${data.integrations.slice(0, 2).join(' / ')} integrations`
                : ', and API integrations'}{' '}
              in a 1-on-1 systems audit (typical rollout: 2 to 4 weeks).
            </p>
            <div className="pt-2">
              <Link
                href={consultationLink}
                target={isExternalConsult ? '_blank' : undefined}
                rel={isExternalConsult ? 'noopener noreferrer' : undefined}
                className="inline-flex items-center justify-center rounded-xl bg-white px-8 py-4 text-sm font-bold text-black shadow-lg hover:bg-zinc-200 transition-all"
              >
                Book Your {data.name} Systems Audit
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
