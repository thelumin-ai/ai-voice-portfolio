'use client'

import { useState, useRef, useEffect } from 'react'
import Vapi from '@vapi-ai/web'
import { DEFAULT_VAPI_AGENT_ID, DEFAULT_VAPI_PUBLIC_KEY } from '@/lib/vapiConfig'
import { getErrorMessage } from '@/lib/errors'
import { trackEvent } from '@/lib/analytics'
import {
  VoiceConsoleShell,
  requestMicrophoneAccess,
  type VoiceConsoleState,
  type VoiceTranscriptMessage,
} from '@/components/VoiceConsoleShell'

interface VapiTranscriptMessage {
  type?: string
  role?: string
  transcriptType?: string
  transcript?: string
}

interface WebRTCVoiceDemoProps {
  agentRole?: string
  vapiAgentId?: string
  apiKey?: string
  onCallEnded?: () => void
}

export default function WebRTCVoiceDemo({
  agentRole = 'Real Estate Agent',
  vapiAgentId = DEFAULT_VAPI_AGENT_ID,
  apiKey,
  onCallEnded,
}: WebRTCVoiceDemoProps) {
  const [state, setState] = useState<VoiceConsoleState>('idle')
  const [messages, setMessages] = useState<VoiceTranscriptMessage[]>([])
  const [activeMessage, setActiveMessage] = useState<VoiceTranscriptMessage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isMuted, setIsMuted] = useState(false)

  const sourceKey = `${apiKey || ''}:${vapiAgentId}`
  const [prevSourceKey, setPrevSourceKey] = useState(sourceKey)
  if (prevSourceKey !== sourceKey) {
    setPrevSourceKey(sourceKey)
    setState('idle')
    setMessages([])
    setActiveMessage(null)
    setError(null)
    setIsMuted(false)
  }

  const vapiRef = useRef<Vapi | null>(null)
  const onCallEndedRef = useRef(onCallEnded)

  useEffect(() => {
    onCallEndedRef.current = onCallEnded
  }, [onCallEnded])

  useEffect(() => {
    return () => {
      const client = vapiRef.current
      vapiRef.current = null
      if (client) {
        try {
          client.stop()
        } catch {}
      }
    }
  }, [apiKey, vapiAgentId])

  const ensureClient = (): Vapi => {
    if (vapiRef.current) return vapiRef.current
    const client = new Vapi(apiKey || DEFAULT_VAPI_PUBLIC_KEY)
    vapiRef.current = client

    client.on('call-start', () => {
      setState('listening')
      setError(null)
      setActiveMessage(null)
      trackEvent('playground_call_started', `vapi:${agentRole}`)
    })

    client.on('call-end', () => {
      setState('idle')
      setActiveMessage(null)
      setIsMuted(false)
      trackEvent('playground_call_ended', `vapi:${agentRole}`)
      onCallEndedRef.current?.()
    })

    client.on('error', (e: unknown) => {
      console.error('Vapi Error:', e)
      setState('idle')
      setIsMuted(false)
      setError(getErrorMessage(e, 'An error occurred connecting to the voice agent.'))
    })

    client.on('speech-start', () => {
      setState('speaking')
    })

    client.on('speech-end', () => {
      setState((prev) => (prev === 'speaking' ? 'listening' : prev))
    })

    client.on('message', (message: VapiTranscriptMessage) => {
      if (message.type === 'transcript' && message.transcript) {
        const role = message.role === 'assistant' ? 'agent' : 'user'
        if (message.transcriptType === 'partial') {
          setActiveMessage({ role, content: message.transcript })
        } else if (message.transcriptType === 'final') {
          setMessages((prev) => [...prev, { role, content: message.transcript! }])
          setActiveMessage(null)
          if (message.role === 'user') setState('processing')
        }
      }
    })

    return client
  }

  const startConversation = async () => {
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
      const client = ensureClient()
      await client.start(vapiAgentId)
    } catch (err: unknown) {
      console.error('Vapi start error:', err)
      setError(getErrorMessage(err, 'Connection to voice agent failed. Please retry.'))
      setState('idle')
    }
  }

  const stopConversation = () => {
    if (vapiRef.current) {
      try {
        vapiRef.current.stop()
      } catch {}
    }
    setState('idle')
    setIsMuted(false)
  }

  const toggleMute = () => {
    const client = vapiRef.current
    if (!client) return
    const nextMuted = !isMuted
    try {
      client.setMuted(nextMuted)
      setIsMuted(nextMuted)
    } catch {}
  }

  return (
    <VoiceConsoleShell
      agentRole={agentRole}
      providerLabel="Vapi.ai"
      providerBadgeClass="border-blue-600/30 bg-blue-500/10 text-blue-800 dark:text-blue-300"
      readyMessage="Ready to talk live with this Vapi WebRTC voice agent."
      connectingLabel="Connecting WebRTC..."
      state={state}
      messages={messages}
      activeMessage={activeMessage}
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
