'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { Loader2, Radio } from 'lucide-react'
import {
  inferPlatformHintFromText,
  sanitizeClientVoiceAgentConfig,
  type ClientVoiceAgentConfig,
  type VoicePlatformHint,
} from '@/lib/voiceAgentUrl'
import { sanitizeHref } from '@/lib/url'
import { DEFAULT_VAPI_AGENT_ID } from '@/lib/vapiConfig'

const LoadingConsole = () => (
  <div className="w-full max-w-2xl mx-auto h-[540px] sm:h-[600px] rounded-2xl bg-white/80 dark:bg-zinc-900/80 border border-black/10 dark:border-white/10 flex flex-col items-center justify-center gap-3 text-gray-500 dark:text-gray-400">
    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
    <span className="text-sm font-medium">Loading live voice console...</span>
  </div>
)

const WebRTCVoiceDemo = dynamic(() => import('./WebRTCVoiceDemo'), {
  ssr: false,
  loading: LoadingConsole,
})

const RetellVoiceDemo = dynamic(() => import('./RetellVoiceDemo'), {
  ssr: false,
  loading: LoadingConsole,
})

const ElevenLabsVoiceDemo = dynamic(() => import('./ElevenLabsVoiceDemo'), {
  ssr: false,
  loading: LoadingConsole,
})

interface IsolatedIframeCardProps {
  src: string
  title: string
  badgeLabel: string
  accentClass?: string
}

function IsolatedIframeCard({
  src,
  title,
  badgeLabel,
  accentClass = 'text-emerald-500',
}: IsolatedIframeCardProps) {
  const [loadedSrc, setLoadedSrc] = useState<string>('')
  const isLoaded = loadedSrc === src

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2.5 isolate">
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1 min-h-[20px]">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <Radio className={`w-3.5 h-3.5 shrink-0 ${accentClass}`} />
          <span className="truncate">{badgeLabel}</span>
        </div>
      </div>
      <div className="relative w-full h-[540px] sm:h-[600px] rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shadow-sm bg-white dark:bg-zinc-950">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white dark:bg-zinc-950 text-gray-500 dark:text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            <span className="text-sm font-medium">Loading interactive agent...</span>
          </div>
        )}
        <iframe
          key={src}
          src={src}
          title={title}
          onLoad={() => setLoadedSrc(src)}
          className="relative z-0 block w-full h-full border-0"
          allow="microphone; camera; display-capture; autoplay; clipboard-read; clipboard-write"
        />
      </div>
    </div>
  )
}

interface UniversalVoiceAgentEmbedProps {
  agentInput?: string | null
  resolvedConfig?: ClientVoiceAgentConfig
  agentRole?: string
  platformHint?: VoicePlatformHint
  categoryHint?: string | null
  apiKey?: string | null
  defaultVapiPublicKey?: string | null
  projectId?: string
  playgroundAppId?: string
  onCallEnded?: () => void
}

export default function UniversalVoiceAgentEmbed({
  agentInput,
  resolvedConfig,
  agentRole = 'AI Voice Agent',
  platformHint = 'auto',
  categoryHint,
  apiKey,
  defaultVapiPublicKey,
  projectId,
  playgroundAppId,
  onCallEnded,
}: UniversalVoiceAgentEmbedProps) {
  const effectiveHint: VoicePlatformHint =
    platformHint !== 'auto'
      ? platformHint
      : inferPlatformHintFromText(`${categoryHint || ''} ${agentRole || ''}`)

  const config: ClientVoiceAgentConfig =
    resolvedConfig ||
    sanitizeClientVoiceAgentConfig(agentInput || DEFAULT_VAPI_AGENT_ID, effectiveHint)

  if (config.platform === 'elevenlabs' && config.agentId) {
    return (
      <div className="w-full isolate">
        <ElevenLabsVoiceDemo
          agentRole={agentRole}
          agentId={config.agentId}
          projectId={projectId}
          playgroundAppId={playgroundAppId}
          onCallEnded={onCallEnded}
        />
      </div>
    )
  }

  if (config.platform === 'retell-orb' && config.iframeSrc) {
    const safeOrbSrc = sanitizeHref(config.iframeSrc, '')
    if (safeOrbSrc) {
      return (
        <IsolatedIframeCard
          src={safeOrbSrc}
          title={`${agentRole} Retell AI Voice Orb`}
          badgeLabel="Retell AI Live Voice Orb"
          accentClass="text-emerald-500"
        />
      )
    }
  }

  if (config.platform === 'retell' && config.agentId) {
    return (
      <div className="w-full isolate">
        <RetellVoiceDemo
          agentRole={agentRole}
          projectId={projectId}
          playgroundAppId={playgroundAppId}
          agentId={config.agentId}
          onCallEnded={onCallEnded}
        />
      </div>
    )
  }

  if (config.platform === 'vapi' && config.agentId) {
    const resolvedPublicKey =
      (apiKey || '').trim() ||
      (config.vapiPublicKey || '').trim() ||
      (defaultVapiPublicKey || '').trim() ||
      undefined

    return (
      <div className="w-full isolate">
        <WebRTCVoiceDemo
          agentRole={agentRole}
          vapiAgentId={config.agentId}
          apiKey={resolvedPublicKey}
          onCallEnded={onCallEnded}
        />
      </div>
    )
  }

  if (config.platform === 'iframe' && config.iframeSrc) {
    const safeSrc = sanitizeHref(config.iframeSrc, '')
    if (safeSrc) {
      return (
        <IsolatedIframeCard
          src={safeSrc}
          title={agentRole}
          badgeLabel="Embedded Interactive Demo"
          accentClass="text-blue-500"
        />
      )
    }
  }

  return (
    <div className="w-full isolate">
      <WebRTCVoiceDemo
        agentRole={agentRole}
        vapiAgentId={DEFAULT_VAPI_AGENT_ID}
        apiKey={(apiKey || defaultVapiPublicKey || '').trim() || undefined}
        onCallEnded={onCallEnded}
      />
    </div>
  )
}
