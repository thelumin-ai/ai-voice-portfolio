'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Bot,
  Check,
  ExternalLink,
  Globe,
  Lightbulb,
  Loader2,
  Newspaper,
  Plus,
  RefreshCw,
  Rss,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAdminToast } from '@/components/admin/AdminToast'
import { getErrorMessage } from '@/lib/errors'
import {
  AI_PROVIDER_LABELS,
  CURATED_AI_MODELS,
  getDefaultModelForProvider,
  type AiModelOption,
  type AiProviderId,
} from '@/lib/ai/models'
import type { NewsFeedItem } from '@/lib/ai/rss'
import {
  getAdminCustomRssFeeds,
  saveAdminCustomRssFeeds,
} from '@/app/admin/(protected)/settings/actions'

const CUSTOM_RSS_STORAGE_KEY = 'admin_blog_custom_rss_feeds_v1'

interface CustomRssFeed {
  name: string
  url: string
}

interface BrainstormedAngle {
  title: string
  hook: string
  angle: string
  seoKeyword?: string
  outline?: string[]
}

export interface GeneratedBlogDraft {
  title: string
  slug: string
  excerpt: string
  content: string
  coverImagePrompt?: string
  autoGenerateCover?: boolean
  modelUsed?: string
}

interface BlogAiStudioProps {
  onDraftGenerated: (draft: GeneratedBlogDraft) => void
  onClose: () => void
}

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now'
  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  if (hours < 1) return '<1h ago'
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString()
}

export function BlogAiStudio({ onDraftGenerated, onClose }: BlogAiStudioProps) {
  const toast = useAdminToast()
  const [activeTab, setActiveTab] = useState<'news' | 'brief'>('news')
  const newsAbortRef = useRef<AbortController | null>(null)

  // Provider & Model State
  const [provider, setProvider] = useState<AiProviderId>('openai')
  const [modelsByProvider, setModelsByProvider] =
    useState<Record<AiProviderId, AiModelOption[]>>(CURATED_AI_MODELS)
  const [configuredProviders, setConfiguredProviders] = useState<Record<AiProviderId, boolean>>({
    openai: false,
    anthropic: false,
    gemini: false,
    openrouter: false,
  })
  const [modelsLoaded, setModelsLoaded] = useState(false)
  const [model, setModel] = useState<string>(getDefaultModelForProvider('openai'))
  const [useCustomModel, setUseCustomModel] = useState(false)
  const [customModelId, setCustomModelId] = useState('')
  const [isSyncingModels, setIsSyncingModels] = useState(false)
  const [useWebSearch, setUseWebSearch] = useState(true)

  // News & RSS Radar State
  const [newsCategory, setNewsCategory] = useState<string>('all')
  const [newsQuery, setNewsQuery] = useState('')
  const [newsTimeframe, setNewsTimeframe] = useState<'24h' | '7d' | '30d'>('7d')
  const [newsItems, setNewsItems] = useState<NewsFeedItem[]>([])
  const [selectedNews, setSelectedNews] = useState<NewsFeedItem[]>([])
  const [isLoadingNews, setIsLoadingNews] = useState(false)
  const [newsError, setNewsError] = useState<string | null>(null)
  const [newsWarnings, setNewsWarnings] = useState<string[]>([])

  // Custom RSS Feeds (persisted locally)
  const [showRssManager, setShowRssManager] = useState(false)
  const [customFeeds, setCustomFeeds] = useState<CustomRssFeed[]>(() => {
    if (typeof window === 'undefined') return []
    try {
      const saved = window.localStorage.getItem(CUSTOM_RSS_STORAGE_KEY)
      const parsed = saved ? JSON.parse(saved) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })
  const [newFeedName, setNewFeedName] = useState('')
  const [newFeedUrl, setNewFeedUrl] = useState('')

  // Editorial Brief & Angles State
  const [angles, setAngles] = useState<BrainstormedAngle[]>([])
  const [isBrainstorming, setIsBrainstorming] = useState(false)
  const [topicPrompt, setTopicPrompt] = useState('')
  const [contentType, setContentType] = useState('News Breakdown & Industry Impact')
  const [audience, setAudience] = useState('Founders & Business Owners')
  const [tone, setTone] = useState('First-Person AI Voice Engineer (Direct, Practical, Zero Fluff)')
  const [wordCount, setWordCount] = useState('Standard (~1,200 words)')
  const [seoKeyword, setSeoKeyword] = useState('')
  const [outline, setOutline] = useState('')
  const [ctaTarget, setCtaTarget] = useState<'playground' | 'use-cases' | 'consultation' | 'none'>(
    'playground'
  )
  const [citeSources, setCiteSources] = useState(true)
  const [autoGenerateCover, setAutoGenerateCover] = useState(false)

  const [isGenerating, setIsGenerating] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  const syncModels = useCallback(async (live = true) => {
    setIsSyncingModels(true)
    try {
      const res = await fetch(`/api/admin/ai-models?live=${live ? 'true' : 'false'}`)
      if (!res.ok) return
      const data = await res.json()
      if (data?.modelsByProvider) {
        setModelsByProvider(data.modelsByProvider)
      }
      if (data?.configuredProviders) {
        setConfiguredProviders(data.configuredProviders)
        setModelsLoaded(true)
        // Auto-select first configured provider if current provider isn't configured
        setProvider((prev) => {
          if (data.configuredProviders[prev]) return prev
          const firstReady = (['openai', 'anthropic', 'gemini', 'openrouter'] as AiProviderId[]).find(
            (p) => data.configuredProviders[p]
          )
          if (firstReady) {
            const nextList = data.modelsByProvider?.[firstReady] || CURATED_AI_MODELS[firstReady]
            if (nextList?.[0]?.id) setModel(nextList[0].id)
            return firstReady
          }
          return prev
        })
      }
    } catch {
      // Keep curated models cleanly
    } finally {
      setIsSyncingModels(false)
    }
  }, [])

  const fetchNews = useCallback(
    async (opts?: { category?: string; query?: string; timeframe?: '24h' | '7d' | '30d'; feeds?: CustomRssFeed[] }) => {
      newsAbortRef.current?.abort()
      const controller = new AbortController()
      newsAbortRef.current = controller
      setIsLoadingNews(true)
      setNewsError(null)
      try {
        const res = await fetch('/api/admin/news-trends', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            category: opts?.category ?? newsCategory,
            query: opts?.query ?? newsQuery,
            timeframe: opts?.timeframe ?? newsTimeframe,
            customFeeds: opts?.feeds ?? customFeeds,
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(data.error || 'Failed to fetch recent news')
        }
        if (controller.signal.aborted) return
        setNewsItems(Array.isArray(data.items) ? data.items : [])
        setNewsWarnings(Array.isArray(data.warnings) ? data.warnings : [])
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (controller.signal.aborted) return
        setNewsError(getErrorMessage(err, 'Failed to load recent news feeds'))
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingNews(false)
        }
      }
    },
    [newsCategory, newsQuery, newsTimeframe, customFeeds]
  )

  useEffect(() => {
    let active = true
    const timerId = window.setTimeout(() => {
      void syncModels(true)
      void (async () => {
        try {
          const res = await getAdminCustomRssFeeds()
          if (active && Array.isArray(res.data) && res.data.length > 0) {
            setCustomFeeds(res.data)
            try {
              window.localStorage.setItem(CUSTOM_RSS_STORAGE_KEY, JSON.stringify(res.data))
            } catch {}
            void fetchNews({ category: 'all', query: '', timeframe: '7d', feeds: res.data })
            return
          }
        } catch {
          // fall back to localStorage feeds
        }
        if (active) {
          void fetchNews({ category: 'all', query: '', timeframe: '7d' })
        }
      })()
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timerId)
      newsAbortRef.current?.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleProviderChange = (nextProvider: AiProviderId) => {
    setProvider(nextProvider)
    setUseCustomModel(false)
    const available = modelsByProvider[nextProvider] || CURATED_AI_MODELS[nextProvider]
    setModel(available?.[0]?.id || getDefaultModelForProvider(nextProvider))
  }

  const toggleNewsSelection = (item: NewsFeedItem) => {
    const exists = selectedNews.some((x) => x.link === item.link)
    if (!exists && selectedNews.length >= 5) {
      toast.info('Maximum 5 stories selected — replaced the oldest selection.')
    }
    setSelectedNews((prev) => {
      if (prev.some((x) => x.link === item.link)) {
        return prev.filter((x) => x.link !== item.link)
      }
      if (prev.length >= 5) {
        return [...prev.slice(1), item]
      }
      return [...prev, item]
    })
  }

  const handleAddCustomFeed = () => {
    const cleanUrl = newFeedUrl.trim()
    if (!cleanUrl) return
    let label = newFeedName.trim()
    try {
      const parsed = new URL(cleanUrl)
      if (parsed.protocol !== 'https:') {
        setNewsError('Custom RSS feeds must start with https://')
        return
      }
      if (!label) label = parsed.hostname.replace(/^www\./, '')
    } catch {
      setNewsError('Please enter a valid https:// RSS feed URL')
      return
    }
    const next = [...customFeeds.filter((f) => f.url !== cleanUrl), { name: label, url: cleanUrl }].slice(0, 8)
    setCustomFeeds(next)
    try {
      window.localStorage.setItem(CUSTOM_RSS_STORAGE_KEY, JSON.stringify(next))
    } catch {}
    void saveAdminCustomRssFeeds(next).then((r) => {
      if (r?.error) toast.error(r.error)
      else toast.success('Custom RSS feed synced to database')
    })
    setNewFeedName('')
    setNewFeedUrl('')
    setNewsError(null)
    fetchNews({ category: 'custom', query: '', feeds: next })
    setNewsCategory('custom')
  }

  const handleRemoveCustomFeed = (urlToRemove: string) => {
    const next = customFeeds.filter((f) => f.url !== urlToRemove)
    setCustomFeeds(next)
    try {
      window.localStorage.setItem(CUSTOM_RSS_STORAGE_KEY, JSON.stringify(next))
    } catch {}
    void saveAdminCustomRssFeeds(next)
  }

  const activeModelId = useCustomModel && customModelId.trim() ? customModelId.trim() : model

  const handleBrainstormAngles = async () => {
    if (selectedNews.length === 0 && !topicPrompt.trim()) {
      setAiError('Select at least 1 news story or enter a topic first.')
      return
    }
    setIsBrainstorming(true)
    setAiError(null)
    try {
      const res = await fetch('/api/generate-blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'angles',
          provider,
          model: activeModelId,
          prompt: topicPrompt,
          selectedNews,
          useWebSearch,
          brief: { audience, contentType },
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to brainstorm angles')
      setAngles(Array.isArray(data.angles) ? data.angles : [])
      setActiveTab('brief')
    } catch (err) {
      setAiError(getErrorMessage(err, 'Failed to brainstorm story angles'))
    } finally {
      setIsBrainstorming(false)
    }
  }

  const applyAngle = (picked: BrainstormedAngle) => {
    setTopicPrompt(`${picked.title}\n\nHook: ${picked.hook}`)
    if (picked.seoKeyword) setSeoKeyword(picked.seoKeyword)
    if (Array.isArray(picked.outline) && picked.outline.length > 0) {
      setOutline(picked.outline.map((b, i) => `${i + 1}. ${b}`).join('\n'))
    }
  }

  const handleGenerateArticle = async () => {
    if (!topicPrompt.trim() && selectedNews.length === 0) {
      setAiError('Please pick at least one news story or describe your topic.')
      return
    }
    setIsGenerating(true)
    setAiError(null)
    try {
      const res = await fetch('/api/generate-blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'article',
          provider,
          model: activeModelId,
          prompt: topicPrompt,
          selectedNews,
          useWebSearch,
          brief: {
            contentType,
            audience,
            tone,
            wordCount,
            seoKeyword,
            outline,
            ctaTarget,
            citeSources,
          },
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to generate post')

      onDraftGenerated({
        title: data.title || '',
        slug: data.slug || '',
        excerpt: data.excerpt || '',
        content: data.content || '',
        coverImagePrompt: data.coverImagePrompt || '',
        autoGenerateCover,
        modelUsed: data.modelUsed || activeModelId,
      })
    } catch (err) {
      setAiError(getErrorMessage(err, 'Failed to generate article'))
    } finally {
      setIsGenerating(false)
    }
  }

  const providerModels = modelsByProvider[provider] || CURATED_AI_MODELS[provider]
  const hasAnyConfiguredProvider = Object.values(configuredProviders).some(Boolean)

  return (
    <div className="rounded-2xl border border-adm-accent/35 bg-adm-surface shadow-lg overflow-hidden">
      {/* Studio Top Bar: Provider, Latest Model Picker & Live Sync */}
      <div className="border-b border-adm-border bg-adm-accent-soft/60 px-4 py-3.5 space-y-3">
        {modelsLoaded && !hasAnyConfiguredProvider && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-adm-warn-border bg-adm-warn-bg px-3 py-2 text-xs text-adm-warn-text"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                No AI provider API key is configured yet. Add an OpenAI, Anthropic, Gemini, or OpenRouter key to generate drafts.
              </span>
            </div>
            <Link
              href="/admin/settings#ai-voice-keys"
              className="font-semibold underline underline-offset-2 shrink-0"
            >
              Open Settings →
            </Link>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-adm-accent text-adm-accent-fg flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-adm-text">
                News-Grounded AI Editorial Studio
              </h4>
              <p className="text-[11px] text-adm-muted">
                Pull live RSS &amp; breaking news, pick your angle, and write with the latest LLMs.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Writer Studio"
            className="p-1.5 rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          {/* Provider */}
          <div className="md:col-span-3">
            <select
              aria-label="AI Provider"
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
              className="adm-input text-xs py-1.5"
            >
              {(['openai', 'anthropic', 'gemini', 'openrouter'] as AiProviderId[]).map((p) => (
                <option key={p} value={p}>
                  {configuredProviders[p] ? '● ' : '○ '}
                  {AI_PROVIDER_LABELS[p]}
                </option>
              ))}
            </select>
          </div>

          {/* Model Dropdown or Custom Model Input */}
          <div className="md:col-span-5 flex gap-1.5">
            {useCustomModel ? (
              <input
                type="text"
                value={customModelId}
                onChange={(e) => setCustomModelId(e.target.value)}
                placeholder="Enter exact model ID (e.g. gpt-5, claude-sonnet-4-6)..."
                className="adm-input text-xs py-1.5 font-mono flex-1"
              />
            ) : (
              <select
                aria-label="AI Model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="adm-input text-xs py-1.5 flex-1"
              >
                {providerModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => syncModels(true)}
              disabled={isSyncingModels}
              title="Sync latest models from your API account"
              className="px-2.5 rounded-lg border border-adm-border bg-adm-surface text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingModels ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Custom Model + Live Web Search Toggles */}
          <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-adm-muted hover:text-adm-text">
              <input
                type="checkbox"
                checked={useCustomModel}
                onChange={(e) => setUseCustomModel(e.target.checked)}
                className="adm-checkbox"
              />
              <span>Custom ID</span>
            </label>
            <label
              className="inline-flex items-center gap-1.5 cursor-pointer text-adm-text font-medium"
              title="Enable provider live web search grounding alongside your RSS articles"
            >
              <input
                type="checkbox"
                checked={useWebSearch}
                onChange={(e) => setUseWebSearch(e.target.checked)}
                className="adm-checkbox"
              />
              <Globe className="w-3.5 h-3.5 text-adm-accent" />
              <span>Live Web Search</span>
            </label>
          </div>
        </div>
      </div>

      {/* Stage Switcher Tabs */}
      <div role="tablist" aria-label="AI Studio steps" className="flex border-b border-adm-border bg-adm-surface-2/50 px-4">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'news'}
          onClick={() => setActiveTab('news')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'news'
              ? 'border-adm-accent text-adm-accent'
              : 'border-transparent text-adm-muted hover:text-adm-text'
          }`}
        >
          <Newspaper className="w-3.5 h-3.5" />
          <span>1. Recent News &amp; RSS Radar</span>
          {selectedNews.length > 0 && (
            <span className="rounded-full bg-adm-accent text-adm-accent-fg px-1.5 py-0.5 text-[10px]">
              {selectedNews.length}
            </span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'brief'}
          onClick={() => setActiveTab('brief')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'brief'
              ? 'border-adm-accent text-adm-accent'
              : 'border-transparent text-adm-muted hover:text-adm-text'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>2. Angle, Outline &amp; Write</span>
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* TAB 1: NEWS & RSS RADAR */}
        {activeTab === 'news' && (
          <div className="space-y-4">
            {/* Search & Timeframe Controls */}
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search live news"
                  value={newsQuery}
                  onChange={(e) => setNewsQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      fetchNews()
                    }
                  }}
                  placeholder="Search live news (e.g. ElevenLabs voice agents, real estate AI, Twilio)..."
                  className="adm-input pl-8 text-xs py-2"
                />
              </div>
              <select
                aria-label="Timeframe"
                value={newsTimeframe}
                onChange={(e) => {
                  const tf = e.target.value as '24h' | '7d' | '30d'
                  setNewsTimeframe(tf)
                  fetchNews({ timeframe: tf })
                }}
                className="adm-input w-auto text-xs py-2"
              >
                <option value="24h">Past 24h</option>
                <option value="7d">Past 7 Days</option>
                <option value="30d">Past 30 Days</option>
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fetchNews()}
                disabled={isLoadingNews}
              >
                {isLoadingNews ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                )}
                Scan News
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setShowRssManager((v) => !v)}
              >
                <Rss className="w-3.5 h-3.5 mr-1.5 text-adm-accent" />
                Custom RSS ({customFeeds.length})
              </Button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All AI & Voice' },
                { id: 'voice-ai', label: 'Voice AI & Telephony' },
                { id: 'llms', label: 'LLMs & Frontier Labs' },
                { id: 'automation', label: 'Sales & Industry Automation' },
                { id: 'tech', label: 'Tech Press & HN' },
                ...(customFeeds.length > 0 ? [{ id: 'custom', label: 'My RSS Feeds' }] : []),
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setNewsCategory(cat.id)
                    setNewsQuery('')
                    fetchNews({ category: cat.id, query: '' })
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    newsCategory === cat.id && !newsQuery
                      ? 'bg-adm-accent text-adm-accent-fg border-adm-accent'
                      : 'bg-adm-surface-2/60 text-adm-muted border-adm-border hover:text-adm-text'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Custom RSS Feed Manager */}
            {showRssManager && (
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-3.5 space-y-3">
                <div className="text-xs font-semibold text-adm-text flex items-center gap-1.5">
                  <Rss className="w-3.5 h-3.5 text-adm-accent" />
                  <span>Add Your Own RSS / Atom Feeds (HTTPS)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newFeedName}
                    onChange={(e) => setNewFeedName(e.target.value)}
                    placeholder="Feed label (e.g. ElevenLabs Blog)"
                    className="adm-input text-xs py-1.5 w-44"
                  />
                  <input
                    type="url"
                    value={newFeedUrl}
                    onChange={(e) => setNewFeedUrl(e.target.value)}
                    placeholder="https://example.com/rss.xml"
                    className="adm-input text-xs py-1.5 flex-1 min-w-[220px]"
                  />
                  <Button type="button" size="sm" onClick={handleAddCustomFeed}>
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Add Feed
                  </Button>
                </div>
                {customFeeds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {customFeeds.map((f) => (
                      <span
                        key={f.url}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-adm-border bg-adm-surface px-2.5 py-1 text-[11px] text-adm-text"
                      >
                        <span className="font-medium">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomFeed(f.url)}
                          aria-label={`Remove ${f.name}`}
                          className="text-adm-muted hover:text-adm-danger-text"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {newsError && <p className="adm-error">{newsError}</p>}

            {/* Live News Cards List */}
            <div className="max-h-[300px] overflow-y-auto custom-scrollbar space-y-2 pr-1">
              {isLoadingNews ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-adm-muted">
                  <Loader2 className="w-4 h-4 animate-spin text-adm-accent" />
                  <span>Fetching latest AI &amp; Voice RSS feeds...</span>
                </div>
              ) : newsItems.length === 0 ? (
                <div className="py-8 text-center text-xs text-adm-muted">
                  No stories loaded yet. Try searching a keyword or scanning a different category.
                </div>
              ) : (
                newsItems.map((item) => {
                  const isSelected = selectedNews.some((s) => s.link === item.link)
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border transition-all flex items-start gap-2 ${
                        isSelected
                          ? 'border-adm-accent bg-adm-accent-soft/60'
                          : 'border-adm-border bg-adm-surface-2/30 hover:bg-adm-surface-2/70'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => toggleNewsSelection(item)}
                        className="flex-1 min-w-0 flex items-start gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-adm-accent rounded-lg"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-adm-accent border-adm-accent text-adm-accent-fg'
                              : 'border-adm-border bg-adm-surface'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </span>
                        <span className="flex-1 min-w-0 space-y-1 block">
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-adm-accent">
                              {item.source}
                            </span>
                            <span className="text-[11px] text-adm-subtle">
                              {formatRelativeDate(item.publishedAt)}
                            </span>
                          </span>
                          <span className="block text-xs font-semibold text-adm-text leading-snug">
                            {item.title}
                          </span>
                          {item.summary && (
                            <span className="block text-[11px] text-adm-muted line-clamp-2 leading-relaxed">
                              {item.summary}
                            </span>
                          )}
                        </span>
                      </button>
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Read source: ${item.title}`}
                        className="p-1.5 rounded-md text-adm-subtle hover:text-adm-text hover:bg-adm-surface transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )
                })
              )}
            </div>

            {newsWarnings.length > 0 && (
              <p className="text-[11px] text-adm-subtle truncate" title={newsWarnings.join(' | ')}>
                Note: {newsWarnings.length} feed(s) timed out or were skipped; showing available feeds.
              </p>
            )}

            {/* Selected News Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-adm-border">
              <div className="text-xs text-adm-muted">
                {selectedNews.length > 0 ? (
                  <span>
                    <strong className="text-adm-text">{selectedNews.length}</strong> news{' '}
                    {selectedNews.length === 1 ? 'story' : 'stories'} selected as source grounding (max 5).
                  </span>
                ) : (
                  <span>Select 1–5 stories above, or jump straight to write a custom topic.</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveTab('brief')}
                >
                  Configure How to Write →
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleBrainstormAngles}
                  disabled={isBrainstorming || (selectedNews.length === 0 && !topicPrompt.trim())}
                >
                  {isBrainstorming ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Pitching 3 Angles...
                    </>
                  ) : (
                    <>
                      <Lightbulb className="w-3.5 h-3.5 mr-1.5" />
                      Suggest 3 Angles from News
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ANGLE, BRIEF & WRITE */}
        {activeTab === 'brief' && (
          <div className="space-y-4">
            {/* Selected News Chips */}
            {selectedNews.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-adm-muted">
                  Grounded In {selectedNews.length} Selected News Source
                  {selectedNews.length > 1 ? 's' : ''}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedNews.map((item) => (
                    <span
                      key={item.link}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-adm-accent/30 bg-adm-accent-soft px-2.5 py-1 text-[11px] text-adm-text max-w-full"
                    >
                      <span className="font-semibold text-adm-accent shrink-0">{item.source}:</span>
                      <span className="truncate max-w-[260px]">{item.title}</span>
                      <button
                        type="button"
                        onClick={() => toggleNewsSelection(item)}
                        aria-label={`Remove ${item.title}`}
                        className="text-adm-muted hover:text-adm-danger-text shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* AI-Suggested Angles (Pick What & How to Write) */}
            {angles.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-adm-muted flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-adm-accent" />
                    Click an Angle to Load into Your Brief
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {angles.map((a, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applyAngle(a)}
                      className="text-left p-3 rounded-xl border border-adm-border bg-adm-surface-2/50 hover:border-adm-accent hover:bg-adm-accent-soft/40 transition-all space-y-1.5"
                    >
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-adm-accent bg-adm-accent-soft px-2 py-0.5 rounded">
                        {a.angle || `Option ${idx + 1}`}
                      </span>
                      <p className="text-xs font-bold text-adm-text leading-snug">{a.title}</p>
                      <p className="text-[11px] text-adm-muted line-clamp-3">{a.hook}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Editorial Controls ("How to Write On It") */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label htmlFor="ai-studio-format" className="text-[11px] font-semibold text-adm-muted">
                  Format &amp; Angle
                </label>
                <select
                  id="ai-studio-format"
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  className="adm-input text-xs py-1.5"
                >
                  <option value="News Breakdown & Industry Impact">News Breakdown &amp; Impact</option>
                  <option value="Practitioner How-To Playbook">How-To Implementation Playbook</option>
                  <option value="Contrarian Thought Leadership">Contrarian Thought Leadership</option>
                  <option value="ROI & Executive Case Brief">ROI &amp; Executive Brief</option>
                  <option value="Technical Architecture Deep-Dive">Technical Architecture Deep-Dive</option>
                  <option value="Platform Comparison & Buyer's Guide">Comparison / Buyer&apos;s Guide</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-studio-audience" className="text-[11px] font-semibold text-adm-muted">
                  Target Reader
                </label>
                <select
                  id="ai-studio-audience"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="adm-input text-xs py-1.5"
                >
                  <option value="Founders & Business Owners">Founders &amp; Business Owners</option>
                  <option value="Real Estate, Solar & Home Service Operators">
                    Real Estate / Solar / Home Services
                  </option>
                  <option value="VP of Sales & Customer Support Leaders">
                    Sales &amp; Support Leaders
                  </option>
                  <option value="AI Engineers & Automation Developers">
                    AI Engineers &amp; Builders
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-studio-tone" className="text-[11px] font-semibold text-adm-muted">
                  Voice &amp; Tone
                </label>
                <select
                  id="ai-studio-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="adm-input text-xs py-1.5"
                >
                  <option value="First-Person AI Voice Engineer (Direct, Practical, Zero Fluff)">
                    First-Person Voice AI Engineer
                  </option>
                  <option value="Crisp Editorial Analyst (Data-Backed & Objective)">
                    Crisp Editorial Analyst
                  </option>
                  <option value="Punchy Executive Briefing (Scannable & Strategic)">
                    Punchy Executive Briefing
                  </option>
                  <option value="Hands-On Technical Tutorial (Concrete Architecture)">
                    Hands-On Technical Tutorial
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-studio-length" className="text-[11px] font-semibold text-adm-muted">
                  Target Length
                </label>
                <select
                  id="ai-studio-length"
                  value={wordCount}
                  onChange={(e) => setWordCount(e.target.value)}
                  className="adm-input text-xs py-1.5"
                >
                  <option value="Quick Read (~700 words)">Quick Read (~700w)</option>
                  <option value="Standard (~1,200 words)">Standard (~1,200w)</option>
                  <option value="Deep Dive (~1,800+ words)">Deep Dive (~1,800w+)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ai-studio-keyword" className="text-[11px] font-semibold text-adm-muted">
                  Primary SEO Keyword (Optional)
                </label>
                <input
                  id="ai-studio-keyword"
                  type="text"
                  value={seoKeyword}
                  onChange={(e) => setSeoKeyword(e.target.value)}
                  placeholder="e.g. AI voice agents for real estate"
                  className="adm-input text-xs py-1.5"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ai-studio-cta" className="text-[11px] font-semibold text-adm-muted">
                  Closing CTA Tie-In
                </label>
                <select
                  id="ai-studio-cta"
                  value={ctaTarget}
                  onChange={(e) =>
                    setCtaTarget(
                      e.target.value as 'playground' | 'use-cases' | 'consultation' | 'none'
                    )
                  }
                  className="adm-input text-xs py-1.5"
                >
                  <option value="playground">Invite to Live Voice Playground (/playground)</option>
                  <option value="use-cases">Link to Dedicated Use Cases (/use-cases)</option>
                  <option value="consultation">Book Architecture Session (/#consultation)</option>
                  <option value="none">No promotional CTA</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="ai-studio-topic" className="text-[11px] font-semibold text-adm-muted">
                What to Write About &amp; Key Takeaway
              </label>
              <textarea
                id="ai-studio-topic"
                value={topicPrompt}
                onChange={(e) => setTopicPrompt(e.target.value)}
                rows={3}
                placeholder="Describe your angle, opinion, or instructions (or click 'Suggest 3 Angles' on your selected news stories)..."
                className="adm-input text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ai-studio-outline" className="text-[11px] font-semibold text-adm-muted">
                Outline / Sections to Cover (Optional)
              </label>
              <textarea
                id="ai-studio-outline"
                value={outline}
                onChange={(e) => setOutline(e.target.value)}
                rows={3}
                placeholder="1. What just happened & why it matters&#10;2. Real latency / cost breakdown&#10;3. Step-by-step rollout checklist"
                className="adm-input text-xs font-mono leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-adm-border">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs text-adm-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={citeSources}
                    onChange={(e) => setCiteSources(e.target.checked)}
                    className="adm-checkbox"
                  />
                  <span>Cite &amp; link selected news sources</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-adm-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoGenerateCover}
                    onChange={(e) => setAutoGenerateCover(e.target.checked)}
                    className="adm-checkbox"
                  />
                  <span>Also auto-generate cover image</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleBrainstormAngles}
                  disabled={isBrainstorming || (selectedNews.length === 0 && !topicPrompt.trim())}
                >
                  {isBrainstorming ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Lightbulb className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Refresh 3 Angles
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleGenerateArticle}
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Writing with {activeModelId}...
                    </>
                  ) : (
                    <>
                      <Bot className="w-4 h-4 mr-2" />
                      Generate Grounded Post
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {aiError && (
          <div
            role="alert"
            className="rounded-lg border border-adm-danger-border bg-adm-danger-bg px-3 py-2 text-xs text-adm-danger-text"
          >
            {aiError}
          </div>
        )}
      </div>
    </div>
  )
}
