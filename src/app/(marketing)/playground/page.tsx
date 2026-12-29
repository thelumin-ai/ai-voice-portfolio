import {
  getPublicPublishedPlaygroundApps,
  getPublicSeoByPath,
  getPublicSiteAndContent,
} from '@/lib/data/public'
import { DEFAULT_VAPI_AGENT_ID, VAPI_DEMO_AGENTS } from '@/lib/vapiConfig'
import {
  inferPlatformHintFromText,
  sanitizeClientVoiceAgentConfig,
} from '@/lib/voiceAgentUrl'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { getSiteUrl, resolveConsultationLink } from '@/lib/seo/site'
import { serializeJsonLd } from '@/lib/seo/jsonLd'
import { PlaygroundClient, type PlaygroundAgentClientItem } from './PlaygroundClient'

export const revalidate = 300

export async function generateMetadata() {
  try {
    const seo = await getPublicSeoByPath('/playground')

    if (seo) {
      return buildPageMetadata({
        title: seo.title || 'Interactive AI Agent Demos',
        description:
          seo.description ||
          'Test CRM-connected omnichannel AI voice agents live in your browser—engineered with HMAC webhook verification, lead qualification, database persistence, and automated follow-up.',
        canonicalPath: '/playground',
        keywords: seo.keywords,
        ogImageUrl: seo.og_image_url,
      })
    }
  } catch (error) {
    console.error('Error generating metadata for playground page:', error)
  }

  return buildPageMetadata({
    title: 'Interactive AI Agent Demos',
    description:
      'Test CRM-connected omnichannel AI voice agents live in your browser—engineered with HMAC webhook verification, lead qualification, database persistence, and automated follow-up.',
    canonicalPath: '/playground',
  })
}

const DEFAULT_AGENT_CONFIGS: PlaygroundAgentClientItem[] = [
  {
    id: 'real-estate',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.realEstate, 'vapi'),
    name: 'Real Estate RevOps Agent',
    category: 'Real Estate',
    iconName: 'Home',
    desc: 'Qualifies leads, persists structured fields to Supabase, and books CRM tours.',
  },
  {
    id: 'solar',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.solar, 'vapi'),
    name: 'Solar Qualification Layer',
    category: 'Solar',
    iconName: 'Sun',
    desc: 'Verifies property criteria via webhooks and triggers automated CRM follow-up.',
  },
  {
    id: 'support',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.support, 'vapi'),
    name: 'E-Commerce Support Layer',
    category: 'Support',
    iconName: 'Headphones',
    desc: 'Queries order status APIs, logs tickets to your CRM, and escalates edge cases.',
  },
  {
    id: 'cold-caller',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.coldCaller, 'vapi'),
    name: 'Outbound Pipeline Agent',
    category: 'RevOps & AI',
    iconName: 'PhoneOutgoing',
    desc: 'HMAC-verified outbound qualification with retry logic and live HubSpot sync.',
  },
]

export default async function PlaygroundPage() {
  const [{ data: apps }, { settings, pages }] = await Promise.all([
    getPublicPublishedPlaygroundApps(),
    getPublicSiteAndContent(),
  ])

  const consultationLink = resolveConsultationLink(settings)
  const vapiPublicKey = settings?.vapi_public_key || ''
  const brandName = settings?.admin_brand_name?.trim() || 'Abimbola.AI'

  const initialAgents: PlaygroundAgentClientItem[] =
    apps && apps.length > 0
      ? apps.map((app) => {
          const id = app.id || app.title
          const category = (app as { category?: string }).category || ''
          const hint = inferPlatformHintFromText(`${category} ${app.title || ''}`)
          return {
            id,
            playgroundAppId: app.id,
            voiceConfig: sanitizeClientVoiceAgentConfig(
              app.embed_url || DEFAULT_VAPI_AGENT_ID,
              hint
            ),
            name: app.title,
            category,
            iconName: app.icon_name || '',
            desc: app.description || '',
          }
        })
      : DEFAULT_AGENT_CONFIGS

  const siteUrl = getSiteUrl()
  const playgroundJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: `Interactive AI Agent Demos — ${brandName}`,
        description:
          pages.playground_subtitle ||
          'Interactive browser sandbox to test CRM-connected omnichannel AI agents engineered with webhook verification, database persistence, and automated follow-up.',
        url: `${siteUrl}/playground`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web Browser',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Playground', item: `${siteUrl}/playground` },
        ],
      },
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(playgroundJsonLd) }}
      />
      <PlaygroundClient
        initialAgents={initialAgents}
        vapiPublicKey={vapiPublicKey}
        consultationLink={consultationLink}
        pageCopy={pages}
      />
    </>
  )
}
