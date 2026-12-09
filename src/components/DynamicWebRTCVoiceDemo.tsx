'use client'

import dynamic from 'next/dynamic'
import { Loader2 } from 'lucide-react'

const WebRTCVoiceDemo = dynamic(() => import('./WebRTCVoiceDemo'), {
  ssr: false,
  loading: () => (
    <div className="w-full max-w-2xl mx-auto h-[540px] sm:h-[600px] rounded-2xl bg-white/80 dark:bg-zinc-900/80 border border-black/10 dark:border-white/10 flex flex-col items-center justify-center gap-3 text-gray-600 dark:text-gray-400">
      <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
      <span className="text-sm font-medium">Loading live voice demo...</span>
    </div>
  ),
})

export interface DynamicWebRTCVoiceDemoProps {
  agentRole: string
  vapiAgentId?: string
  apiKey?: string
  onCallEnded?: () => void
}

export function DynamicWebRTCVoiceDemo(props: DynamicWebRTCVoiceDemoProps) {
  return <WebRTCVoiceDemo {...props} />
}
