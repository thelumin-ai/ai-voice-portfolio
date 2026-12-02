'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Link from 'next/link'
import { Activity, ChevronRight, ShieldCheck, Zap } from 'lucide-react'
import { parseVoiceAgentInput } from '@/lib/voiceAgentUrl'
import { PlaygroundIcon } from '@/components/PlaygroundIcon'
import UniversalVoiceAgentEmbed from '@/components/UniversalVoiceAgentEmbed'

export interface PlaygroundAgentClientItem {
  id: string
  playgroundAppId?: string
  agentInput: string
  name: string
  category?: string
  iconName?: string
  desc: string
}

interface PlaygroundClientProps {
  initialAgents: PlaygroundAgentClientItem[]
  vapiPublicKey: string
  consultationLink: string
}

export function PlaygroundClient({
  initialAgents,
  vapiPublicKey,
  consultationLink,
}: PlaygroundClientProps) {
  const [selectedAgentId, setSelectedAgentId] = useState(initialAgents[0]?.id || '')
  const [showConsultPopup, setShowConsultPopup] = useState(false)

  const selectedAgent = useMemo(
    () => initialAgents.find((a) => a.id === selectedAgentId) || initialAgents[0],
    [initialAgents, selectedAgentId]
  )

  const detectedMeta = useMemo(
    () => parseVoiceAgentInput(selectedAgent?.agentInput || ''),
    [selectedAgent?.agentInput]
  )

  return (
    <div className="bg-gray-50 dark:bg-zinc-950 min-h-screen pt-10 pb-20 font-sans transition-colors duration-300 overflow-x-clip">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1320px]">
        {/* Breadcrumbs */}
        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-8 transition-colors duration-300">
          <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-4 w-4 mx-2 shrink-0" />
          <span className="text-black dark:text-white bg-black/5 dark:bg-white/10 px-2 py-1 rounded transition-colors duration-300">
            Playground
          </span>
        </div>

        {/* Stable Zero-Shift Header */}
        <div className="max-w-3xl mb-10 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-black dark:text-white mb-4 transition-colors duration-300 leading-tight">
            Talk to an{' '}
            <span className="text-blue-600 dark:text-blue-500 font-mono tracking-tighter">
              AI Voice Agent
            </span>
          </h1>
          <p className="text-base sm:text-xl text-gray-600 dark:text-gray-400 transition-colors duration-300">
            Experience ultra-low latency voice AI across ElevenLabs, Vapi, and Retell directly in
            your browser. Select an agent below and click &apos;Start Call&apos;.
          </p>
        </div>

        {/* Non-Overlapping 12-Column Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sidebar - Agent Selector & Metrics */}
          <div className="lg:col-span-4 min-w-0 space-y-6">
            <div className="bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-2xl p-5 sm:p-6 relative overflow-hidden transition-colors duration-300 shadow-sm dark:shadow-none">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl pointer-events-none" />
              <h2 className="text-gray-500 dark:text-gray-400 font-semibold mb-4 uppercase tracking-wider text-xs transition-colors duration-300">
                Select Agent Profile
              </h2>

              <div className="space-y-2.5">
                {initialAgents.map((agent) => {
                  const isActive = selectedAgent?.id === agent.id
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => setSelectedAgentId(agent.id)}
                      className={`w-full flex items-center gap-3 p-3.5 rounded-xl transition-all border text-left ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-600/20 border-blue-500/50 text-blue-700 dark:text-white shadow-xs'
                          : 'bg-gray-50 dark:bg-zinc-900/90 border-black/5 dark:border-white/5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      <span
                        className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                            : 'bg-black/5 dark:bg-white/5 text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        <PlaygroundIcon
                          name={agent.iconName}
                          category={agent.category}
                          title={agent.name}
                          className="w-5 h-5"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm truncate">{agent.name}</div>
                        {agent.desc && (
                          <div className="text-xs opacity-70 truncate mt-0.5">{agent.desc}</div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* System Metrics Card */}
            <div className="bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-2xl p-5 sm:p-6 transition-colors duration-300 shadow-sm dark:shadow-none">
              <h2 className="text-gray-500 dark:text-gray-400 font-semibold mb-4 uppercase tracking-wider text-xs transition-colors duration-300">
                System Metrics
              </h2>
              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-sm gap-2">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center transition-colors duration-300">
                    <Zap className="w-3.5 h-3.5 mr-2 shrink-0" /> Engine
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-medium text-xs truncate">
                    {detectedMeta.platform === 'elevenlabs'
                      ? 'ElevenLabs ConvAI'
                      : detectedMeta.platform === 'retell'
                      ? detectedMeta.isShareUrl
                        ? 'Retell Voice Orb'
                        : 'Retell WebRTC'
                      : detectedMeta.platform === 'vapi'
                      ? 'Vapi WebRTC'
                      : 'Interactive Embed'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm gap-2">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center transition-colors duration-300">
                    <Activity className="w-3.5 h-3.5 mr-2 shrink-0" /> Latency
                  </span>
                  <span className="text-green-600 dark:text-green-400 font-mono transition-colors duration-300">
                    ~400ms
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm gap-2">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center transition-colors duration-300">
                    <ShieldCheck className="w-3.5 h-3.5 mr-2 shrink-0" /> Security
                  </span>
                  <span className="text-black dark:text-white transition-colors duration-300">
                    HIPAA / SOC2
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Console Column */}
          <div className="lg:col-span-8 min-w-0 w-full">
            {selectedAgent && (
              <UniversalVoiceAgentEmbed
                key={selectedAgent.id}
                agentInput={selectedAgent.agentInput}
                agentRole={selectedAgent.name}
                categoryHint={selectedAgent.category}
                playgroundAppId={selectedAgent.playgroundAppId}
                defaultVapiPublicKey={vapiPublicKey}
                onCallEnded={() => setShowConsultPopup(true)}
              />
            )}

            <div className="mt-8 bg-blue-100 dark:bg-blue-900/10 border border-blue-500/20 rounded-xl p-6 text-center lg:hidden block transition-colors duration-300">
              <p className="text-gray-700 dark:text-gray-300 mb-4 transition-colors duration-300">
                Want this exact system deployed into your business?
              </p>
              <Link
                href={consultationLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200 font-semibold px-6 py-2 rounded-lg text-sm transition-colors duration-300"
              >
                Book a Consultation
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Post-Call Consult Popup */}
      <AnimatePresence>
        {showConsultPopup && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 right-4 sm:right-8 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 shadow-2xl rounded-2xl p-6 max-w-sm z-40 transition-colors duration-300"
            role="dialog"
            aria-label="Consultation invitation"
          >
            <button
              type="button"
              onClick={() => setShowConsultPopup(false)}
              aria-label="Close consultation popup"
              className="absolute top-4 right-4 text-gray-500 hover:text-black dark:hover:text-white transition-colors duration-300"
            >
              ✕
            </button>
            <h3 className="text-xl font-bold text-black dark:text-white mb-2 transition-colors duration-300">
              Impressed by the Demo?
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-6 transition-colors duration-300">
              Let&apos;s integrate an AI voice agent like this directly into your phone lines and
              CRM.
            </p>
            <Link
              href={consultationLink}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors"
            >
              Book Consultation
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
