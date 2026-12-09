'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { AlertCircle, Loader2, Radio } from 'lucide-react'
import {
  inferPlatformHintFromText,
  sanitizeClientVoiceAgentConfig,
  type ClientVoiceAgentConfig,
  type VoicePlatformHint,
} from '@/lib/voiceAgentUrl'
import { DEFAULT_VAPI_AGENT_ID } from '@/lib/vapiConfig'

const TRUSTED_VOICE_IFRAME_HOSTS = new Set([
  'agent.retellai.com',
  'elevenlabs.io',
  'www.elevenlabs.io',
  'vapi.ai',
  'app.vapi.ai',
])

function getSafeHttpsEmbedUrl(raw: string | undefined | null): string {
  const trimmed = (raw || '').trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return ''
    // Block self-embedding same-origin pages inside allow-same-origin iframe
    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return ''
    }
    return parsed.toString()
  } catch {
    return ''
  }
}

function isTrustedVoiceOrigin(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return (
      TRUSTED_VOICE_IFRAME_HOSTS.has(host) ||
      host.endsWith('.retellai.com') ||
      host.endsWith('.elevenlabs.io') ||
      host.endsWith('.vapi.ai')
    )
  } catch {
    return false
  }
}

const LoadingConsole = () => (
  <div className="w-full max-w-2xl mx-auto h-[540px] sm:h-[600px] rounded-2xl bg-white/80 dark:bg-zinc-900/80 border border-black/10 dark:border-white/10 flex flex-col items-center justify-center gap-3 text-gray-600 dark:text-gray-400">
    <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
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
  accentClass = 'text-emerald-600 dark:text-emerald-400',
}: IsolatedIframeCardProps) {
  const [loadedSrc, setLoadedSrc] = useState<string>('')
  const [timedOutSrc, setTimedOutSrc] = useState<string>('')
  const isLoaded = loadedSrc === src
  const isTimedOut = !isLoaded && timedOutSrc === src

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTimedOutSrc(src)
    }, 12_000)
    return () => window.clearTimeout(timer)
  }, [src])

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2.5 isolate">
      <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 px-1 min-h-[20px]">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <Radio className={`w-3.5 h-3.5 shrink-0 ${accentClass}`} aria-hidden="true" />
          <span className="truncate">{badgeLabel}</span>
        </div>
      </div>
      <div className="relative w-full h-[540px] sm:h-[600px] rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shadow-sm bg-white dark:bg-zinc-950">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 text-center bg-white dark:bg-zinc-950 text-gray-600 dark:text-gray-400">
            {isTimedOut ? (
              <>
                <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Interactive agent is taking longer than expected
                </p>
                <p className="text-xs max-w-sm">
                  The voice provider may be temporarily unavailable or blocked by a browser privacy shield. Try refreshing or selecting another agent.
                </p>
              </>
            ) : (
              <>
                <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span className="text-sm font-medium">Loading interactive agent...</span>
              </>
            )}
          </div>
        )}
        <iframe
          key={src}
          src={src}
          title={title}
          onLoad={() => setLoadedSrc(src)}
          className="relative z-0 block w-full h-full border-0"
          allow={isTrustedVoiceOrigin(src) ? 'microphone; autoplay' : 'autoplay'}
          sandbox={
            isTrustedVoiceOrigin(src)
              ? 'allow-scripts allow-same-origin allow-forms'
              : 'allow-scripts allow-forms'
          }
          referrerPolicy="strict-origin-when-cross-origin"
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
  useCaseId?: string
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
  useCaseId,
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
          useCaseId={useCaseId}
          onCallEnded={onCallEnded}
        />
      </div>
    )
  }

  if (config.platform === 'retell-orb' && config.iframeSrc) {
    const safeOrbSrc = getSafeHttpsEmbedUrl(config.iframeSrc)
    if (safeOrbSrc) {
      return (
        <IsolatedIframeCard
          src={safeOrbSrc}
          title={`${agentRole} Retell AI Voice Orb`}
          badgeLabel="Retell AI Live Voice Orb"
          accentClass="text-emerald-600 dark:text-emerald-400"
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
          useCaseId={useCaseId}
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
    const safeSrc = getSafeHttpsEmbedUrl(config.iframeSrc)
    if (safeSrc) {
      return (
        <IsolatedIframeCard
          src={safeSrc}
          title={agentRole}
          badgeLabel="Embedded Interactive Demo"
          accentClass="text-blue-600 dark:text-blue-400"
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
