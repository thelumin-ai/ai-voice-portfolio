'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react'

export type VoiceConsoleState = 'idle' | 'connecting' | 'listening' | 'processing' | 'speaking'

export interface VoiceTranscriptMessage {
  role: 'user' | 'agent'
  content: string
}

const BAR_STAGGER_MS = [0, 120, 250, 80, 340, 190, 410, 50, 290, 150, 380, 110, 220, 440, 170]
const BAR_DURATION_MS = [550, 720, 610, 840, 580, 900, 660, 770, 520, 810, 690, 630, 880, 590, 740]

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/**
 * Checks microphone support & requests audio permission BEFORE minting any paid voice session.
 * Returns a clean, actionable error message if permission is denied or no microphone is available.
 */
export async function requestMicrophoneAccess(): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      ok: false,
      error:
        'Your browser does not support live microphone access here. Try Chrome, Edge, or Safari over HTTPS.',
    }
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach((track) => track.stop())
    return { ok: true }
  } catch (err: unknown) {
    const name = err instanceof Error ? err.name : ''
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        ok: false,
        error:
          'Microphone permission was blocked. Click the lock/mic icon in your browser address bar, allow Microphone access, and tap Retry.',
      }
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        ok: false,
        error: 'No microphone was detected on this device. Connect a microphone and try again.',
      }
    }
    if (name === 'NotReadableError') {
      return {
        ok: false,
        error:
          'Your microphone is currently in use by another app. Close the other app and click Retry.',
      }
    }
    return {
      ok: false,
      error: 'Unable to access your microphone. Check browser permissions and click Retry.',
    }
  }
}

interface VoiceConsoleShellProps {
  agentRole: string
  providerLabel: string
  providerBadgeClass?: string
  readyMessage: string
  connectingLabel: string
  state: VoiceConsoleState
  messages: VoiceTranscriptMessage[]
  activeMessage?: VoiceTranscriptMessage | null
  error: string | null
  isMuted?: boolean
  supportsMute?: boolean
  onStart: () => void
  onStop: () => void
  onToggleMute?: () => void
  onClearTranscript: () => void
  onDismissError?: () => void
  fallbackBookHref?: string
}

export function VoiceConsoleShell({
  agentRole,
  providerLabel,
  providerBadgeClass = 'border-blue-600/30 bg-blue-500/10 text-blue-800 dark:text-blue-300',
  readyMessage,
  connectingLabel,
  state,
  messages,
  activeMessage,
  error,
  isMuted = false,
  supportsMute = false,
  onStart,
  onStop,
  onToggleMute,
  onClearTranscript,
  onDismissError,
  fallbackBookHref = '/#consultation',
}: VoiceConsoleShellProps) {
  const transcriptRef = useRef<HTMLDivElement>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [copied, setCopied] = useState(false)

  const isCallActive = state !== 'idle' && state !== 'connecting'

  useEffect(() => {
    if (!isCallActive) return
    const startedAt = Date.now()
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000))
    }, 1000)
    return () => {
      window.clearInterval(timer)
      setElapsedSeconds(0)
    }
  }, [isCallActive])

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight
    }
  }, [messages, activeMessage])

  const formatTranscriptText = () => {
    const header = `${agentRole} (${providerLabel}) — Call Transcript\nDate: ${new Date().toLocaleString()}\n\n`
    const body = messages
      .map((m) => `${m.role === 'user' ? 'YOU' : 'AGENT'}: ${m.content}`)
      .join('\n\n')
    return `${header}${body}\n`
  }

  const handleCopyTranscript = async () => {
    if (messages.length === 0) return
    try {
      await navigator.clipboard.writeText(formatTranscriptText())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked
    }
  }

  const handleExportTranscript = () => {
    if (messages.length === 0) return
    const blob = new Blob([formatTranscriptText()], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${agentRole.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-transcript.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="w-full max-w-2xl mx-auto glass-panel rounded-2xl overflow-hidden flex flex-col h-[540px] sm:h-[600px] border border-black/10 dark:border-white/10 relative transition-colors duration-300 shadow-sm dark:shadow-none bg-white/75 dark:bg-transparent">
      {/* Header Area */}
      <div className="p-4 sm:p-5 border-b border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/40 flex flex-wrap justify-between items-center gap-3 z-10">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-black dark:text-white font-semibold text-base sm:text-lg truncate">
              {agentRole}
            </p>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${providerBadgeClass}`}
            >
              {providerLabel}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm mt-0.5">
            <span className="inline-flex items-center">
              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-full mr-2 shrink-0 ${
                  state === 'idle'
                    ? 'bg-gray-500'
                    : state === 'connecting'
                    ? 'bg-amber-600'
                    : isMuted
                    ? 'bg-red-600'
                    : state === 'speaking'
                    ? 'bg-blue-600 animate-pulse'
                    : state === 'listening'
                    ? 'bg-emerald-600'
                    : 'bg-purple-600'
                }`}
              />
              <span className="text-gray-700 dark:text-gray-300 capitalize">
                {isMuted && isCallActive ? 'Muted' : state}
              </span>
            </span>
            {isCallActive && (
              <span className="inline-flex items-center gap-1 text-xs font-mono text-gray-600 dark:text-gray-400">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {formatDuration(elapsedSeconds)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {supportsMute && isCallActive && onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={isMuted}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center rounded-lg border border-black/15 dark:border-white/15 text-gray-800 dark:text-gray-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              {isMuted ? (
                <MicOff className="w-4 h-4 text-red-700 dark:text-red-400" aria-hidden="true" />
              ) : (
                <Mic className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
          {state === 'idle' ? (
            <button
              type="button"
              onClick={onStart}
              className="flex items-center min-h-[44px] px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-semibold text-sm shrink-0 whitespace-nowrap"
            >
              <Mic className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" /> Start Call
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="flex items-center min-h-[44px] px-4 py-2.5 bg-red-600/15 hover:bg-red-600/25 text-red-700 dark:text-red-400 border border-red-600/35 rounded-lg transition-colors font-semibold text-sm shrink-0 whitespace-nowrap"
            >
              <Square className="w-4 h-4 mr-2 fill-current shrink-0" aria-hidden="true" /> End Call
            </button>
          )}
        </div>
      </div>

      {/* Transcript Toolbar (visible when messages exist) */}
      {messages.length > 0 && (
        <div className="px-4 py-2 border-b border-black/5 dark:border-white/5 bg-gray-50/90 dark:bg-zinc-900/60 flex items-center justify-between gap-2 text-xs">
          <span className="text-gray-600 dark:text-gray-400 font-medium">
            {messages.length} {messages.length === 1 ? 'turn' : 'turns'} recorded
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyTranscript}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-black/10 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleExportTranscript}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-black/10 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export
            </button>
            {state === 'idle' && (
              <button
                type="button"
                onClick={onClearTranscript}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-black/10 dark:border-white/10 text-gray-600 dark:text-gray-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* Transcript Area — error banner sits ABOVE transcript so messages are never lost */}
      <div
        ref={transcriptRef}
        role="log"
        aria-live="polite"
        aria-label={`${providerLabel} voice call transcript`}
        className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 scroll-smooth z-10 bg-white/60 dark:bg-transparent custom-scrollbar"
      >
        {error && (
          <div
            role="alert"
            className="p-4 bg-red-500/10 border border-red-500/25 rounded-xl text-red-800 dark:text-red-300 text-sm flex flex-col gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" aria-hidden="true" />
              <p className="leading-relaxed">{error}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {state === 'idle' && (
                <button
                  type="button"
                  onClick={onStart}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry
                </button>
              )}
              <Link
                href={fallbackBookHref}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 text-xs font-semibold text-red-900 dark:text-red-200 hover:bg-red-500/10 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                Book a Live Walkthrough
              </Link>
              {onDismissError && (
                <button
                  type="button"
                  onClick={onDismissError}
                  className="text-xs font-medium text-red-700 dark:text-red-300 hover:underline px-1.5"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {messages.length === 0 && !activeMessage ? (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-gray-600 dark:text-gray-400 space-y-4 px-4">
            <Volume2 className="w-12 h-12 opacity-30" aria-hidden="true" />
            <p className="text-center text-sm sm:text-base max-w-sm">{readyMessage}</p>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3.5 sm:p-4 rounded-2xl ${
                    msg.role === 'user'
                      ? 'bg-blue-100 dark:bg-blue-600/20 border border-blue-200 dark:border-blue-500/30 text-blue-950 dark:text-blue-100 rounded-tr-sm'
                      : 'bg-white dark:bg-white/10 border border-black/10 dark:border-white/5 text-gray-900 dark:text-gray-100 rounded-tl-sm'
                  }`}
                >
                  <div className="text-[11px] text-gray-700 dark:text-gray-300 mb-1 font-bold uppercase tracking-wider">
                    {msg.role}
                  </div>
                  <div className="leading-relaxed whitespace-pre-wrap text-sm sm:text-base">
                    {msg.content}
                  </div>
                </div>
              </div>
            ))}
            {activeMessage && (
              <div
                className={`flex ${activeMessage.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3.5 sm:p-4 rounded-2xl ${
                    activeMessage.role === 'user'
                      ? 'bg-blue-50 dark:bg-blue-600/15 border border-blue-200 dark:border-blue-500/25 text-blue-950 dark:text-blue-100 rounded-tr-sm'
                      : 'bg-gray-50 dark:bg-white/10 border border-black/10 dark:border-white/10 text-gray-800 dark:text-gray-200 rounded-tl-sm'
                  }`}
                >
                  <div className="text-[11px] text-gray-700 dark:text-gray-300 mb-1 font-bold uppercase tracking-wider">
                    {activeMessage.role} (speaking...)
                  </div>
                  <div className="leading-relaxed whitespace-pre-wrap italic text-sm sm:text-base">
                    {activeMessage.content}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Status Footer — GPU-composited scaleY waveform (zero layout thrashing) */}
      <div
        role="status"
        aria-live="polite"
        className="p-4 sm:p-5 border-t border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/60 relative z-10 min-h-[92px] flex items-center justify-center"
      >
        {state === 'idle' && (
          <div className="text-gray-600 dark:text-gray-400 flex items-center text-sm sm:text-base">
            <MicOff className="w-5 h-5 mr-3" aria-hidden="true" />
            <span>Microphone standby — click Start Call to begin</span>
          </div>
        )}
        {state === 'connecting' && (
          <div className="text-amber-700 dark:text-amber-400 flex items-center text-sm sm:text-base font-medium">
            <Loader2 className="w-5 h-5 mr-3 animate-spin" aria-hidden="true" />
            <span>{connectingLabel}</span>
          </div>
        )}
        {state === 'listening' && isMuted && (
          <div className="flex flex-col items-center justify-center">
            <div className="w-11 h-11 bg-red-500/10 border border-red-600/40 rounded-full flex items-center justify-center">
              <MicOff className="w-5 h-5 text-red-700 dark:text-red-400" aria-hidden="true" />
            </div>
            <span className="text-red-700 dark:text-red-400 text-xs mt-1.5 font-semibold">
              Microphone muted
            </span>
          </div>
        )}
        {state === 'listening' && !isMuted && (
          <div className="flex flex-col items-center justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-emerald-500/20 rounded-full animate-ping" aria-hidden="true" />
              <div className="w-11 h-11 bg-emerald-500/15 border border-emerald-600/50 rounded-full flex items-center justify-center relative z-10">
                <Mic className="w-5 h-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              </div>
            </div>
            <span className="text-emerald-700 dark:text-emerald-400 text-xs mt-1.5 font-semibold">
              Listening...
            </span>
          </div>
        )}
        {state === 'processing' && (
          <div className="text-purple-700 dark:text-purple-400 flex items-center">
            <div className="flex space-x-1 border border-purple-500/35 bg-purple-500/10 px-4 py-2 rounded-full items-center">
              <div className="w-2 h-2 bg-purple-600 dark:bg-purple-400 rounded-full animate-bounce [animation-delay:-0.3s]" aria-hidden="true" />
              <div className="w-2 h-2 bg-purple-600 dark:bg-purple-400 rounded-full animate-bounce [animation-delay:-0.15s]" aria-hidden="true" />
              <div className="w-2 h-2 bg-purple-600 dark:bg-purple-400 rounded-full animate-bounce" aria-hidden="true" />
              <span className="ml-3 text-sm font-semibold">Processing...</span>
            </div>
          </div>
        )}
        {state === 'speaking' && (
          <div className="flex flex-col items-center justify-center w-full">
            <div className="flex space-x-1 items-center justify-center h-11 w-full max-w-[200px]" aria-hidden="true">
              {BAR_DURATION_MS.map((dur, i) => (
                <div
                  key={i}
                  className="voice-wave-bar w-1.5 h-10 bg-blue-600 dark:bg-blue-400 rounded-full origin-center"
                  style={{
                    animationDuration: `${dur}ms`,
                    animationDelay: `${BAR_STAGGER_MS[i]}ms`,
                  }}
                />
              ))}
            </div>
            <span className="text-blue-700 dark:text-blue-400 text-xs mt-1.5 font-semibold">
              AI Speaking
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
