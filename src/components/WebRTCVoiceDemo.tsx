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

const NON_CRITICAL_VAPI_ERROR_TYPES = new Set([
  'audio-processing-setup-error',
  'audio-observer-setup-error',
  'video-recording-setup-error',
])

function isNonCriticalVapiError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const type = (error as { type?: unknown }).type
  return typeof type === 'string' && NON_CRITICAL_VAPI_ERROR_TYPES.has(type)
}

function formatVapiError(error: unknown, fallback: string): string {
  const raw = getErrorMessage(error, fallback)
  const lower = raw.toLowerCase()
  if (lower.includes('invalid key') || lower.includes('unauthorized') || lower.includes('401')) {
    return 'Vapi authentication failed. Verify the Vapi Public Key in Admin → Settings.'
  }
  if (lower.includes('not found') || lower.includes('404')) {
    return 'This Vapi assistant could not be found. Check the Assistant ID in Admin → Playground.'
  }
  if (lower.includes('insufficient') || lower.includes('credits') || lower.includes('402')) {
    return 'This Vapi account is out of call credits. Add balance in Vapi Dashboard and retry.'
  }
  return raw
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
  const agentRoleRef = useRef(agentRole)
  const mountedRef = useRef(true)
  const errorReceivedRef = useRef(false)

  useEffect(() => {
    onCallEndedRef.current = onCallEnded
    agentRoleRef.current = agentRole
  }, [onCallEnded, agentRole])

  const teardownClient = async () => {
    const client = vapiRef.current
    vapiRef.current = null
    if (!client) return
    try {
      client.removeAllListeners()
      await client.stop()
    } catch {
      // Ignore cleanup errors from partially initialized Daily call objects
    }
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const client = vapiRef.current
      vapiRef.current = null
      if (client) {
        try {
          client.removeAllListeners()
          void client.stop()
        } catch {}
      }
    }
  }, [apiKey, vapiAgentId])

  const createClient = (): Vapi => {
    // Use Daily's `avoidEval: true` so call-machine loads via `<script>` without needing CSP `'unsafe-eval'`
    const client = new Vapi(apiKey || DEFAULT_VAPI_PUBLIC_KEY, undefined, {
      avoidEval: true,
    })
    vapiRef.current = client

    client.on('call-start', () => {
      if (!mountedRef.current || vapiRef.current !== client) return
      setState('listening')
      setError(null)
      setActiveMessage(null)
      trackEvent('playground_call_started', `vapi:${agentRoleRef.current}`)
    })

    client.on('call-end', () => {
      if (!mountedRef.current || vapiRef.current !== client) return
      setState('idle')
      setActiveMessage(null)
      setIsMuted(false)
      trackEvent('playground_call_ended', `vapi:${agentRoleRef.current}`)
      onCallEndedRef.current?.()
    })

    client.on('error', (e: unknown) => {
      if (!mountedRef.current || vapiRef.current !== client) return
      if (isNonCriticalVapiError(e)) {
        console.warn('Vapi non-critical warning:', getErrorMessage(e, 'Non-critical audio setup warning'), e)
        return
      }
      const message = formatVapiError(e, 'An error occurred connecting to the voice agent.')
      console.error('Vapi Error:', message, e)
      errorReceivedRef.current = true
      setState('idle')
      setIsMuted(false)
      setError(message)
    })

    client.on('speech-start', () => {
      if (!mountedRef.current || vapiRef.current !== client) return
      setState('speaking')
    })

    client.on('speech-end', () => {
      if (!mountedRef.current || vapiRef.current !== client) return
      setState((prev) => (prev === 'speaking' ? 'listening' : prev))
    })

    client.on('message', (message: VapiTranscriptMessage) => {
      if (!mountedRef.current || vapiRef.current !== client) return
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
    errorReceivedRef.current = false

    const mic = await requestMicrophoneAccess()
    if (!mountedRef.current) return
    if (!mic.ok) {
      setError(mic.error)
      setState('idle')
      return
    }

    try {
      await teardownClient()
      if (!mountedRef.current) return
      const client = createClient()
      const call = await client.start(vapiAgentId)
      if (!mountedRef.current) {
        await teardownClient()
        return
      }
      if (!call) {
        await teardownClient()
        setState('idle')
        if (!errorReceivedRef.current) {
          setError('Unable to start the Vapi voice session. Please retry.')
        }
      }
    } catch (err: unknown) {
      const message = formatVapiError(err, 'Connection to voice agent failed. Please retry.')
      console.error('Vapi start error:', message, err)
      await teardownClient()
      if (!mountedRef.current) return
      setError(message)
      setState('idle')
    }
  }

  const stopConversation = () => {
    void teardownClient()
    setState('idle')
    setIsMuted(false)
    setActiveMessage(null)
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
