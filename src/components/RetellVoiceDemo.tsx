'use client'

import { useState, useRef, useEffect } from 'react'
import { RetellWebClient } from 'retell-client-js-sdk'
import { getErrorMessage } from '@/lib/errors'
import { trackEvent } from '@/lib/analytics'
import {
  VoiceConsoleShell,
  requestMicrophoneAccess,
  type VoiceConsoleState,
  type VoiceTranscriptMessage,
} from '@/components/VoiceConsoleShell'

interface RetellTranscriptEntry {
  role?: string
  content?: string
}

interface RetellUpdateEvent {
  transcript?: RetellTranscriptEntry[]
}

interface RetellVoiceDemoProps {
  agentRole?: string
  projectId?: string
  playgroundAppId?: string
  useCaseId?: string
  agentId?: string
  onCallEnded?: () => void
}

export default function RetellVoiceDemo({
  agentRole = 'AI Agent',
  projectId,
  playgroundAppId,
  useCaseId,
  agentId,
  onCallEnded,
}: RetellVoiceDemoProps) {
  const [state, setState] = useState<VoiceConsoleState>('idle')
  const [messages, setMessages] = useState<VoiceTranscriptMessage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isMuted, setIsMuted] = useState(false)

  const sourceKey = `${projectId || ''}:${playgroundAppId || ''}:${agentId || ''}`
  const [prevSourceKey, setPrevSourceKey] = useState(sourceKey)
  if (prevSourceKey !== sourceKey) {
    setPrevSourceKey(sourceKey)
    setState('idle')
    setMessages([])
    setError(null)
    setIsMuted(false)
  }

  const retellClientRef = useRef<RetellWebClient | null>(null)
  const onCallEndedRef = useRef(onCallEnded)

  useEffect(() => {
    onCallEndedRef.current = onCallEnded
  }, [onCallEnded])

  useEffect(() => {
    return () => {
      const client = retellClientRef.current
      retellClientRef.current = null
      if (client) {
        try {
          client.stopCall()
        } catch {}
      }
    }
  }, [projectId, playgroundAppId, agentId])

  const ensureClient = (): RetellWebClient => {
    if (retellClientRef.current) return retellClientRef.current
    const client = new RetellWebClient()
    retellClientRef.current = client

    client.on('call_started', () => {
      setState('listening')
      setError(null)
      trackEvent('playground_call_started', `retell:${agentRole}`)
    })

    client.on('call_ended', () => {
      setState('idle')
      setIsMuted(false)
      trackEvent('playground_call_ended', `retell:${agentRole}`)
      onCallEndedRef.current?.()
    })

    client.on('agent_start_talking', () => {
      setState('speaking')
    })

    client.on('agent_stop_talking', () => {
      setState('listening')
    })

    client.on('update', (update: RetellUpdateEvent) => {
      if (update && Array.isArray(update.transcript)) {
        const formattedMessages: VoiceTranscriptMessage[] = update.transcript.map((msg) => ({
          role: msg.role === 'agent' || msg.role === 'assistant' ? 'agent' : 'user',
          content: msg.content || '',
        }))
        setMessages(formattedMessages)
        if (
          formattedMessages.length > 0 &&
          formattedMessages[formattedMessages.length - 1].role === 'user'
        ) {
          setState('processing')
        }
      }
    })

    client.on('error', (err: unknown) => {
      console.error('Retell Error:', err)
      setState('idle')
      setIsMuted(false)
      setError('Connection error: ' + getErrorMessage(err, 'Failed to connect to Retell.'))
    })

    return client
  }

  const startConversation = async () => {
    if (!projectId && !agentId && !playgroundAppId && !useCaseId) {
      setError('No Retell Agent ID provided.')
      return
    }

    setError(null)
    setState('connecting')
    setIsMuted(false)

    // Verify microphone access BEFORE minting a billable Retell web call
    const mic = await requestMicrophoneAccess()
    if (!mic.ok) {
      setError(mic.error)
      setState('idle')
      return
    }

    try {
      const client = ensureClient()

      let parsedAgentId = agentId || ''
      if (parsedAgentId.includes('http')) {
        try {
          const urlParams = new URLSearchParams(new URL(parsedAgentId).search)
          parsedAgentId =
            urlParams.get('agent_id') ||
            urlParams.get('id') ||
            parsedAgentId.split('/').pop() ||
            parsedAgentId
        } catch {
          parsedAgentId = parsedAgentId.split('/').pop() || parsedAgentId
        }
      }

      const response = await fetch('/api/retell/create-web-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: projectId || undefined,
          playgroundAppId: playgroundAppId || undefined,
          useCaseId: useCaseId || undefined,
          agentId: parsedAgentId || undefined,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create web call')
      }

      const { access_token } = data
      if (!access_token) {
        throw new Error('Retell did not return an access token')
      }

      await client.startCall({ accessToken: access_token })
    } catch (err: unknown) {
      console.error('Retell start error:', err)
      setError(getErrorMessage(err, 'Connection failed. Please retry.'))
      setState('idle')
    }
  }

  const stopConversation = () => {
    if (retellClientRef.current) {
      try {
        retellClientRef.current.stopCall()
      } catch {}
    }
    setState('idle')
    setIsMuted(false)
  }

  const toggleMute = () => {
    const client = retellClientRef.current
    if (!client) return
    const nextMuted = !isMuted
    try {
      if (nextMuted) {
        client.mute()
      } else {
        client.unmute()
      }
      setIsMuted(nextMuted)
    } catch {}
  }

  return (
    <VoiceConsoleShell
      agentRole={agentRole}
      providerLabel="Retell AI"
      providerBadgeClass="border-indigo-600/30 bg-indigo-500/10 text-indigo-800 dark:text-indigo-300"
      readyMessage="Ready to start the Retell AI low-latency voice conversation."
      connectingLabel="Connecting Retell AI..."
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
