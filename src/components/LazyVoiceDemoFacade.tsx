'use client'

import { Component, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { AlertCircle, Calendar, Headphones, Loader2, Mic, RotateCcw, ShieldCheck } from 'lucide-react'
import type { ClientVoiceAgentConfig, VoicePlatformHint } from '@/lib/voiceAgentUrl'
import { sanitizeHref } from '@/lib/url'

const DynamicVoiceConsole = dynamic(() => import('./UniversalVoiceAgentEmbed'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-live="polite"
      className="w-full min-h-[340px] rounded-2xl bg-white/80 dark:bg-zinc-950/80 border border-black/10 dark:border-white/10 flex flex-col items-center justify-center gap-3 p-6 text-center text-gray-600 dark:text-zinc-400"
    >
      <Loader2 className="w-7 h-7 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
      <div className="space-y-1">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">
          Loading Live Voice Console…
        </p>
        <p className="text-xs text-gray-500 dark:text-zinc-400">
          Downloading WebRTC &amp; audio engine on demand.
        </p>
      </div>
    </div>
  ),
})

interface ErrorBoundaryProps {
  consultationLink: string
  onReset: () => void
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

class VoiceConsoleErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      const safeLink = sanitizeHref(this.props.consultationLink, '/#consultation')
      const isExternal = safeLink.startsWith('http')
      return (
        <div
          role="alert"
          className="w-full rounded-2xl border border-red-500/25 bg-red-500/5 p-6 text-center space-y-4"
        >
          <div className="mx-auto w-11 h-11 rounded-full bg-red-500/15 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-gray-950 dark:text-white">
              Unable to initialize the browser voice console
            </p>
            <p className="text-xs text-gray-600 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
              Your network, browser privacy shield, or microphone settings may be blocking WebRTC audio.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false })
                this.props.onReset()
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-black hover:opacity-90 transition-opacity"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry Demo
            </button>
            <Link
              href={safeLink}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 dark:border-white/20 px-4 py-2 text-xs font-semibold text-gray-900 dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              Book a Live Walkthrough
            </Link>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export interface LazyVoiceDemoFacadeProps {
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
  consultationLink?: string
  description?: string
  onCallEnded?: () => void
}

export default function LazyVoiceDemoFacade({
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
  consultationLink = '/#consultation',
  description,
  onCallEnded,
}: LazyVoiceDemoFacadeProps) {
  const [activated, setActivated] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const [checkingMic, setCheckingMic] = useState(false)
  const [attemptKey, setAttemptKey] = useState(0)

  const safeConsult = sanitizeHref(consultationLink, '/#consultation')
  const isExternalConsult = safeConsult.startsWith('http')

  const handleLaunch = async () => {
    setMicError(null)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError(
        'This browser does not support WebRTC microphone access. Try Chrome, Edge, or Safari over HTTPS—or book a live walkthrough below.'
      )
      return
    }

    setCheckingMic(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
      setActivated(true)
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicError(
          'Microphone permission was denied. Allow microphone access in your browser address bar and click Launch again, or book a live walkthrough.'
        )
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setMicError(
          'No microphone was detected on this device. Connect a microphone to test in-browser, or book a live walkthrough.'
        )
      } else {
        setMicError(
          'Unable to access your microphone right now. Check browser permissions or book a live walkthrough.'
        )
      }
    } finally {
      setCheckingMic(false)
    }
  }

  if (activated) {
    return (
      <VoiceConsoleErrorBoundary
        consultationLink={safeConsult}
        onReset={() => setAttemptKey((k) => k + 1)}
      >
        <DynamicVoiceConsole
          key={attemptKey}
          agentInput={agentInput}
          resolvedConfig={resolvedConfig}
          agentRole={agentRole}
          platformHint={platformHint}
          categoryHint={categoryHint}
          apiKey={apiKey}
          defaultVapiPublicKey={defaultVapiPublicKey}
          projectId={projectId}
          playgroundAppId={playgroundAppId}
          useCaseId={useCaseId}
          onCallEnded={onCallEnded}
        />
      </VoiceConsoleErrorBoundary>
    )
  }

  return (
    <div className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-950 p-6 space-y-5">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-600/10 dark:bg-blue-500/15 border border-blue-600/20 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0">
          <Headphones className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1 min-w-0">
          <p className="text-base font-bold text-gray-950 dark:text-white">
            Interactive {agentRole} Console
          </p>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">
            {description ||
              `Test real-time barge-in handling, qualification flow, and sub-second voice response for ${agentRole}.`}
          </p>
        </div>
      </div>

      {micError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/25 bg-red-500/10 p-3.5 text-xs text-red-800 dark:text-red-300 space-y-2"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" aria-hidden="true" />
            <p className="leading-relaxed">{micError}</p>
          </div>
          <Link
            href={safeConsult}
            target={isExternalConsult ? '_blank' : undefined}
            rel={isExternalConsult ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-1.5 font-semibold text-red-900 dark:text-red-200 underline hover:opacity-80"
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            Book a live walkthrough instead
          </Link>
        </div>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleLaunch}
          disabled={checkingMic}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-5 py-3.5 text-sm font-bold text-white shadow-md transition-colors cursor-pointer"
        >
          {checkingMic ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Checking Microphone…
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" aria-hidden="true" />
              Launch Live Voice Demo
            </>
          )}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            Audio SDK loads only on click
          </span>
          <Link
            href={safeConsult}
            target={isExternalConsult ? '_blank' : undefined}
            rel={isExternalConsult ? 'noopener noreferrer' : undefined}
            className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
          >
            Book a live walkthrough →
          </Link>
        </div>
      </div>
    </div>
  )
}
