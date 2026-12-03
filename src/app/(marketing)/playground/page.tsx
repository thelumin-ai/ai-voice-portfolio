import { getPublishedPlaygroundApps } from '@/app/admin/(protected)/playground/actions'
import { getSiteSettings } from '@/app/admin/(protected)/settings/actions'
import { DEFAULT_VAPI_AGENT_ID, VAPI_DEMO_AGENTS } from '@/lib/vapiConfig'
import {
  inferPlatformHintFromText,
  sanitizeClientVoiceAgentConfig,
} from '@/lib/voiceAgentUrl'
import { sanitizeHref } from '@/lib/url'
import { PlaygroundClient, type PlaygroundAgentClientItem } from './PlaygroundClient'

export const dynamic = 'force-dynamic'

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

  let rawConsult =
    'https://www.upwork.com/services/product/development-it-abimbola-1889268991195383021'
  if (settings?.consultation_provider === 'fiverr' && settings?.consultation_link_fiverr) {
    rawConsult = settings.consultation_link_fiverr
  } else if (
    settings?.consultation_provider === 'calendly' &&
    settings?.consultation_link_calendly
  ) {
    rawConsult = settings.consultation_link_calendly
  } else if (settings?.consultation_link_upwork) {
    rawConsult = settings.consultation_link_upwork
  }

  const consultationLink = sanitizeHref(rawConsult, '/#consultation')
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

  return (
    <PlaygroundClient
      initialAgents={initialAgents}
      vapiPublicKey={vapiPublicKey}
      consultationLink={consultationLink}
    />
  )
}
