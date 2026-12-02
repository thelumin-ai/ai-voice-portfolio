'use client'

import dynamic from 'next/dynamic'
import { ExternalLink, Radio } from 'lucide-react'
import {
  inferPlatformHintFromText,
  parseVoiceAgentInput,
  type VoicePlatformHint,
} from '@/lib/voiceAgentUrl'
import { sanitizeHref } from '@/lib/url'
import { DEFAULT_VAPI_AGENT_ID } from '@/lib/vapiConfig'

const LoadingConsole = () => (
  <div className="w-full max-w-2xl mx-auto h-[540px] sm:h-[600px] rounded-2xl bg-black/5 dark:bg-zinc-900/50 animate-pulse border border-black/10 dark:border-white/10" />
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

interface UniversalVoiceAgentEmbedProps {
  agentInput?: string | null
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

  const parsed = parseVoiceAgentInput(agentInput || DEFAULT_VAPI_AGENT_ID, effectiveHint)

  if (parsed.platform === 'elevenlabs' && parsed.agentId) {
    return (
      <ElevenLabsVoiceDemo
        agentRole={agentRole}
        agentId={parsed.agentId}
        projectId={projectId}
        playgroundAppId={playgroundAppId}
        shareUrl={parsed.rawUrl}
        onCallEnded={onCallEnded}
      />
    )
  }

  if (parsed.platform === 'retell') {
    // Public Retell Shared Voice Orb links (https://agent.retellai.com/orb/agent_...?token=...)
    // embed cleanly inline with zero Retell Secret API key required!
    if (parsed.isShareUrl && parsed.rawUrl) {
      const safeOrbSrc = sanitizeHref(parsed.rawUrl, '')
      if (safeOrbSrc) {
        return (
          <div className="w-full max-w-2xl mx-auto space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
              <div className="inline-flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-500" />
                <span>Retell AI Live Voice Orb</span>
              </div>
              <a
                href={safeOrbSrc}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                <span>Open in new tab</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="w-full h-[540px] sm:h-[600px] rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shadow-sm bg-white dark:bg-black">
              <iframe
                src={safeOrbSrc}
                title={`${agentRole} Retell AI Voice Orb`}
                className="w-full h-full border-0"
                allow="microphone; camera; display-capture; autoplay; clipboard-read; clipboard-write"
              />
            </div>
          </div>
        )
      }
    }

    if (parsed.agentId) {
      return (
        <RetellVoiceDemo
          agentRole={agentRole}
          projectId={projectId}
          playgroundAppId={playgroundAppId}
          agentId={parsed.agentId}
          onCallEnded={onCallEnded}
        />
      )
    }
  }

  if (parsed.platform === 'vapi' && parsed.agentId) {
    const resolvedPublicKey =
      (apiKey || '').trim() ||
      (parsed.publicKey || '').trim() ||
      (defaultVapiPublicKey || '').trim() ||
      undefined

    const safeShareHref = parsed.isShareUrl && parsed.rawUrl ? sanitizeHref(parsed.rawUrl, '') : ''

    return (
      <div className="space-y-3">
        {safeShareHref && (
          <div className="w-full max-w-2xl mx-auto flex items-center justify-between gap-2 text-xs px-1">
            <div className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
              <Radio className="w-3.5 h-3.5 text-blue-500" />
              <span>Vapi.ai Live Agent (Native WebRTC)</span>
            </div>
            <a
              href={safeShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <span>Open on Vapi</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        <WebRTCVoiceDemo
          agentRole={agentRole}
          vapiAgentId={parsed.agentId}
          apiKey={resolvedPublicKey}
          onCallEnded={onCallEnded}
        />
      </div>
    )
  }

  if (parsed.platform === 'iframe' && parsed.rawUrl) {
    const safeSrc = sanitizeHref(parsed.rawUrl, '')
    if (safeSrc) {
      return (
        <div className="w-full max-w-2xl mx-auto space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
            <span>Embedded Interactive Demo</span>
            <a
              href={safeSrc}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <span>Open in new tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="w-full h-[540px] sm:h-[600px] rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 shadow-sm bg-white dark:bg-black">
            <iframe
              src={safeSrc}
              title={agentRole}
              className="w-full h-full border-0"
              allow="microphone; camera; display-capture; autoplay; clipboard-read; clipboard-write"
            />
          </div>
        </div>
      )
    }
  }

  return (
    <WebRTCVoiceDemo
      agentRole={agentRole}
      vapiAgentId={DEFAULT_VAPI_AGENT_ID}
      apiKey={(apiKey || defaultVapiPublicKey || '').trim() || undefined}
      onCallEnded={onCallEnded}
    />
  )
}
