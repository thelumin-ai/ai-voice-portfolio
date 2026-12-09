'use client'

import React, { useMemo, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUpDown,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileEdit,
  GripVertical,
  Layers,
  LayoutGrid,
  Loader2,
  Mic,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { useAdminPreferencesSnapshot } from '@/components/admin/AdminPreferencesContext'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusBadge,
  AdminStatusFilterTabs,
  AdminStatusToggle,
  type StatusFilterValue,
} from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { isSafeHttpUrl } from '@/lib/url'
import {
  deleteUseCase,
  duplicateUseCase,
  setUseCaseStatus,
  updateUseCaseOrder,
} from './actions'

export interface UseCaseListItem {
  id: string
  industry_slug?: string | null
  name?: string | null
  headline?: string | null
  subhead?: string | null
  problem?: string | null
  features?: string[] | null
  flow?: Array<{ step?: string; desc?: string }> | null
  results?: Array<{ stat?: string; label?: string }> | null
  cover_image_url?: string | null
  icon_name?: string | null
  voice_agent_url?: string | null
  status?: string | null
  display_order?: number | null
}

const INDUSTRY_ACCENTS = ['#3b82f6', '#8b5cf6', '#10b981', '#06b6d4', '#f59e0b', '#ec4899', '#6366f1']

function hasSafeImage(url?: string | null): boolean {
  const trimmed = (url || '').trim()
  return Boolean(trimmed) && (isSafeHttpUrl(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//')))
}

function SortableUseCaseRow({
  item,
  reorderDisabled,
  duplicatingId,
  onToggleStatus,
  onDuplicate,
  onPreview,
  onRequestDelete,
}: {
  item: UseCaseListItem
  reorderDisabled: boolean
  duplicatingId: string | null
  onToggleStatus: (item: UseCaseListItem, nextStatus: 'published' | 'draft') => Promise<void>
  onDuplicate: (item: UseCaseListItem) => Promise<void>
  onPreview: (item: UseCaseListItem) => void
  onRequestDelete: (item: UseCaseListItem) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: reorderDisabled })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.65 : 1,
  }

  const nameLabel = item.name?.trim() || 'Untitled Use Case'
  const slugLabel = item.industry_slug?.trim() || ''

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 transition-all ${
        isDragging
          ? 'ring-2 ring-adm-accent shadow-xl bg-adm-surface'
          : 'hover:border-adm-accent/40 hover:bg-adm-surface-2/80'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <button
            type="button"
            disabled={reorderDisabled}
            className={`p-2 rounded-lg shrink-0 transition-colors touch-none ${
              reorderDisabled
                ? 'text-adm-subtle opacity-40 cursor-not-allowed'
                : 'cursor-grab text-adm-muted hover:text-adm-text hover:bg-adm-surface active:cursor-grabbing'
            }`}
            {...(reorderDisabled ? {} : attributes)}
            {...(reorderDisabled ? {} : listeners)}
            aria-label={`Drag to reorder ${nameLabel}`}
            title={reorderDisabled ? 'Clear filters to reorder' : 'Drag to reorder'}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <div className="w-10 h-10 rounded-lg bg-adm-accent-soft border border-adm-accent/25 flex items-center justify-center text-adm-accent shrink-0">
            <DynamicLucideIcon name={item.icon_name} fallback="Layers" className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/use-cases/${item.id}`}
                className="text-sm sm:text-base font-semibold text-adm-text hover:text-adm-accent transition-colors truncate"
              >
                {nameLabel}
              </Link>
              {slugLabel && (
                <span className="text-xs font-mono text-adm-subtle truncate">
                  /use-cases/{slugLabel}
                </span>
              )}
              {item.voice_agent_url?.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                  <Mic className="w-2.5 h-2.5" />
                  Voice Demo
                </span>
              )}
            </div>
            {item.headline && (
              <p className="text-xs sm:text-sm text-adm-muted line-clamp-1 mt-0.5">
                {item.headline}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 border-t sm:border-t-0 border-adm-border pt-3 sm:pt-0 shrink-0">
          <AdminStatusToggle
            status={item.status}
            itemLabel={nameLabel}
            onToggle={(nextStatus) => onToggleStatus(item, nextStatus)}
          />

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Preview ${nameLabel}`}
              title="Quick preview"
              onClick={() => onPreview(item)}
            >
              <Eye className="w-4 h-4" />
            </Button>
            {slugLabel && item.status === 'published' && (
              <Button variant="outline" size="icon" asChild>
                <a
                  href={`/use-cases/${slugLabel}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${nameLabel} page`}
                  title="Open live use case page"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={duplicatingId === item.id}
              aria-label={`Duplicate ${nameLabel}`}
              title="Duplicate as draft"
              onClick={() => onDuplicate(item)}
            >
              {duplicatingId === item.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
            <Button variant="outline" size="icon" asChild>
              <Link href={`/admin/use-cases/${item.id}`} aria-label={`Edit ${nameLabel}`}>
                <Pencil className="w-4 h-4" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Delete ${nameLabel}`}
              onClick={() => onRequestDelete(item)}
              className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function UseCasesList({
  initialItems,
  hasFetchError = false,
}: {
  initialItems: UseCaseListItem[]
  hasFetchError?: boolean
}) {
  const router = useRouter()
  const toast = useAdminToast()
  const preferences = useAdminPreferencesSnapshot()

  const [items, setItems] = useState<UseCaseListItem[]>(initialItems)
  const [prevInitial, setPrevInitial] = useState<UseCaseListItem[]>(initialItems)
  const [isUpdating, setIsUpdating] = useState(false)
  const [viewMode, setViewMode] = useState<'cards' | 'reorder'>('cards')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all')
  const [voiceOnly, setVoiceOnly] = useState(false)
  const [previewItem, setPreviewItem] = useState<UseCaseListItem | null>(null)
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<UseCaseListItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  if (prevInitial !== initialItems) {
    setPrevInitial(initialItems)
    setItems(initialItems)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const summary = useMemo(() => {
    let published = 0
    let draft = 0
    let archived = 0
    let withVoice = 0
    for (const item of items) {
      const st = (item.status || 'draft').toLowerCase()
      if (st === 'published') published += 1
      else if (st === 'archived') archived += 1
      else draft += 1
      if (item.voice_agent_url?.trim()) withVoice += 1
    }
    return { total: items.length, published, draft, archived, withVoice }
  }, [items])

  const query = searchQuery.trim().toLowerCase()
  const isFiltered = query.length > 0 || statusFilter !== 'all' || voiceOnly
  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        const normalizedStatus = (item.status || 'draft').toLowerCase()
        if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false
        if (voiceOnly && !item.voice_agent_url?.trim()) return false
        if (!query) return true
        return (
          (item.name || '').toLowerCase().includes(query) ||
          (item.industry_slug || '').toLowerCase().includes(query) ||
          (item.headline || '').toLowerCase().includes(query) ||
          (item.subhead || '').toLowerCase().includes(query)
        )
      }),
    [items, statusFilter, voiceOnly, query]
  )

  async function handleDragEnd(event: DragEndEvent) {
    if (isFiltered) return
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((item) => item.id === active.id)
    const newIndex = items.findIndex((item) => item.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const previousItems = items
    const updatedItems = arrayMove(items, oldIndex, newIndex).map((item, index) => ({
      ...item,
      display_order: index,
    }))

    setItems(updatedItems)
    setIsUpdating(true)

    try {
      const res = await updateUseCaseOrder(
        updatedItems.map((i) => ({ id: i.id, display_order: i.display_order ?? 0 }))
      )
      if (res?.error) {
        setItems(previousItems)
        toast.error(res.error)
      } else {
        toast.success('Use case order updated')
      }
    } catch {
      setItems(previousItems)
      toast.error('Failed to reorder use cases')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleToggleStatus = async (item: UseCaseListItem, nextStatus: 'published' | 'draft') => {
    const res = await setUseCaseStatus(item.id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setItems((prev) => prev.map((u) => (u.id === item.id ? { ...u, status: nextStatus } : u)))
    toast.success(`"${item.name || 'Use Case'}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleDuplicate = async (item: UseCaseListItem) => {
    setDuplicatingId(item.id)
    try {
      const res = await duplicateUseCase(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        if (res.data) {
          setItems((prev) => [...prev, res.data as UseCaseListItem])
        }
        toast.success(`Duplicated "${item.name || 'Use Case'}" as Draft`)
        router.refresh()
      }
    } finally {
      setDuplicatingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const res = await deleteUseCase(deleteTarget.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        setItems((prev) => prev.filter((u) => u.id !== deleteTarget.id))
        toast.success(`Deleted "${deleteTarget.name || 'Use Case'}"`)
        setDeleteTarget(null)
        router.refresh()
      }
    } catch {
      toast.error('Failed to delete use case')
    } finally {
      setIsDeleting(false)
    }
  }

  if (items.length === 0) {
    if (hasFetchError) {
      return (
        <div className="adm-surface adm-card-pad text-center text-sm text-adm-muted">
          Fix the error above and click Retry to load use cases.
        </div>
      )
    }
    return (
      <div className="adm-surface adm-card-pad">
        <AdminEmptyState
          icon={Layers}
          title="No use cases in database yet"
          description="Click Sync All 12 Defaults above to load the full set of dedicated industry & capability landing pages."
          action={
            <Button asChild size="sm">
              <Link href="/admin/use-cases/new">
                <Plus className="w-4 h-4 mr-2" />
                Add Use Case
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Executive Industry Pages Pulse Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('all')
            setVoiceOnly(false)
          }}
          className={`adm-visual-card p-4 text-left ${
            statusFilter === 'all' && !voiceOnly ? 'ring-1 ring-adm-accent/40 border-adm-accent/50' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs text-adm-muted">
            <span>Industry Pages</span>
            <Layers className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-adm-text adm-num mt-1.5">{summary.total}</p>
          <p className="text-[11px] text-adm-subtle mt-0.5">Dedicated SEO landing pages</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter((prev) => (prev === 'published' ? 'all' : 'published'))
            setVoiceOnly(false)
          }}
          className={`adm-visual-card p-4 text-left ${
            statusFilter === 'published' && !voiceOnly ? 'ring-1 ring-emerald-500/40 border-emerald-500/50' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs text-adm-muted">
            <span>Published Live</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-adm-text adm-num mt-1.5">{summary.published}</p>
          <p className="text-[11px] text-adm-subtle mt-0.5">Indexed on /use-cases</p>
        </button>

        <button
          type="button"
          onClick={() => setVoiceOnly((prev) => !prev)}
          className={`adm-visual-card p-4 text-left ${
            voiceOnly ? 'ring-1 ring-violet-500/40 border-violet-500/50' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs text-adm-muted">
            <span>Live Voice Demo</span>
            <Mic className="w-4 h-4 text-violet-400" />
          </div>
          <p className="text-2xl font-bold text-adm-text adm-num mt-1.5">{summary.withVoice}</p>
          <p className="text-[11px] text-adm-subtle mt-0.5">
            {voiceOnly ? 'Filtering voice-enabled' : 'Click to filter voice-enabled'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter((prev) => (prev === 'draft' ? 'all' : 'draft'))
            setVoiceOnly(false)
          }}
          className={`adm-visual-card p-4 text-left ${
            statusFilter === 'draft' && !voiceOnly ? 'ring-1 ring-amber-500/40 border-amber-500/50' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs text-adm-muted">
            <span>Drafts</span>
            <FileEdit className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-adm-text adm-num mt-1.5">{summary.draft}</p>
          <p className="text-[11px] text-adm-subtle mt-0.5">Ready to review or publish</p>
        </button>
      </div>

      {/* Friendly Toolbar */}
      <div className="adm-surface p-3.5 space-y-2.5">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search industry use cases"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search industries, slugs, headlines, or pitches..."
              className="adm-input pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
            <AdminStatusFilterTabs
              value={statusFilter}
              onChange={setStatusFilter}
              counts={{
                all: summary.total,
                published: summary.published,
                draft: summary.draft,
                archived: summary.archived,
              }}
            />

            <div
              role="group"
              aria-label="Switch use cases layout"
              className="inline-flex items-center rounded-xl border border-adm-border bg-adm-surface-2/80 p-1 shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-pressed={viewMode === 'cards'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'cards'
                    ? 'bg-adm-surface text-adm-text shadow-sm ring-1 ring-adm-border'
                    : 'text-adm-muted hover:text-adm-text'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('reorder')}
                aria-pressed={viewMode === 'reorder'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'reorder'
                    ? 'bg-adm-surface text-adm-text shadow-sm ring-1 ring-adm-border'
                    : 'text-adm-muted hover:text-adm-text'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>Reorder</span>
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'reorder' && isFiltered && (
          <p className="text-xs text-adm-warn-text">
            Clear search and status filters to drag-and-drop reorder use cases.
          </p>
        )}
      </div>

      {/* Empty Filter Result */}
      {filteredItems.length === 0 ? (
        <div className="adm-surface p-10 text-center space-y-3">
          <p className="text-sm text-adm-muted">No industry use cases match your current filter.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
              setVoiceOnly(false)
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset filters
          </Button>
        </div>
      ) : viewMode === 'cards' ? (
        /* Visual Industry Showcase Card Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item, idx) => {
            const accent = INDUSTRY_ACCENTS[idx % INDUSTRY_ACCENTS.length]
            const nameLabel = item.name?.trim() || 'Untitled Industry'
            const slugLabel = item.industry_slug?.trim() || ''
            const hasCover = hasSafeImage(item.cover_image_url)
            const hasVoice = Boolean(item.voice_agent_url?.trim())
            const featuresList = Array.isArray(item.features) ? item.features.filter(Boolean) : []
            const flowList = Array.isArray(item.flow) ? item.flow.filter((f) => f?.step || f?.desc) : []
            const resultsList = Array.isArray(item.results)
              ? item.results.filter((r) => r?.stat || r?.label)
              : []

            return (
              <article
                key={item.id}
                className="group adm-visual-card flex flex-col overflow-hidden"
              >
                {/* 16:9 Visual Industry Header Banner */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-adm-border bg-adm-surface-2">
                  {hasCover ? (
                    <Image
                      src={item.cover_image_url!.trim()}
                      alt={nameLabel}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      style={{
                        backgroundImage: `radial-gradient(ellipse 85% 85% at 20% 15%, ${accent}38, transparent 70%), radial-gradient(ellipse 70% 70% at 90% 90%, ${accent}22, transparent 70%)`,
                      }}
                    >
                      <div
                        className="w-14 h-14 rounded-2xl border flex items-center justify-center shadow-lg"
                        style={{
                          backgroundColor: `${accent}24`,
                          borderColor: `${accent}48`,
                          color: accent,
                        }}
                      >
                        <DynamicLucideIcon name={item.icon_name} fallback="Layers" className="w-7 h-7" />
                      </div>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15" />

                  {/* Top Row: Industry Pill + Status Toggle */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white max-w-[58%]">
                      <DynamicLucideIcon name={item.icon_name} fallback="Layers" className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{nameLabel}</span>
                    </span>
                    <AdminStatusToggle
                      status={item.status}
                      itemLabel={nameLabel}
                      onToggle={(next) => handleToggleStatus(item, next)}
                    />
                  </div>

                  {/* Bottom Row: Voice Demo Indicator + Quick Preview */}
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                    {hasVoice ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 text-black px-2.5 py-0.5 text-[10px] font-bold">
                        <Mic className="w-3 h-3" />
                        Live Voice Demo
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-white/80 truncate">
                        /use-cases/{slugLabel || 'slug'}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black/90 transition-colors shrink-0"
                    >
                      <Eye className="w-3 h-3" />
                      Preview
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-1.5">
                    <Link
                      href={`/admin/use-cases/${item.id}`}
                      className="text-base font-semibold text-adm-text group-hover:text-adm-accent transition-colors line-clamp-2 leading-snug"
                    >
                      {item.headline?.trim() || nameLabel}
                    </Link>
                    <p className="text-xs text-adm-muted line-clamp-2 leading-relaxed">
                      {item.subhead?.trim() || item.problem?.trim() || 'Add a compelling subhead and problem breakdown.'}
                    </p>
                  </div>

                  {/* Top 2 Expected ROI Outcomes */}
                  {resultsList.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {resultsList.slice(0, 2).map((res, rIdx) => (
                        <div
                          key={rIdx}
                          className="rounded-xl border border-adm-border bg-adm-surface-2/60 px-2.5 py-2"
                        >
                          <p
                            className="text-sm font-bold adm-num truncate"
                            style={{ color: accent }}
                          >
                            {res.stat || '—'}
                          </p>
                          <p className="text-[10px] text-adm-subtle truncate">
                            {res.label || 'Outcome'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Page Completeness Micro-Pills + Actions */}
                  <div className="space-y-3 pt-2.5 border-t border-adm-border">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-adm-subtle adm-num">
                      <span className="rounded-md border border-adm-border bg-adm-surface-2/70 px-2 py-0.5">
                        {featuresList.length} feature{featuresList.length === 1 ? '' : 's'}
                      </span>
                      <span className="rounded-md border border-adm-border bg-adm-surface-2/70 px-2 py-0.5">
                        {flowList.length} flow step{flowList.length === 1 ? '' : 's'}
                      </span>
                      <span className="rounded-md border border-adm-border bg-adm-surface-2/70 px-2 py-0.5">
                        {resultsList.length} stat{resultsList.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
                        <Link href={`/admin/use-cases/${item.id}`}>
                          <Pencil className="h-3.5 w-3.5 mr-1.5" />
                          Edit Page
                        </Link>
                      </Button>

                      <div className="flex items-center gap-1">
                        {slugLabel && item.status === 'published' && (
                          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                            <a
                              href={`/use-cases/${slugLabel}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open live ${nameLabel} page`}
                              title="Open live page"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={duplicatingId === item.id}
                          aria-label={`Duplicate ${nameLabel}`}
                          title="Duplicate as draft"
                          onClick={() => handleDuplicate(item)}
                        >
                          {duplicatingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                          aria-label={`Delete ${nameLabel}`}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        /* Drag-to-Reorder Mode */
        <div
          className={`adm-surface adm-card-pad space-y-3 ${
            isUpdating ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredItems.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              {filteredItems.map((item) => (
                <SortableUseCaseRow
                  key={item.id}
                  item={item}
                  reorderDisabled={isFiltered}
                  duplicatingId={duplicatingId}
                  onToggleStatus={handleToggleStatus}
                  onDuplicate={handleDuplicate}
                  onPreview={(target) => setPreviewItem(target)}
                  onRequestDelete={(target) => setDeleteTarget(target)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Rich Industry Quick-Preview Modal */}
      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null)
        }}
      >
        {previewItem && (
          <DialogContent
            data-mode={preferences.mode}
            data-accent={preferences.accent}
            data-density={preferences.density}
            className="admin-root w-[calc(100%-2rem)] max-w-2xl max-h-[90vh] flex flex-col bg-adm-surface border border-adm-border rounded-2xl p-0 overflow-hidden text-adm-text shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-adm-border bg-adm-surface-2/60">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-adm-accent-soft text-adm-accent flex items-center justify-center shrink-0">
                  <DynamicLucideIcon name={previewItem.icon_name} fallback="Layers" className="w-4 h-4" />
                </div>
                <span className="text-sm font-bold text-adm-text truncate">
                  {previewItem.name || 'Industry Preview'}
                </span>
                <AdminStatusBadge status={previewItem.status} />
                {previewItem.voice_agent_url?.trim() && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                    <Mic className="w-3 h-3" />
                    Voice Agent Linked
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">
              {hasSafeImage(previewItem.cover_image_url) && (
                <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-adm-border">
                  <Image
                    src={previewItem.cover_image_url!.trim()}
                    alt={previewItem.name || 'Cover'}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              )}

              <div>
                <DialogTitle className="text-xl font-bold text-adm-text leading-snug">
                  {previewItem.headline || previewItem.name}
                </DialogTitle>
                <DialogDescription className="text-sm text-adm-muted mt-1.5 leading-relaxed">
                  {previewItem.subhead || 'No subhead added yet.'}
                </DialogDescription>
                {previewItem.industry_slug && (
                  <p className="text-xs font-mono text-adm-subtle mt-2">
                    Route: /use-cases/{previewItem.industry_slug}
                  </p>
                )}
              </div>

              {previewItem.problem && (
                <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-4 space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                    The Industry Problem
                  </h4>
                  <p className="text-sm text-adm-text leading-relaxed">{previewItem.problem}</p>
                </div>
              )}

              {Array.isArray(previewItem.results) && previewItem.results.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-adm-accent" />
                    Expected Outcomes
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {previewItem.results.map((r, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-adm-border bg-adm-surface-2/60 p-3"
                      >
                        <p className="text-lg font-bold text-adm-accent adm-num">{r.stat || '—'}</p>
                        <p className="text-xs text-adm-muted">{r.label || 'Metric'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(previewItem.features) && previewItem.features.filter(Boolean).length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-adm-accent" />
                    Key Capabilities
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {previewItem.features.filter(Boolean).map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 rounded-lg border border-adm-border bg-adm-surface-2/40 px-3 py-2 text-xs text-adm-text"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(previewItem.flow) && previewItem.flow.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                    Conversation Flow
                  </h4>
                  <ol className="space-y-2">
                    {previewItem.flow.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 rounded-xl border border-adm-border bg-adm-surface-2/40 p-3"
                      >
                        <span className="w-6 h-6 rounded-full bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center shrink-0 adm-num">
                          {i + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-adm-text">{step.step}</p>
                          <p className="text-xs text-adm-muted mt-0.5">{step.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-adm-border bg-adm-surface-2/60">
              <Button variant="outline" size="sm" onClick={() => setPreviewItem(null)}>
                Close
              </Button>
              <div className="flex items-center gap-2">
                {previewItem.industry_slug && previewItem.status === 'published' && (
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={`/use-cases/${previewItem.industry_slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                      Open Live Page
                    </a>
                  </Button>
                )}
                <Button size="sm" asChild>
                  <Link href={`/admin/use-cases/${previewItem.id}`}>
                    <Pencil className="w-3.5 h-3.5 mr-1.5" />
                    Edit Use Case
                  </Link>
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete use case?"
        description={`This will remove "${deleteTarget?.name || 'this use case'}" from the database.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
