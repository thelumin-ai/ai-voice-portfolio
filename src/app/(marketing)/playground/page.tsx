import { getPublishedPlaygroundApps } from '@/app/admin/(protected)/playground/actions'
import { getSiteSettings } from '@/app/admin/(protected)/settings/actions'
import { getSeoSettings } from '@/app/admin/(protected)/seo/actions'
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
    const { data: settings } = await getSeoSettings()
    const seo = settings?.find((s: { page_path?: string }) => s.page_path === '/playground')

    if (seo) {
      return buildPageMetadata({
        title: seo.title || 'AI Voice Playground | Abimbola Akinsanmi',
        description:
          seo.description ||
          'Experience ultra-low latency AI voice agents live in your browser across Real Estate, Solar, Support, and Outbound Sales.',
        canonicalPath: '/playground',
        keywords: seo.keywords,
        ogImageUrl: seo.og_image_url,
      })
    }
  } catch (error) {
    console.error('Error generating metadata for playground page:', error)
  }

  return buildPageMetadata({
    title: 'AI Voice Playground | Abimbola Akinsanmi',
    description:
      'Experience ultra-low latency AI voice agents live in your browser across Real Estate, Solar, Support, and Outbound Sales.',
    canonicalPath: '/playground',
  })
}

const DEFAULT_AGENT_CONFIGS: PlaygroundAgentClientItem[] = [
  {
    id: 'real-estate',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.realEstate, 'vapi'),
    name: 'Real Estate Agent',
    category: 'Real Estate',
    iconName: 'Home',
    desc: 'Qualifies buyers/sellers and books property walkthroughs.',
  },
  {
    id: 'solar',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.solar, 'vapi'),
    name: 'Solar Sales Agent',
    category: 'Solar',
    iconName: 'Sun',
    desc: 'Verifies homeownership and estimates utility bills.',
  },
  {
    id: 'support',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.support, 'vapi'),
    name: 'Customer Support',
    category: 'Support',
    iconName: 'Headphones',
    desc: 'Answers basic business and routing questions.',
  },
  {
    id: 'cold-caller',
    voiceConfig: sanitizeClientVoiceAgentConfig(VAPI_DEMO_AGENTS.coldCaller, 'vapi'),
    name: 'Cold Calling AI',
    category: 'Outbound Sales',
    iconName: 'PhoneOutgoing',
    desc: 'Outbound dialing and objection handling.',
  },
]

export default async function PlaygroundPage() {
  const [{ data: apps }, { data: settings }] = await Promise.all([
    getPublishedPlaygroundApps(),
    getSiteSettings(),
  ])

  const consultationLink = resolveConsultationLink(settings)
  const vapiPublicKey = settings?.vapi_public_key || ''

  const initialAgents: PlaygroundAgentClientItem[] =
    apps && apps.length > 0
      ? apps.map(
          (app: {
            id: string
            title: string
            description: string
            category?: string
            icon_name?: string
            embed_url?: string
          }) => {
            const hint = inferPlatformHintFromText(`${app.category || ''} ${app.title || ''}`)
            return {
              id: app.id,
              playgroundAppId: app.id,
              voiceConfig: sanitizeClientVoiceAgentConfig(
                app.embed_url || DEFAULT_VAPI_AGENT_ID,
                hint
              ),
              name: app.title,
              category: app.category || '',
              iconName: app.icon_name || '',
              desc: app.description || '',
            }
          }
        )
      : DEFAULT_AGENT_CONFIGS

  const siteUrl = getSiteUrl()
  const playgroundJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'AI Voice Playground — Abimbola.AI',
        description:
          'Interactive browser sandbox to speak directly with low-latency AI voice agents powered by Vapi, Retell AI, and ElevenLabs.',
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
      />
    </>
  )
}
