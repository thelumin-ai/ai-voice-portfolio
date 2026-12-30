import Link from 'next/link'
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Code2,
  Database,
  Globe,
  Layers,
  PhoneCall,
  Wrench,
} from 'lucide-react'
import { SafeImage } from '@/components/SafeImage'
import { getPublicSeoByPath, getPublicSiteAndContent } from '@/lib/data/public'
import { normalizeSocialProfileUrl } from '@/lib/content/polish'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { serializeJsonLd } from '@/lib/seo/jsonLd'
import { getSiteUrl, resolveConsultationLink } from '@/lib/seo/site'
import { isSafeHttpUrl, sanitizeHref } from '@/lib/url'

export const revalidate = 300

const DEFAULT_ABOUT_TITLE =
  'About Abimbola Akinsanmi — AI Systems Architect & Automation Engineer'
const DEFAULT_ABOUT_DESCRIPTION =
  'Founder of Luminous Automation (thelumin.io), AI Systems Architect, and CRM/RevOps Consultant designing production-grade AI voice & chat agents, self-hosted n8n stacks, and CRM/ERP infrastructure.'

export async function generateMetadata() {
  try {
    const seo = await getPublicSeoByPath('/about')
    if (seo) {
      return buildPageMetadata({
        title: seo.title || DEFAULT_ABOUT_TITLE,
        description: seo.description || DEFAULT_ABOUT_DESCRIPTION,
        canonicalPath: '/about',
        keywords: seo.keywords,
        ogImageUrl: seo.og_image_url,
      })
    }
  } catch (error) {
    console.error('Error generating metadata for about page:', error)
  }

  return buildPageMetadata({
    title: DEFAULT_ABOUT_TITLE,
    description: DEFAULT_ABOUT_DESCRIPTION,
    canonicalPath: '/about',
  })
}

const CAPABILITIES = [
  {
    icon: PhoneCall,
    title: 'AI Voice & Telephony Infrastructure',
    description:
      'Inbound and outbound conversational voice systems built on Retell AI, Vapi, ElevenLabs, Bland.ai, and LiveKit—wired directly into Twilio (with SHAKEN/STIR verification), Telnyx, and 3CX SIP trunking. Real-world builds include high-volume outbound lead qualification for healthcare staffing and real estate brokerages (synced live to Follow Up Boss) and consent-compliant e-commerce voice and chat assistants.',
  },
  {
    icon: Database,
    title: 'CRM, ERP & Revenue Operations (RevOps)',
    description:
      'End-to-end architecture and integration across HubSpot, Pipedrive, GoHighLevel, Zoho CRM, Follow Up Boss, Shopify, QuickBooks, and Xero. I turn disconnected sales, inventory, and accounting platforms into a single operational source of truth.',
  },
  {
    icon: Layers,
    title: 'Self-Hosted Workflow & Data Pipelines',
    description:
      'As a certified n8n engineer, I build high-throughput backend automations—often deploying self-hosted Docker stacks (n8n, PostgreSQL/Supabase, Baserow, Cal.com, Listmonk) on Ubuntu VPS via Dokploy. Clients get full ownership and high-volume execution without paying inflated per-task SaaS markups.',
  },
  {
    icon: Code2,
    title: 'Custom AI Software & E-Commerce Tooling',
    description:
      'When off-the-shelf platforms hit a ceiling, I build custom software—from Shopify Online Store 2.0 Theme App Extensions and automated B2B inventory sync pipelines to NEXUS Studio, a GPU-accelerated (CUDA) Windows desktop AI copilot with real-time audio transcription and multi-screenshot vision analysis.',
    highlight: 'NEXUS Studio',
  },
] as const

const WORK_PRINCIPLES = [
  {
    step: '01',
    title: 'Diagnostic First, Tool-Agnostic Always',
    description:
      'I never force a client into a platform just because it’s trendy. Every engagement starts with a candid operational audit—identifying where speed-to-lead, data handoffs, or manual admin are actually leaking money, and scoping the build in clear, measurable phases.',
  },
  {
    step: '02',
    title: 'Owned Infrastructure Over SaaS Bloat',
    description:
      'Whenever high volume is involved, I favor self-hosted, open-source orchestration and relational databases (PostgreSQL/Supabase with custom RPC functions) over stacked monthly subscriptions. Lower recurring overhead, tighter security, and complete control over your data.',
  },
  {
    step: '03',
    title: 'Built for Edge Cases, Not Just Happy Paths',
    description:
      'Anyone can record a clean demo. Production engineering is about what happens when a caller interrupts mid-sentence, refuses recording consent, sends malformed webhook data, or triggers concurrent requests. Every system I ship is stress-tested for real-world friction.',
  },
] as const

const TECHNICAL_STACK = [
  {
    domain: 'Voice AI & Telephony',
    tools: [
      'Retell AI',
      'Vapi',
      'ElevenLabs',
      'LiveKit',
      'Bland.ai',
      'Twilio (SHAKEN/STIR)',
      'Telnyx',
      '3CX SIP',
    ],
  },
  {
    domain: 'Workflow & Infrastructure',
    tools: [
      'n8n (Certified)',
      'Make.com',
      'Docker',
      'Dokploy',
      'Ubuntu VPS',
      'Custom Webhooks',
      'Apps Script',
    ],
  },
  {
    domain: 'Engineering & Data',
    tools: [
      'Python',
      'Node.js',
      'Next.js',
      'PostgreSQL',
      'Supabase (RPC & Edge)',
      'CUDA / Faster-Whisper',
    ],
  },
  {
    domain: 'CRM, RevOps & Commerce',
    tools: [
      'HubSpot',
      'Pipedrive',
      'GoHighLevel',
      'Zoho CRM',
      'Follow Up Boss',
      'Shopify',
      'QuickBooks',
      'Xero',
      'Odoo',
    ],
  },
] as const

function renderWithHighlight(text: string, highlight?: string) {
  if (!highlight || !text.includes(highlight)) return text
  const parts = text.split(highlight)
  return (
    <>
      {parts[0]}
      <strong className="font-semibold text-black dark:text-white">{highlight}</strong>
      {parts.slice(1).join(highlight)}
    </>
  )
}

export default async function AboutPage() {
  const { settings } = await getPublicSiteAndContent()

  const consultationLink = sanitizeHref(resolveConsultationLink(settings), '/#consultation')
  const isExternalConsult = consultationLink.startsWith('http')
  const profileImageUrl = settings?.profile_image_url
  const safeProfileImage =
    profileImageUrl &&
    (isSafeHttpUrl(profileImageUrl) ||
      (profileImageUrl.startsWith('/') && !profileImageUrl.startsWith('//')))
      ? profileImageUrl
      : 'https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=1000&auto=format&fit=crop'

  const siteUrl = getSiteUrl()
  const sameAsLinks = [
    settings?.social_links?.linkedin,
    settings?.social_links?.github,
    settings?.social_links?.twitter,
    settings?.social_links?.tiktok,
    normalizeSocialProfileUrl('instagram', settings?.social_links?.instagram) || undefined,
    settings?.social_links?.youtube,
  ].filter((link): link is string => Boolean(link))

  const aboutJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        name: DEFAULT_ABOUT_TITLE,
        description: DEFAULT_ABOUT_DESCRIPTION,
        url: `${siteUrl}/about`,
        mainEntity: {
          '@type': 'Person',
          '@id': `${siteUrl}/#person`,
          name: 'Abimbola Akinsanmi',
          jobTitle: 'AI Systems Architect & CRM/RevOps Consultant',
          worksFor: {
            '@type': 'Organization',
            name: 'Luminous Automation',
            url: 'https://thelumin.io',
          },
          url: siteUrl,
          ...(sameAsLinks.length > 0 ? { sameAs: sameAsLinks } : {}),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'About', item: `${siteUrl}/about` },
        ],
      },
    ],
  }

  return (
    <div className="bg-white dark:bg-black min-h-screen transition-colors duration-300 overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(aboutJsonLd) }}
      />

      {/* 1. Hero Section */}
      <section className="relative pt-12 pb-20 lg:pt-16 lg:pb-24 border-b border-black/5 dark:border-white/5 overflow-hidden">
        <div
          className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-blue-600/10 blur-[130px] rounded-full pointer-events-none"
          aria-hidden="true"
        />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1360px] relative z-10">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center text-sm text-gray-600 dark:text-gray-400 mb-10"
          >
            <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 mx-2" aria-hidden="true" />
            <span className="text-black dark:text-white bg-black/5 dark:bg-white/10 px-2 py-1 rounded">
              About
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-400">
                <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden="true" />
                About Abimbola Akinsanmi
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-gray-950 dark:text-white leading-[1.08]">
                Systems Architect. Automation Engineer.{' '}
                <span className="text-blue-600 dark:text-blue-500">
                  Builder of Infrastructure That Actually Holds Up.
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 leading-relaxed max-w-2xl">
                I’m <strong className="font-semibold text-black dark:text-white">Abimbola Akinsanmi</strong>—founder
                of <strong className="font-semibold text-black dark:text-white">Luminous Automation</strong> (
                <code className="rounded bg-black/5 dark:bg-white/10 px-1.5 py-0.5 text-[0.9em] font-mono text-blue-700 dark:text-blue-300">
                  thelumin.io
                </code>
                ), AI Systems Architect, and CRM/RevOps Consultant. I don&apos;t sell standalone chatbots or
                brittle one-off automations. I design and deploy complete, production-grade operational
                systems—connecting AI voice and chat agents, self-hosted workflow engines, and CRM/ERP
                infrastructure so businesses can scale revenue without scaling manual chaos.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <Link
                  href={consultationLink}
                  target={isExternalConsult ? '_blank' : undefined}
                  rel={isExternalConsult ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 dark:bg-white px-7 py-3.5 text-sm font-semibold text-white dark:text-black shadow-md hover:bg-blue-700 dark:hover:bg-gray-100 transition-all"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  Book a Diagnostic Call
                </Link>
                <Link
                  href="/portfolio"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-black/15 dark:border-white/20 bg-transparent px-7 py-3.5 text-sm font-semibold text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-all"
                >
                  View Systems &amp; Architecture
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative max-w-md mx-auto lg:ml-auto">
                <div
                  className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-blue-500/30 rounded-tl-xl pointer-events-none"
                  aria-hidden="true"
                />
                <div
                  className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-blue-500/30 rounded-br-xl pointer-events-none"
                  aria-hidden="true"
                />
                <div className="aspect-[3/4] rounded-2xl overflow-hidden relative border border-black/10 dark:border-white/10 shadow-sm dark:shadow-none bg-gray-200 dark:bg-zinc-900 group">
                  <SafeImage
                    src={safeProfileImage}
                    alt="Abimbola Akinsanmi — Founder of Luminous Automation, AI Systems Architect & CRM/RevOps Consultant"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover object-top md:grayscale md:group-hover:grayscale-0 transition-[filter] duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />
                  <div className="absolute bottom-6 left-6 right-6 z-20">
                    <p className="text-xl sm:text-2xl font-bold text-white">Abimbola Akinsanmi</p>
                    <p className="text-sm sm:text-base text-blue-300 font-medium">
                      Founder, Luminous Automation (thelumin.io)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Systems Over Goals */}
      <section className="py-20 lg:py-24 bg-gray-50 dark:bg-zinc-950 border-b border-black/5 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1040px]">
          <div className="max-w-3xl mb-10">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-4">
              Systems Over <span className="text-blue-600 dark:text-blue-500">Goals</span>
            </h2>
          </div>

          <div className="space-y-6 text-lg text-gray-700 dark:text-gray-300 leading-relaxed">
            <p>
              Most businesses don&apos;t fail to automate because the technology isn&apos;t ready. They
              fail because they bolt isolated tools onto broken processes.
            </p>
            <p>
              A voice agent that books calls nobody logs in the CRM is a novelty. A Zapier chain that
              silently breaks when an API payload changes is a liability. Usage-metered SaaS tools that
              punish you with runaway bills the moment your lead volume grows are a trap.
            </p>

            <div className="my-8 rounded-2xl border border-blue-500/20 bg-white dark:bg-black/70 p-6 sm:p-8 relative overflow-hidden shadow-sm dark:shadow-none">
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-600" aria-hidden="true" />
              <p className="text-xl sm:text-2xl font-semibold text-black dark:text-white leading-snug">
                My approach is simple:{' '}
                <span className="text-blue-600 dark:text-blue-400">
                  diagnose the bottleneck first, then architect the system to outlast it.
                </span>
              </p>
            </div>

            <p>
              Before writing a single line of code or connecting a webhook, I map how leads, data, and
              cash actually move through your business. From there, everything is built around modular
              architecture, strict JSON and schema validation, HMAC-secured webhooks, documented SOPs,
              and automated error handling. If a third-party service hiccups at 2:00 AM, the system
              catches it, logs it, and recovers—instead of quietly dropping revenue.
            </p>
          </div>
        </div>
      </section>

      {/* 3. What I Actually Build */}
      <section className="py-20 lg:py-24 bg-white dark:bg-black border-b border-black/5 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1360px]">
          <div className="max-w-3xl mb-14">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-5">
              What I <span className="text-blue-600 dark:text-blue-500">Actually Build</span>
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed">
              Rather than positioning around a single tool, I engineer across the full stack required to
              run modern sales, support, and back-office operations:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-black/10 dark:border-white/10 bg-gray-50/70 dark:bg-zinc-950 p-7 sm:p-8 hover:border-blue-500/40 transition-all duration-300 flex flex-col"
                >
                  <div className="w-12 h-12 rounded-2xl bg-blue-600/10 dark:bg-blue-500/15 border border-blue-600/20 dark:border-blue-500/25 flex items-center justify-center text-blue-700 dark:text-blue-400 mb-6">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-black dark:text-white mb-3">
                    {item.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 leading-relaxed text-base">
                    {renderWithHighlight(
                      item.description,
                      'highlight' in item ? item.highlight : undefined
                    )}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 4. How I Work */}
      <section className="py-20 lg:py-24 bg-gray-50 dark:bg-zinc-950 border-b border-black/5 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1360px]">
          <div className="max-w-3xl mb-14">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white">
              How I <span className="text-blue-600 dark:text-blue-500">Work</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {WORK_PRINCIPLES.map((principle) => (
              <div
                key={principle.step}
                className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-black p-7 sm:p-8 flex flex-col justify-between hover:border-blue-500/40 transition-all duration-300"
              >
                <div>
                  <span className="inline-flex items-center justify-center rounded-xl bg-blue-600/10 dark:bg-blue-500/15 border border-blue-600/20 px-3 py-1 text-xs font-black tracking-[0.18em] text-blue-700 dark:text-blue-400 mb-5">
                    {principle.step}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold text-black dark:text-white mb-4">
                    {principle.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                    {principle.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Core Technical Stack */}
      <section className="py-20 lg:py-24 bg-white dark:bg-black border-b border-black/5 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1360px]">
          <div className="max-w-3xl mb-12">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white">
              Core <span className="text-blue-600 dark:text-blue-500">Technical Stack</span>
            </h2>
          </div>

          <div className="rounded-3xl border border-black/10 dark:border-white/10 overflow-hidden bg-gray-50/60 dark:bg-zinc-950">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.03]">
                    <th
                      scope="col"
                      className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 w-full sm:w-64 lg:w-72"
                    >
                      Domain
                    </th>
                    <th
                      scope="col"
                      className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400"
                    >
                      Tools &amp; Technologies
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {TECHNICAL_STACK.map((row) => (
                    <tr key={row.domain} className="align-top">
                      <th
                        scope="row"
                        className="py-5 px-6 text-sm sm:text-base font-bold text-black dark:text-white whitespace-nowrap"
                      >
                        {row.domain}
                      </th>
                      <td className="py-5 px-6">
                        <div className="flex flex-wrap gap-2">
                          {row.tools.map((tool) => (
                            <span
                              key={tool}
                              className="inline-flex items-center rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 px-3 py-1 text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Beyond the Architecture */}
      <section className="py-20 lg:py-24 bg-gray-50 dark:bg-zinc-950 border-b border-black/5 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1040px]">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 dark:bg-blue-500/15 border border-blue-600/20 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              Global Delivery
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 px-3 py-1 text-xs font-semibold text-gray-700 dark:text-gray-300">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              First-Principles Builder
            </span>
          </div>

          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-8">
            Beyond the <span className="text-blue-600 dark:text-blue-500">Architecture</span>
          </h2>

          <div className="space-y-6 text-lg text-gray-700 dark:text-gray-300 leading-relaxed">
            <p>
              I operate out of Nigeria and work directly with founders, e-commerce operators, and
              agencies across North America, Europe, and global markets—structuring my work hours
              around international client teams so collaboration stays tight and responsive.
            </p>
            <p>
              Outside of client builds, I develop practical technical and digital business training
              curricula helping emerging operators build real skills in web systems, freelancing, and
              business infrastructure.
            </p>
            <p>
              At heart, I’m a hands-on troubleshooter who likes knowing how machines actually work under
              the hood—whether that means debugging a PostgreSQL function, digging into Unreal Engine 5
              Blueprints, tuning an industrial machine, or tearing down a motorcycle brake assembly
              myself. That same first-principles mentality goes into every system I engineer: no black
              boxes, no guesswork, and no shortcuts that break six weeks after launch.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Bottom CTA */}
      <section className="py-20 lg:py-24 bg-white dark:bg-black transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1100px]">
          <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-gradient-to-br from-blue-600/10 via-gray-50 to-white dark:from-blue-600/15 dark:via-zinc-950 dark:to-black p-8 sm:p-12 lg:p-16 text-center relative overflow-hidden">
            <div
              className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-600/15 blur-[100px] rounded-full pointer-events-none"
              aria-hidden="true"
            />
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-5">
                Let’s Build Something That Runs Without You
              </h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed mb-9">
                If you’re tired of duct-taped automations, slow lead response, or paying five different
                tools to do one job badly, let’s talk. We’ll look at your current stack, find the
                highest-leverage bottleneck, and map out a system you can actually rely on.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href={consultationLink}
                  target={isExternalConsult ? '_blank' : undefined}
                  rel={isExternalConsult ? 'noopener noreferrer' : undefined}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 dark:bg-white px-8 py-4 text-sm font-semibold text-white dark:text-black shadow-md hover:bg-blue-700 dark:hover:bg-gray-100 transition-all"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  Book a Strategy Call
                </Link>
                <Link
                  href="/portfolio"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-black/15 dark:border-white/20 bg-white/70 dark:bg-black/40 px-8 py-4 text-sm font-semibold text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-all"
                >
                  Explore Live Projects
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
