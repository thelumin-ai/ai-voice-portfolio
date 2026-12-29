import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ChevronRight } from 'lucide-react'
import { getPublicSeoByPath, getPublicSiteAndContent } from '@/lib/data/public'
import { buildPageMetadata } from '@/lib/seo/metadata'

export const revalidate = 3600

export async function generateMetadata() {
  try {
    const seo = await getPublicSeoByPath('/terms')
    if (seo) {
      return buildPageMetadata({
        title: seo.title || 'Terms of Service',
        description:
          seo.description ||
          'Terms governing the use of our systems portfolio, interactive AI agent demos, scope estimators, and audit requests.',
        canonicalPath: '/terms',
        keywords: seo.keywords,
        ogImageUrl: seo.og_image_url,
      })
    }
  } catch (error) {
    console.error('Error generating metadata for terms page:', error)
  }

  return buildPageMetadata({
    title: 'Terms of Service',
    description:
      'Terms governing the use of our systems portfolio, interactive AI agent demos, scope estimators, and audit requests.',
    canonicalPath: '/terms',
  })
}

export default async function TermsPage() {
  const { settings, about, legal } = await getPublicSiteAndContent()
  const ownerName = about?.name?.trim() || 'Abimbola Akinsanmi'
  const brandName = settings?.admin_brand_name?.trim() || 'Abimbola.AI'
  const pageTitle = legal.terms_title?.trim() || 'Terms of Service'
  const lastUpdated = legal.terms_last_updated?.trim() || 'December 2026'
  const customBody = legal.terms_body?.trim() || ''

  return (
    <div className="bg-white dark:bg-black min-h-screen pt-14 pb-24 transition-colors duration-300">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center text-sm text-gray-600 dark:text-zinc-400 mb-8"
        >
          <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-4 w-4 mx-2" aria-hidden="true" />
          <span className="text-black dark:text-white bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded">
            {pageTitle}
          </span>
        </nav>

        <header className="mb-10">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-black dark:text-white mb-4">
            {pageTitle}
          </h1>
          <p className="text-sm text-gray-600 dark:text-zinc-400">
            Last updated: {lastUpdated}
          </p>
        </header>

        {customBody ? (
          <div className="prose prose-base sm:prose-lg dark:prose-invert max-w-none space-y-6 text-gray-700 dark:text-zinc-300">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{customBody}</ReactMarkdown>
          </div>
        ) : (
          <div className="prose prose-base sm:prose-lg dark:prose-invert max-w-none space-y-6 text-gray-700 dark:text-zinc-300">
            <section>
              <h2>1. Acceptance of Terms</h2>
              <p>
                By accessing or using {brandName}, its interactive AI demo playground, scope
                estimator, ROI calculator, or systems audit inquiry forms, you agree to be bound by
                these Terms of Service and our{' '}
                <Link href="/privacy" className="text-blue-700 dark:text-blue-400 underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </section>

            <section>
              <h2>2. Interactive AI Voice &amp; Chat Demos</h2>
              <p>
                The browser-based AI voice agents and AI assistant provided on this site are
                demonstration systems powered by third-party speech and language infrastructure
                (including Vapi, Retell AI, ElevenLabs, OpenAI, Anthropic, and Google Gemini). When
                you click to start a voice session and grant microphone permission, your audio stream
                is processed in real time solely to generate spoken responses and live transcripts.
              </p>
              <p>
                Do not share sensitive personal data, payment card details, medical records, or
                confidential credentials inside public voice or chat demonstrations. AI-generated
                responses are provided for illustrative evaluation only and do not constitute formal
                legal, financial, medical, or contractual advice.
              </p>
            </section>

            <section>
              <h2>3. Project Estimates &amp; ROI Projections</h2>
              <p>
                Pricing figures and operational savings displayed by the Project Estimator and ROI
                Calculator are non-binding planning estimates based on standard industry assumptions.
                Final engagement scope, deliverables, timelines, and pricing are governed exclusively
                by a mutually signed Statement of Work (SOW) or service contract.
              </p>
            </section>

            <section>
              <h2>4. Telephony, Compliance &amp; Acceptable Use</h2>
              <p>
                You agree not to abuse, reverse-engineer, spam, or attempt to overload the website,
                its APIs, or its voice demonstration endpoints. Clients engaging us for production
                outbound or inbound voice deployments are responsible for complying with applicable
                telecommunications, call-recording disclosure, TCPA, GDPR, and regional consent laws
                in their operating jurisdictions.
              </p>
            </section>

            <section>
              <h2>5. Intellectual Property</h2>
              <p>
                All written case studies, architecture diagrams, code samples, branding, and visual
                assets on this site remain the intellectual property of {ownerName} unless explicitly
                credited otherwise. Third-party trademarks (such as Vapi, Retell AI, ElevenLabs,
                Twilio, HubSpot, and OpenAI) belong to their respective owners.
              </p>
            </section>

            <section>
              <h2>6. Disclaimer &amp; Limitation of Liability</h2>
              <p>
                This website and its live demos are provided &ldquo;as is&rdquo; and &ldquo;as
                available&rdquo; without warranties of uninterrupted availability. To the fullest
                extent permitted by law, {ownerName} shall not be liable for any indirect,
                incidental, or consequential damages arising from your use of public demo tools on
                this site.
              </p>
            </section>

            <section>
              <h2>7. Contact</h2>
              <p>
                Questions regarding these terms or enterprise service agreements can be submitted via
                the{' '}
                <Link href="/#consultation" className="text-blue-700 dark:text-blue-400 underline">
                  consultation form
                </Link>
                .
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
