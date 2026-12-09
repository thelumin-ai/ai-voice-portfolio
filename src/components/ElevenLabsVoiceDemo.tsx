'use client'

import { useEffect, useRef, useState } from 'react'
import { Conversation, type MessagePayload } from '@elevenlabs/client'
import { getErrorMessage } from '@/lib/errors'
import { trackEvent } from '@/lib/analytics'
import {
  VoiceConsoleShell,
  requestMicrophoneAccess,
  type VoiceConsoleState,
  type VoiceTranscriptMessage,
} from '@/components/VoiceConsoleShell'

interface ElevenLabsVoiceDemoProps {
  agentRole?: string
  agentId: string
  projectId?: string
  playgroundAppId?: string
  useCaseId?: string
  onCallEnded?: () => void
}

export default function ElevenLabsVoiceDemo({
  agentRole = 'ElevenLabs Voice Agent',
  agentId,
  projectId,
  playgroundAppId,
  useCaseId,
  onCallEnded,
}: ElevenLabsVoiceDemoProps) {
  const [state, setState] = useState<VoiceConsoleState>('idle')
  const [messages, setMessages] = useState<VoiceTranscriptMessage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isMuted, setIsMuted] = useState(false)

  const sourceKey = `${agentId}:${projectId || ''}:${playgroundAppId || ''}:${useCaseId || ''}`
  const [prevSourceKey, setPrevSourceKey] = useState(sourceKey)
  if (prevSourceKey !== sourceKey) {
    setPrevSourceKey(sourceKey)
    setState('idle')
    setMessages([])
    setError(null)
    setIsMuted(false)
  }

  const conversationRef = useRef<Conversation | null>(null)
  const onCallEndedRef = useRef(onCallEnded)
  const mountedRef = useRef(true)

  useEffect(() => {
    onCallEndedRef.current = onCallEnded
  }, [onCallEnded])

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

    setError(null)
    setState('connecting')
    setIsMuted(false)

    const mic = await requestMicrophoneAccess()
    if (!mic.ok) {
      setError(mic.error)
      setState('idle')
      return
    }

    try {
      let signedUrl: string | undefined
      try {
        const res = await fetch('/api/elevenlabs/signed-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentId,
            projectId: projectId || undefined,
            playgroundAppId: playgroundAppId || undefined,
            useCaseId: useCaseId || undefined,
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
          trackEvent('playground_call_started', `elevenlabs:${agentRole}`)
        },
        onDisconnect: () => {
          if (!mountedRef.current) return
          conversationRef.current = null
          setState('idle')
          setIsMuted(false)
          trackEvent('playground_call_ended', `elevenlabs:${agentRole}`)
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
      } catch {}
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
    } catch {}
  }

  return (
    <VoiceConsoleShell
      agentRole={agentRole}
      providerLabel="ElevenLabs"
      providerBadgeClass="border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-400"
      readyMessage="Ready to talk directly with this ElevenLabs Conversational AI agent."
      connectingLabel="Connecting ElevenLabs..."
      state={state}
      messages={messages}
      error={error}
      isMuted={isMuted}
      supportsMute
      onStart={startConversation}
      onStop={stopConversation}
      onToggleMute={toggleMute}
      onClearTranscript={() => setMessages([])}
      onDismissError={() => setError(null)}
    />
  )
}
