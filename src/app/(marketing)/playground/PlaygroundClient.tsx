'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Activity, ArrowRight, ChevronRight, ShieldCheck, X, Zap } from 'lucide-react'
import type { ClientVoiceAgentConfig } from '@/lib/voiceAgentUrl'
import { PlaygroundIcon } from '@/components/PlaygroundIcon'
import LazyVoiceDemoFacade from '@/components/LazyVoiceDemoFacade'
import { trackEvent } from '@/lib/analytics'
import { defaultSubPagesContent, type SubPagesContent } from '@/lib/content/defaults'
import { deduplicateRepeatedTitle } from '@/lib/content/polish'

export interface PlaygroundAgentClientItem {
  id: string
  playgroundAppId?: string
  voiceConfig: ClientVoiceAgentConfig
  name: string
  category?: string
  iconName?: string
  desc: string
}

interface PlaygroundClientProps {
  initialAgents: PlaygroundAgentClientItem[]
  vapiPublicKey: string
  consultationLink: string
  pageCopy?: SubPagesContent
}

function matchAgentFromParam(
  agents: PlaygroundAgentClientItem[],
  rawParam: string | null
): PlaygroundAgentClientItem | undefined {
  if (!rawParam) return undefined
  const q = rawParam.trim().toLowerCase()
  if (!q) return undefined
  return agents.find((a) => {
    const slugName = a.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const slugCat = (a.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    return (
      a.id.toLowerCase() === q ||
      slugName === q ||
      slugCat === q ||
      slugName.includes(q) ||
      slugCat.includes(q)
    )
  })
}

export function PlaygroundClient({
  initialAgents,
  vapiPublicKey,
  consultationLink,
  pageCopy,
}: PlaygroundClientProps) {
  const copy = { ...defaultSubPagesContent, ...(pageCopy || {}) }
  const normalizedAgents = useMemo(
    () =>
      initialAgents.map((agent) => ({
        ...agent,
        name: deduplicateRepeatedTitle(agent.name),
      })),
    [initialAgents]
  )

  const [selectedAgentId, setSelectedAgentId] = useState(normalizedAgents[0]?.id || '')
  const [showConsultPopup, setShowConsultPopup] = useState(false)
  const [mobileDescExpanded, setMobileDescExpanded] = useState(false)

  // Support deep-linking via `/playground?agent=real-estate` (or ID / category)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const params = new URLSearchParams(window.location.search)
        const matched = matchAgentFromParam(normalizedAgents, params.get('agent'))
        if (matched) {
          setSelectedAgentId(matched.id)
        }
      } catch {
        // ignore URL errors
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [normalizedAgents])

  const selectedAgent = useMemo(
    () => normalizedAgents.find((a) => a.id === selectedAgentId) || normalizedAgents[0],
    [normalizedAgents, selectedAgentId]
  )

  const selectAgent = (id: string) => {
    setSelectedAgentId(id)
    setMobileDescExpanded(false)
    setShowConsultPopup(false)
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('agent', id)
      window.history.replaceState({}, '', url.toString())
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!showConsultPopup) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowConsultPopup(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showConsultPopup])

  const isExternalConsult = consultationLink.startsWith('http')

  return (
    <div className="bg-gray-50 dark:bg-zinc-950 min-h-screen pt-10 pb-20 font-sans transition-colors duration-300 overflow-x-clip">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1320px]">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center text-sm text-gray-600 dark:text-gray-400 mb-8 transition-colors duration-300"
        >
          <Link href="/" className="hover:text-black dark:hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-4 w-4 mx-2 shrink-0" aria-hidden="true" />
          <span className="text-black dark:text-white bg-black/5 dark:bg-white/10 px-2 py-1 rounded transition-colors duration-300">
            Playground
          </span>
        </nav>

        {/* Stable Zero-Shift Header */}
        <div className="max-w-3xl mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-black dark:text-white mb-4 transition-colors duration-300 leading-tight">
            {copy.playground_title_prefix}{' '}
            {copy.playground_title_highlight && (
              <span className="text-blue-600 dark:text-blue-500 font-mono tracking-tighter">
                {copy.playground_title_highlight}
              </span>
            )}
          </h1>
          <p className="text-base sm:text-xl text-gray-600 dark:text-gray-400 transition-colors duration-300">
            {copy.playground_subtitle}
          </p>
        </div>

        {/* Mobile Compact Selector (visible < lg so console stays above the fold on phones) */}
        <div className="lg:hidden mb-6 bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-2xl p-4 shadow-sm dark:shadow-none">
          <label
            htmlFor="mobile-agent-select"
            className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-2"
          >
            Active Execution Agent ({normalizedAgents.length} available)
          </label>
          <select
            id="mobile-agent-select"
            value={selectedAgent?.id || ''}
            onChange={(e) => selectAgent(e.target.value)}
            className="w-full min-h-[44px] truncate rounded-xl border border-black/15 dark:border-white/15 bg-gray-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm font-semibold text-gray-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {normalizedAgents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
                {agent.category ? ` — ${agent.category}` : ''}
              </option>
            ))}
          </select>
          {selectedAgent?.desc && (
            <div className="mt-2">
              <p
                className={`text-xs text-gray-600 dark:text-gray-400 leading-relaxed ${
                  mobileDescExpanded ? '' : 'line-clamp-2'
                }`}
              >
                {selectedAgent.desc}
              </p>
              {selectedAgent.desc.length > 140 && (
                <button
                  type="button"
                  onClick={() => setMobileDescExpanded((prev) => !prev)}
                  className="mt-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                >
                  {mobileDescExpanded ? 'Show less' : 'Read full brief'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Non-Overlapping 12-Column Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sidebar - Scrollable Agent Selector (Desktop) & System Metrics */}
          <div className="lg:col-span-4 min-w-0 space-y-6 order-2 lg:order-1">
            <div className="hidden lg:block bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-2xl p-5 sm:p-6 relative overflow-hidden transition-colors duration-300 shadow-sm dark:shadow-none">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl pointer-events-none" aria-hidden="true" />
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-gray-600 dark:text-gray-400 font-semibold uppercase tracking-wider text-xs transition-colors duration-300">
                  Select Agent Profile
                </h2>
                <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                  {normalizedAgents.length}
                </span>
              </div>

              <div className="space-y-2.5 max-h-[520px] overflow-y-auto custom-scrollbar pr-1">
                {normalizedAgents.map((agent) => {
                  const isActive = selectedAgent?.id === agent.id
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => selectAgent(agent.id)}
                      className={`w-full flex items-center gap-3 p-3.5 rounded-xl transition-all border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-600/20 border-blue-500/60 text-blue-800 dark:text-white shadow-xs'
                          : 'bg-gray-50 dark:bg-zinc-900/90 border-black/5 dark:border-white/5 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      <span
                        className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-blue-600/15 text-blue-700 dark:text-blue-400'
                            : 'bg-black/5 dark:bg-white/5 text-gray-600 dark:text-gray-400'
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
                          <div className="text-xs text-gray-600 dark:text-gray-400 truncate mt-0.5">
                            {agent.desc}
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* System Metrics Card */}
            <div className="bg-white dark:bg-black border border-black/10 dark:border-white/10 rounded-2xl p-5 sm:p-6 transition-colors duration-300 shadow-sm dark:shadow-none">
              <h2 className="text-gray-600 dark:text-gray-400 font-semibold mb-4 uppercase tracking-wider text-xs transition-colors duration-300">
                Execution Layer Metrics
              </h2>
              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-sm gap-2">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center transition-colors duration-300">
                    <Zap className="w-3.5 h-3.5 mr-2 shrink-0" aria-hidden="true" /> Engine
                  </span>
                  <span className="text-blue-700 dark:text-blue-400 font-medium text-xs truncate">
                    {selectedAgent?.voiceConfig.engineLabel || 'AI Voice Agent'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm gap-2">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center transition-colors duration-300">
                    <Activity className="w-3.5 h-3.5 mr-2 shrink-0" aria-hidden="true" /> Latency
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-mono transition-colors duration-300">
                    {copy.playground_latency_label}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm gap-2">
                  <span className="text-gray-600 dark:text-gray-400 flex items-center transition-colors duration-300">
                    <ShieldCheck className="w-3.5 h-3.5 mr-2 shrink-0" aria-hidden="true" /> Security
                  </span>
                  <span className="text-black dark:text-white text-xs font-medium transition-colors duration-300">
                    {copy.playground_security_label}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sticky Console Column */}
          <div className="lg:col-span-8 min-w-0 w-full lg:sticky lg:top-24 order-1 lg:order-2">
            <h2 className="sr-only">
              Live Voice Console{selectedAgent ? ` — ${selectedAgent.name}` : ''}
            </h2>
            {selectedAgent && (
              <LazyVoiceDemoFacade
                key={selectedAgent.id}
                resolvedConfig={selectedAgent.voiceConfig}
                agentRole={selectedAgent.name}
                categoryHint={selectedAgent.category}
                playgroundAppId={selectedAgent.playgroundAppId}
                defaultVapiPublicKey={vapiPublicKey}
                consultationLink={consultationLink}
                description={selectedAgent.desc}
                onCallEnded={() => setShowConsultPopup(true)}
              />
            )}

            {/* Always-visible Conversion CTA Card (Desktop + Mobile) */}
            <div className="mt-6 max-w-2xl mx-auto bg-blue-50 dark:bg-blue-950/25 border border-blue-500/25 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-300">
              <div className="text-left">
                <p className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                  {copy.playground_cta_heading}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                  {copy.playground_cta_subtext}
                </p>
              </div>
              <Link
                href={consultationLink}
                target={isExternalConsult ? '_blank' : undefined}
                rel={isExternalConsult ? 'noopener noreferrer' : undefined}
                onClick={() => trackEvent('cta_clicked', 'playground_card')}
                className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm shrink-0 transition-colors"
              >
                {copy.playground_cta_button}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Post-Call Consult Popup (CSS animated, zero framer-motion) */}
      {showConsultPopup && (
        <div
          className="fixed bottom-24 inset-x-4 sm:inset-x-auto sm:bottom-6 sm:left-6 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 shadow-2xl rounded-2xl p-6 sm:max-w-sm z-40 transition-all duration-300"
          role="dialog"
          aria-label="Consultation invitation"
        >
          <button
            type="button"
            onClick={() => setShowConsultPopup(false)}
            aria-label="Close consultation popup"
            className="absolute top-3 right-3 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
          <h3 className="text-xl font-bold text-black dark:text-white mb-2 pr-8 transition-colors duration-300">
            {copy.playground_popup_title}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm mb-6 transition-colors duration-300">
            {copy.playground_popup_text}
          </p>
          <Link
            href={consultationLink}
            target={isExternalConsult ? '_blank' : undefined}
            rel={isExternalConsult ? 'noopener noreferrer' : undefined}
            onClick={() => trackEvent('cta_clicked', 'playground_post_call_popup')}
            className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition-colors"
          >
            {copy.playground_popup_button}
          </Link>
        </div>
      )}
    </div>
  )
}
