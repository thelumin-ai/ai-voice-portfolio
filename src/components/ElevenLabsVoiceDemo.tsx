'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Mic, MicOff, Square, Volume2 } from 'lucide-react'
import { Conversation, type MessagePayload } from '@elevenlabs/client'
import { getErrorMessage } from '@/lib/errors'

type AgentState = 'idle' | 'connecting' | 'listening' | 'speaking'

interface Message {
  role: 'user' | 'agent'
  content: string
}

interface ElevenLabsVoiceDemoProps {
  agentRole?: string
  agentId: string
  projectId?: string
  playgroundAppId?: string
  onCallEnded?: () => void
}

const BAR_DURATIONS = [0.55, 0.72, 0.61, 0.84, 0.58, 0.9, 0.66, 0.77, 0.52, 0.81, 0.69, 0.63, 0.88, 0.59, 0.74]
const BAR_DELAYS = [0, 0.12, 0.25, 0.08, 0.34, 0.19, 0.41, 0.05, 0.29, 0.15, 0.38, 0.11, 0.22, 0.44, 0.17]

export default function ElevenLabsVoiceDemo({
  agentRole = 'ElevenLabs Voice Agent',
  agentId,
  projectId,
  playgroundAppId,
  onCallEnded,
}: ElevenLabsVoiceDemoProps) {
  const [state, setState] = useState<AgentState>('idle')
  const [messages, setMessages] = useState<Message[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isMuted, setIsMuted] = useState(false)

  const sourceKey = `${agentId}:${projectId || ''}:${playgroundAppId || ''}`
  const [prevSourceKey, setPrevSourceKey] = useState(sourceKey)
  if (prevSourceKey !== sourceKey) {
    setPrevSourceKey(sourceKey)
    setState('idle')
    setMessages([])
    setError(null)
    setIsMuted(false)
  }

  const transcriptRef = useRef<HTMLDivElement>(null)
  const conversationRef = useRef<Conversation | null>(null)
  const onCallEndedRef = useRef(onCallEnded)
  const mountedRef = useRef(true)

  useEffect(() => {
    onCallEndedRef.current = onCallEnded
  }, [onCallEnded])

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight
    }
  }, [messages])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const active = conversationRef.current
      conversationRef.current = null
      if (active) {
        active.endSession().catch(() => {})
      }
    }
  }, [sourceKey])

  const startConversation = async () => {
    if (!agentId.trim()) {
      setError('Missing ElevenLabs Agent ID.')
      return
    }

    try {
      setError(null)
      setState('connecting')
      setIsMuted(false)

      const probeStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      probeStream.getTracks().forEach((track) => track.stop())

      let signedUrl: string | undefined
      try {
        const res = await fetch('/api/elevenlabs/signed-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentId,
            projectId: projectId || undefined,
            playgroundAppId: playgroundAppId || undefined,
          }),
        })
        if (res.ok) {
          const data = await res.json().catch(() => ({}))
          if (typeof data?.signedUrl === 'string' && data.signedUrl) {
            signedUrl = data.signedUrl
          }
        }
      } catch {
        // Proceed with public agent connection if signed-url endpoint is unavailable
      }

      const callbacks = {
        onConnect: () => {
          if (!mountedRef.current) return
          setState('listening')
          setError(null)
          setMessages([])
        },
        onDisconnect: () => {
          if (!mountedRef.current) return
          conversationRef.current = null
          setState('idle')
          setIsMuted(false)
          onCallEndedRef.current?.()
        },
        onModeChange: ({ mode }: { mode: 'speaking' | 'listening' }) => {
          if (!mountedRef.current) return
          setState(mode === 'speaking' ? 'speaking' : 'listening')
        },
        onMessage: (payload: MessagePayload) => {
          if (!mountedRef.current || !payload?.message) return
          const role: 'user' | 'agent' =
            payload.role === 'user' || payload.source === 'user' ? 'user' : 'agent'
          setMessages((prev) => [...prev, { role, content: payload.message }])
        },
        onError: (msg: string) => {
          if (!mountedRef.current) return
          console.error('ElevenLabs Error:', msg)
          setError(
            msg ||
              'Failed to connect to ElevenLabs agent. Make sure the agent is public or add your ElevenLabs API key in Admin Settings.'
          )
          setState('idle')
        },
      }

      const session = signedUrl
        ? await Conversation.startSession({
            signedUrl,
            connectionType: 'websocket',
            ...callbacks,
          })
        : await Conversation.startSession({
            agentId,
            connectionType: 'webrtc',
            ...callbacks,
          })

      if (!mountedRef.current) {
        session.endSession().catch(() => {})
        return
      }
      conversationRef.current = session
    } catch (err: unknown) {
      console.error('ElevenLabs start error:', err)
      if (!mountedRef.current) return
      const msg = getErrorMessage(err, 'Failed to connect to ElevenLabs agent.')
      setError(
        msg.toLowerCase().includes('unauthorized') ||
          msg.toLowerCase().includes('401') ||
          msg.toLowerCase().includes('403')
          ? 'This ElevenLabs agent requires authentication. Enable Public access in ElevenLabs Agent Settings or add your ElevenLabs API Key in Admin → Settings.'
          : msg
      )
      setState('idle')
    }
  }

  const stopConversation = async () => {
    const active = conversationRef.current
    conversationRef.current = null
    if (active) {
      try {
        await active.endSession()
      } catch {
        // Ignore teardown errors
      }
    }
    setState('idle')
    setIsMuted(false)
  }

  const toggleMute = () => {
    const active = conversationRef.current
    if (!active) return
    const nextMuted = !isMuted
    try {
      active.setMicMuted(nextMuted)
      setIsMuted(nextMuted)
    } catch {
      // Ignore mute toggle error
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto glass-panel rounded-2xl overflow-hidden flex flex-col h-[540px] sm:h-[600px] border border-black/10 dark:border-white/10 relative transition-colors duration-300 shadow-sm dark:shadow-none bg-white/70 dark:bg-transparent">
      {/* Header Area */}
      <div className="p-4 sm:p-6 border-b border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/40 flex flex-wrap justify-between items-center gap-3 z-10">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-black dark:text-white font-semibold text-base sm:text-lg truncate">
              {agentRole}
            </p>
            <span className="inline-flex items-center rounded-md border border-emerald-600/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
              ElevenLabs
            </span>
          </div>
          <div className="flex items-center text-sm mt-0.5">
            <div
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
                  : 'bg-emerald-600'
              }`}
            />
            <span className="text-gray-700 dark:text-gray-300 capitalize">
              {isMuted && state !== 'idle' ? 'Muted' : state}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {state !== 'idle' && state !== 'connecting' && (
            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={isMuted}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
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
              onClick={startConversation}
              className="flex items-center min-h-[44px] px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-semibold text-sm shrink-0 whitespace-nowrap"
            >
              <Mic className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" /> Start Call
            </button>
          ) : (
            <button
              type="button"
              onClick={stopConversation}
              className="flex items-center min-h-[44px] px-4 py-2.5 bg-red-600/15 hover:bg-red-600/25 text-red-700 dark:text-red-400 border border-red-600/35 rounded-lg transition-colors font-semibold text-sm shrink-0 whitespace-nowrap"
            >
              <Square className="w-4 h-4 mr-2 fill-current shrink-0" aria-hidden="true" /> End Call
            </button>
          )}
        </div>
      </div>

      {/* Transcript Area */}
      <div
        ref={transcriptRef}
        role="log"
        aria-live="polite"
        aria-label="ElevenLabs call transcript"
        className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 scroll-smooth z-10 bg-white/60 dark:bg-transparent custom-scrollbar"
      >
        {error ? (
          <div
            role="alert"
            className="p-4 bg-red-500/10 border border-red-500/25 rounded-xl text-red-700 dark:text-red-400 text-sm text-center"
          >
            <p>{error}</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-600 dark:text-gray-400 space-y-4">
            <Volume2 className="w-12 h-12 opacity-30" aria-hidden="true" />
            <p className="text-center text-sm sm:text-base">
              Ready to talk directly with this ElevenLabs Conversational AI agent.
            </p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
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
            </motion.div>
          ))
        )}
      </div>

      {/* Status Footer */}
      <div
        role="status"
        aria-live="polite"
        className="p-4 sm:p-6 border-t border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/60 relative z-10 min-h-[92px] flex items-center justify-center"
      >
        <AnimatePresence mode="wait">
          {state === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-gray-600 dark:text-gray-400 flex items-center text-sm sm:text-base"
            >
              <MicOff className="w-5 h-5 mr-3" aria-hidden="true" /> <span>Microphone muted</span>
            </motion.div>
          )}
          {state === 'connecting' && (
            <motion.div
              key="connecting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-amber-700 dark:text-amber-400 flex items-center text-sm sm:text-base font-medium"
            >
              <Loader2 className="w-5 h-5 mr-3 animate-spin" aria-hidden="true" />{' '}
              <span>Connecting ElevenLabs...</span>
            </motion.div>
          )}
          {state === 'listening' && isMuted && (
            <motion.div
              key="muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center"
            >
              <div className="w-12 h-12 bg-red-500/10 border border-red-600/40 rounded-full flex items-center justify-center">
                <MicOff className="w-6 h-6 text-red-700 dark:text-red-400" aria-hidden="true" />
              </div>
              <span className="text-red-700 dark:text-red-400 text-sm mt-2 font-semibold">
                Microphone muted
              </span>
            </motion.div>
          )}
          {state === 'listening' && !isMuted && (
            <motion.div
              key="listening"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-emerald-500/20 rounded-full animate-ping" aria-hidden="true" />
                <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-600/50 rounded-full flex items-center justify-center relative z-10">
                  <Mic className="w-6 h-6 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                </div>
              </div>
              <span className="text-emerald-700 dark:text-emerald-400 text-sm mt-2 font-semibold">
                Listening...
              </span>
            </motion.div>
          )}
          {state === 'speaking' && (
            <motion.div
              key="speaking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center w-full"
            >
              <div className="flex space-x-1 items-center justify-center h-12 w-full max-w-[200px]" aria-hidden="true">
                {BAR_DURATIONS.map((duration, i) => (
                  <motion.div
                    key={i}
                    className="w-1.5 bg-blue-600 dark:bg-blue-400 rounded-full"
                    animate={{ height: ['20%', '100%', '20%'], opacity: [0.5, 1, 0.5] }}
                    transition={{
                      duration,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      delay: BAR_DELAYS[i],
                    }}
                  />
                ))}
              </div>
              <span className="text-blue-700 dark:text-blue-400 text-sm mt-2 font-semibold">
                AI Speaking
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
