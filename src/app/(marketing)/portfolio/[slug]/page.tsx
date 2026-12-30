import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ChevronRight, FileJson, PlayCircle, Sparkles } from 'lucide-react'
import {
  getPublicPortfolioProjectBySlug,
  getPublicPortfolioProjects,
  getPublicSiteAndContent,
} from '@/lib/data/public'
import { buildPortfolioSlug } from '@/lib/slug'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { getSiteUrl, resolveConsultationLink } from '@/lib/seo/site'
import { serializeJsonLd } from '@/lib/seo/jsonLd'
import { sanitizeRichHtml } from '@/lib/sanitizeHtml'
import { sanitizeHref, isSafeHttpUrl } from '@/lib/url'
import {
  getFallbackPortfolioCover,
  isPlaceholderGibberish,
  normalizeIndustryTag,
  normalizeIntegrationName,
  POLISHED_PORTFOLIO_UPGRADES,
  summarizeCardDescription,
} from '@/lib/content/polish'
import { SafeImage } from '@/components/SafeImage'
import { ShareUrlButton } from '@/components/ShareUrlButton'
import LazyVoiceDemoFacade from '@/components/LazyVoiceDemoFacade'
import type { PortfolioMetric } from '@/lib/types'
import type { VoicePlatformHint } from '@/lib/voiceAgentUrl'

export const revalidate = 300

export async function generateStaticParams() {
  try {
    const projects = await getPublicPortfolioProjects({ includeBody: false })
    return projects.map((p) => ({ slug: buildPortfolioSlug(p) }))
  } catch {
    return []
  }
}

function parseMetrics(metrics: unknown): PortfolioMetric[] {
  if (!metrics) return []
  const list = Array.isArray(metrics)
    ? metrics
    : typeof metrics === 'string'
      ? (() => {
          try {
            return JSON.parse(metrics)
          } catch {
            return []
          }
        })()
      : []
  return (list as PortfolioMetric[]).filter(
    (m) => m && typeof m.label === 'string' && typeof m.value === 'string' && m.label.trim() && m.value.trim()
  )
}

function buildEmbedVideoUrl(videoSrc: string): { kind: 'iframe' | 'video'; src: string } {
  if (videoSrc.includes('youtube.com') || videoSrc.includes('youtu.be')) {
    try {
      const url = new URL(videoSrc)
      let id = ''
      if (url.hostname.includes('youtu.be')) {
        id = url.pathname.split('/').filter(Boolean)[0] || ''
      } else if (url.pathname.includes('/embed/')) {
        id = url.pathname.split('/embed/')[1]?.split('/')[0] || ''
      } else if (url.pathname.includes('/shorts/')) {
        id = url.pathname.split('/shorts/')[1]?.split('/')[0] || ''
      } else {
        id = url.searchParams.get('v') || ''
      }
      if (id) {
        return {
          kind: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
        }
      }
    } catch {
      // fall through
    }
  }
  if (videoSrc.includes('vimeo.com')) {
    try {
      const url = new URL(videoSrc)
      const id = url.pathname.split('/').filter(Boolean).pop() || ''
      if (id && /^\d+$/.test(id)) {
        return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` }
      }
    } catch {
      // fall through
    }
  }
  return { kind: 'video', src: videoSrc }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const project = await getPublicPortfolioProjectBySlug(slug)

  if (!project) {
    return buildPageMetadata({
      title: 'Case Study Not Found',
      description: 'The requested systems architecture case study could not be found.',
      canonicalPath: `/portfolio/${slug}`,
      noIndex: true,
    })
  }

  return buildPageMetadata({
    title: `${project.title} — Case Study`,
    description: project.short_description.slice(0, 160),
    canonicalPath: `/portfolio/${buildPortfolioSlug(project)}`,
    ogImageUrl: project.cover_image_url,
    ogType: 'article',
  })
}

export default async function PortfolioCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [project, allProjects, { settings, pages }] = await Promise.all([
    getPublicPortfolioProjectBySlug(slug),
    getPublicPortfolioProjects({ includeBody: false }),
    getPublicSiteAndContent(),
  ])

  if (!project) {
    notFound()
  }

  const canonicalSlug = buildPortfolioSlug(project)
  const matchedPreset = POLISHED_PORTFOLIO_UPGRADES.find((u) => u.match(project))
  const normalizedIndustry = normalizeIndustryTag(project.industry_tag)
  const rawTitle = (project.title || '').trim()
  const displayTitle =
    matchedPreset &&
    (!rawTitle ||
      isPlaceholderGibberish(rawTitle) ||
      rawTitle.toLowerCase() === normalizedIndustry.toLowerCase() ||
      /^simple receptionist$/i.test(rawTitle) ||
      /^nurse$/i.test(rawTitle))
      ? matchedPreset.title
      : rawTitle

  const rawShortDesc = (project.short_description || '').trim()
  const isMessyShortDesc =
    !rawShortDesc ||
    isPlaceholderGibberish(rawShortDesc) ||
    rawShortDesc.toLowerCase() === rawTitle.toLowerCase()
  const displayShortDesc =
    isMessyShortDesc && matchedPreset
      ? matchedPreset.short_description
      : rawShortDesc.length > 420 && /Key Features|Business Value/i.test(rawShortDesc)
      ? summarizeCardDescription(rawShortDesc, 280)
      : rawShortDesc

  const rawCaseBody = typeof project.case_study_body === 'string' ? project.case_study_body.trim() : ''
  const resolvedCaseBody =
    rawCaseBody && !isPlaceholderGibberish(rawCaseBody)
      ? rawCaseBody
      : matchedPreset?.case_study_body || ''

  const parsedMetrics = parseMetrics(project.metrics)
  const metrics =
    parsedMetrics.length > 0 ? parsedMetrics : matchedPreset?.metrics || []
  const safeHtml = resolvedCaseBody ? sanitizeRichHtml(resolvedCaseBody) : ''
  const displayCoverUrl =
    project.cover_image_url &&
    (isSafeHttpUrl(project.cover_image_url) ||
      (project.cover_image_url.startsWith('/') && !project.cover_image_url.startsWith('//')))
      ? project.cover_image_url.trim()
      : matchedPreset?.cover_image_url || getFallbackPortfolioCover(normalizedIndustry)

  const supplementaryFiles = Array.isArray(project.media_files)
    ? project.media_files.filter((f) => f && f.url && sanitizeHref(f.url, ''))
    : []
  const rawIntegrations = Array.isArray(project.integrations)
    ? project.integrations.map(normalizeIntegrationName).filter(Boolean)
    : []
  const integrations =
    rawIntegrations.length > 0 ? rawIntegrations : matchedPreset?.integrations || []
  const related = allProjects
    .filter((p) => buildPortfolioSlug(p) !== canonicalSlug)
    .slice(0, 3)

  const consultationLink = resolveConsultationLink(settings)
  const isExternalConsult = consultationLink.startsWith('http')
  const vapiPublicKey = settings?.vapi_public_key || ''
  const siteUrl = getSiteUrl()
  const pageUrl = `${siteUrl}/portfolio/${canonicalSlug}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        name: project.title,
        description: project.short_description,
        url: pageUrl,
        ...(project.cover_image_url && isSafeHttpUrl(project.cover_image_url)
          ? { image: project.cover_image_url }
          : {}),
        ...(project.created_at ? { datePublished: project.created_at } : {}),
        ...(project.updated_at ? { dateModified: project.updated_at } : {}),
        creator: { '@id': `${siteUrl}/#person` },
        keywords: [project.industry_tag, ...integrations].filter(Boolean).join(', '),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Portfolio', item: `${siteUrl}/portfolio` },
          { '@type': 'ListItem', position: 3, name: project.title, item: pageUrl },
        ],
      },
    ],
  }

  return (
    <div className="bg-white dark:bg-zinc-950 min-h-screen pt-12 pb-24 transition-colors duration-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        {/* Breadcrumbs & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center text-sm text-gray-600 dark:text-gray-400 gap-1"
          >
            <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 mx-1" aria-hidden="true" />
            <Link
              href="/portfolio"
              className="hover:text-black dark:hover:text-white transition-colors"
            >
              Portfolio
            </Link>
            <ChevronRight className="h-4 w-4 mx-1" aria-hidden="true" />
            <span className="text-black dark:text-white font-medium truncate max-w-[260px]">
              {displayTitle}
            </span>
          </nav>

          <ShareUrlButton title={displayTitle} path={`/portfolio/${canonicalSlug}`} />
        </div>

        {/* Hero Header */}
        <header className="mb-10 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {normalizedIndustry && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
                {normalizedIndustry}
              </span>
            )}
            {project.project_type && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-gray-100 dark:bg-zinc-900 text-gray-700 dark:text-gray-300 border border-black/10 dark:border-white/10">
                {project.project_type === 'webrtc'
                  ? 'Interactive Voice AI'
                  : project.project_type === 'audio'
                    ? 'Call Recording'
                    : project.project_type === 'video'
                      ? 'Video Walkthrough'
                      : 'Interactive Demo'}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-black dark:text-white leading-tight tracking-tight">
            {displayTitle}
          </h1>

          <p className="text-base sm:text-lg text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
            {displayShortDesc}
          </p>

          {metrics.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pt-2">
              {metrics.map((metric, idx) => (
                <div
                  key={`${metric.label}-${idx}`}
                  className="p-4 rounded-2xl bg-gray-50 dark:bg-zinc-900/70 border border-black/10 dark:border-white/10"
                >
                  <div className="text-2xl sm:text-3xl font-extrabold text-blue-700 dark:text-blue-400">
                    {metric.value}
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mt-1">
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </header>

        {/* Cover Banner */}
        {displayCoverUrl && (
          <div className="relative aspect-[16/9] w-full rounded-3xl overflow-hidden mb-10 border border-black/10 dark:border-white/10 shadow-lg bg-zinc-900">
            <SafeImage
              src={displayCoverUrl}
              alt={displayTitle}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover"
            />
          </div>
        )}

        {/* Interactive Demo / Primary Media */}
        {(project.project_type === 'webrtc' ||
          project.project_type === 'iframe' ||
          !project.project_type) && (
          <section className="mb-12 rounded-3xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/50 p-5 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-3">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Interactive Live System</span>
            </div>
            <LazyVoiceDemoFacade
              agentInput={project.media_url}
              agentRole={project.title}
              platformHint={
                project.voice_platform === 'retell' ||
                project.voice_platform === 'elevenlabs' ||
                project.voice_platform === 'vapi'
                  ? (project.voice_platform as VoicePlatformHint)
                  : 'auto'
              }
              categoryHint={project.industry_tag}
              apiKey={project.api_key}
              defaultVapiPublicKey={vapiPublicKey}
              projectId={project.id}
              consultationLink={consultationLink}
            />
          </section>
        )}

        {project.project_type === 'audio' &&
          project.media_url &&
          sanitizeHref(project.media_url, '') && (
            <section className="mb-12 p-6 sm:p-8 rounded-3xl bg-gray-50 dark:bg-zinc-900/70 border border-black/10 dark:border-white/10 text-center space-y-4">
              <PlayCircle className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto" aria-hidden="true" />
              <h2 className="text-xl font-bold text-black dark:text-white">
                Production Call Recording
              </h2>
              <audio
                src={sanitizeHref(project.media_url, '')}
                controls
                className="w-full max-w-xl mx-auto"
              />
            </section>
          )}

        {project.project_type === 'video' &&
          project.media_url &&
          sanitizeHref(project.media_url, '') &&
          (() => {
            const safeMedia = sanitizeHref(project.media_url, '')
            const embed = buildEmbedVideoUrl(safeMedia)
            return (
              <section className="mb-12 aspect-video w-full rounded-3xl overflow-hidden bg-black border border-black/10 dark:border-white/10 shadow-lg">
                {embed.kind === 'iframe' ? (
                  <iframe
                    src={embed.src}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={`${project.title} Video Walkthrough`}
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <video src={embed.src} controls className="w-full h-full object-contain" />
                )}
              </section>
            )
          })()}

        {/* Technical Case Study Body */}
        {safeHtml && (
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">
              Architecture &amp; Technical Breakdown
            </h2>
            <div
              className="prose prose-lg dark:prose-invert prose-blue max-w-none p-6 sm:p-8 rounded-3xl bg-gray-50 dark:bg-zinc-900/50 border border-black/10 dark:border-white/10"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          </section>
        )}

        {/* Integrations */}
        {integrations.length > 0 && (
          <section className="mb-12">
            <h2 className="text-lg font-bold text-black dark:text-white mb-3">
              Integrations &amp; Tech Stack
            </h2>
            <div className="flex flex-wrap gap-2">
              {integrations.map((tool, idx) => (
                <span
                  key={`${tool}-${idx}`}
                  className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-gray-100 dark:bg-zinc-900 border border-black/10 dark:border-white/10 text-gray-800 dark:text-gray-200"
                >
                  {tool}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Supplementary Media Gallery */}
        {supplementaryFiles.length > 0 && (
          <section className="mb-12 space-y-4">
            <h2 className="text-lg font-bold text-black dark:text-white">
              Supplementary Assets &amp; Blueprints
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {supplementaryFiles.map((file, idx) => {
                const safeUrl = sanitizeHref(file.url, '')
                if (!safeUrl) return null
                if (file.type === 'image') {
                  return (
                    <a
                      key={idx}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative aspect-video rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-zinc-900"
                    >
                      <SafeImage
                        src={safeUrl}
                        alt={file.name || `Project screenshot ${idx + 1}`}
                        fill
                        sizes="(max-width: 640px) 100vw, 50vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </a>
                  )
                }
                if (file.type === 'audio') {
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-gray-50 dark:bg-zinc-900/70 border border-black/10 dark:border-white/10 space-y-2"
                    >
                      <p className="text-sm font-semibold text-black dark:text-white truncate">
                        {file.name || `Audio Clip ${idx + 1}`}
                      </p>
                      <audio src={safeUrl} controls className="w-full" />
                    </div>
                  )
                }
                if (file.type === 'video') {
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl overflow-hidden bg-black border border-black/10 dark:border-white/10 aspect-video"
                    >
                      <video src={safeUrl} controls className="w-full h-full object-contain" />
                    </div>
                  )
                }
                return (
                  <a
                    key={idx}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-2xl bg-gray-50 dark:bg-zinc-900/70 border border-black/10 dark:border-white/10 hover:border-blue-500/40 transition-colors"
                  >
                    <FileJson className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-black dark:text-white truncate">
                        {file.name || 'Workflow JSON Blueprint'}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Open workflow file →
                      </p>
                    </div>
                  </a>
                )
              })}
            </div>
          </section>
        )}

        {/* Conversion CTA */}
        <section className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl mb-16">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">
              {pages.portfolio_cta_heading}
            </h2>
            <p className="text-blue-100 text-sm sm:text-base">
              {pages.portfolio_cta_subtext}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={consultationLink}
              target={isExternalConsult ? '_blank' : undefined}
              rel={isExternalConsult ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-blue-900 font-bold text-sm hover:bg-blue-50 transition-colors"
            >
              {pages.portfolio_cta_button}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/playground"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm border border-white/25 transition-colors"
            >
              Try Playground
            </Link>
          </div>
        </section>

        {/* Related Projects */}
        {related.length > 0 && (
          <section className="pt-10 border-t border-black/10 dark:border-white/10">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-black dark:text-white">
                More Systems &amp; Case Studies
              </h2>
              <Link
                href="/portfolio"
                className="inline-flex items-center text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" aria-hidden="true" />
                All Projects
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => {
                const itemSlug = buildPortfolioSlug(item)
                const relPreset = POLISHED_PORTFOLIO_UPGRADES.find((u) => u.match(item))
                const relIndustry = normalizeIndustryTag(item.industry_tag)
                const relTitle =
                  relPreset &&
                  (!item.title?.trim() ||
                    isPlaceholderGibberish(item.title) ||
                    item.title.trim().toLowerCase() === relIndustry.toLowerCase() ||
                    /^simple receptionist$/i.test(item.title.trim()) ||
                    /^nurse$/i.test(item.title.trim()))
                    ? relPreset.title
                    : item.title
                const relRawDesc = (item.short_description || '').trim()
                const relDesc =
                  relPreset &&
                  (!relRawDesc ||
                    isPlaceholderGibberish(relRawDesc) ||
                    relRawDesc.toLowerCase() === (item.title || '').trim().toLowerCase())
                    ? relPreset.short_description
                    : summarizeCardDescription(relRawDesc, 145)
                const relCover =
                  item.cover_image_url &&
                  (isSafeHttpUrl(item.cover_image_url) ||
                    (item.cover_image_url.startsWith('/') && !item.cover_image_url.startsWith('//')))
                    ? item.cover_image_url.trim()
                    : relPreset?.cover_image_url || getFallbackPortfolioCover(relIndustry)

                return (
                  <Link
                    key={itemSlug}
                    href={`/portfolio/${itemSlug}`}
                    className="group rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-900/50 overflow-hidden hover:border-blue-500/40 transition-all flex flex-col"
                  >
                    {relCover && (
                      <div className="relative aspect-[16/10] w-full bg-zinc-900 overflow-hidden">
                        <SafeImage
                          src={relCover}
                          alt={relTitle}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1">
                        {relIndustry}
                      </span>
                      <h3 className="font-bold text-base text-black dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 line-clamp-2 mb-2">
                        {relTitle}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 overflow-hidden mt-auto">
                        {relDesc}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
