'use client'

import React, { useDeferredValue, useRef, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Copy, Edit2, Eye, FolderOpen, Loader2, PlusCircle, RotateCcw, Search, Star, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { AdminViewToggle } from '@/components/admin/AdminCharts'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusBadge,
  AdminStatusFilterTabs,
  AdminStatusToggle,
  type StatusFilterValue,
} from '@/components/admin/AdminStates'
import { useAdminPreferencesSnapshot } from '@/components/admin/AdminPreferencesContext'
import { useAdminToast } from '@/components/admin/AdminToast'
import { sanitizeRichHtml } from '@/lib/sanitizeHtml'
import { isSafeHttpUrl } from '@/lib/url'
import type { PortfolioMetric } from '@/lib/types'
import { SortableItem, PortfolioItem } from './SortableItem'
import {
  deletePortfolioProject,
  duplicatePortfolioProject,
  getPortfolioProject,
  reorderPortfolioProjects,
  setPortfolioProjectStatus,
} from './actions'

export function SortableList({
  initialItems,
  hasFetchError = false,
}: {
  initialItems: PortfolioItem[]
  hasFetchError?: boolean
}) {
  const router = useRouter()
  const [items, setItems] = useState<PortfolioItem[]>(initialItems)
  const [prevInitial, setPrevInitial] = useState<PortfolioItem[]>(initialItems)
  const [isUpdating, setIsUpdating] = useState(false)
  const [previewItem, setPreviewItem] = useState<PortfolioItem | null>(null)
  const [isLoadingPreviewBody, setIsLoadingPreviewBody] = useState(false)
  const previewBodyCacheRef = useRef<Map<string, string>>(new Map())
  const activePreviewIdRef = useRef<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PortfolioItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'visual' | 'list'>('visual')
  const [searchQuery, setSearchQuery] = useState('')
  const deferredSearchQuery = useDeferredValue(searchQuery)
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all')
  const toast = useAdminToast()
  const preferences = useAdminPreferencesSnapshot()

  const handleOpenPreview = async (item: PortfolioItem) => {
    activePreviewIdRef.current = item.id
    if (typeof item.case_study_body === 'string') {
      setIsLoadingPreviewBody(false)
      setPreviewItem(item)
      return
    }
    const cached = previewBodyCacheRef.current.get(item.id)
    if (cached !== undefined) {
      setIsLoadingPreviewBody(false)
      setPreviewItem({ ...item, case_study_body: cached })
      return
    }
    setPreviewItem(item)
    setIsLoadingPreviewBody(true)
    try {
      const full = await getPortfolioProject(item.id)
      const body = full?.case_study_body || ''
      previewBodyCacheRef.current.set(item.id, body)
      if (activePreviewIdRef.current === item.id) {
        setPreviewItem((curr) =>
          curr && curr.id === item.id ? { ...curr, case_study_body: body } : curr
        )
      }
    } finally {
      if (activePreviewIdRef.current === item.id) {
        setIsLoadingPreviewBody(false)
      }
    }
  }

  const handleClosePreview = () => {
    activePreviewIdRef.current = null
    setIsLoadingPreviewBody(false)
    setPreviewItem(null)
  }

  if (prevInitial !== initialItems) {
    setPrevInitial(initialItems)
    setItems(initialItems)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const normalizedQuery = deferredSearchQuery.trim().toLowerCase()
  const isFiltered = normalizedQuery.length > 0 || statusFilter !== 'all'
  const filteredItems = items.filter((item) => {
    const normalizedStatus = (item.status || 'draft').toLowerCase()
    if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false
    if (!normalizedQuery) return true
    return (
      (item.title || '').toLowerCase().includes(normalizedQuery) ||
      (item.industry_tag || '').toLowerCase().includes(normalizedQuery) ||
      (item.short_description || '').toLowerCase().includes(normalizedQuery)
    )
  })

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
      const res = await reorderPortfolioProjects(
        updatedItems.map((i) => ({ id: i.id, display_order: i.display_order }))
      )
      if (res?.error) {
        setItems(previousItems)
        toast.error(res.error)
      } else {
        toast.success('Portfolio order updated')
      }
    } catch {
      setItems(previousItems)
      toast.error('Failed to reorder portfolio projects')
    } finally {
      setIsUpdating(false)
    }
  }

  if (items.length === 0) {
    if (hasFetchError) {
      return (
        <p className="py-6 text-center text-sm text-adm-muted">
          Fix the error above and click Retry to load portfolio projects.
        </p>
      )
    }
    return (
      <AdminEmptyState
        icon={FolderOpen}
        title="No portfolio projects yet"
        description="Add your first AI voice project with a cover image, metrics, and case study."
        action={
          <Button asChild size="sm">
            <Link href="/admin/portfolio/new">
              <PlusCircle className="w-4 h-4 mr-2" />
              Add Project
            </Link>
          </Button>
        }
      />
    )
  }

  const handleCardToggleStatus = async (item: PortfolioItem, nextStatus: 'published' | 'draft') => {
    const res = await setPortfolioProjectStatus(item.id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: nextStatus } : p)))
    toast.success(`"${item.title || 'Project'}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleCardDuplicate = async (item: PortfolioItem) => {
    setDuplicatingId(item.id)
    try {
      const res = await duplicatePortfolioProject(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Duplicated "${item.title || 'Project'}" as Draft`)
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
      const res = await deletePortfolioProject(deleteTarget.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        setItems((prev) => prev.filter((p) => p.id !== deleteTarget.id))
        toast.success(`Deleted "${deleteTarget.title || 'Project'}"`)
        setDeleteTarget(null)
        router.refresh()
      }
    } finally {
      setIsDeleting(false)
    }
  }

  const statusCounts = items.reduce(
    (acc, item) => {
      acc.all += 1
      const st = (item.status || 'draft').toLowerCase()
      if (st === 'published') acc.published += 1
      else if (st === 'archived') acc.archived += 1
      else acc.draft += 1
      return acc
    },
    { all: 0, published: 0, draft: 0, archived: 0 }
  )

  const previewImageUrl = previewItem?.cover_image_url?.trim() || ''
  const hasSafePreviewImage =
    Boolean(previewImageUrl) &&
    (isSafeHttpUrl(previewImageUrl) ||
      (previewImageUrl.startsWith('/') && !previewImageUrl.startsWith('//')))

  return (
    <>
      <div className="mb-5 space-y-2.5">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search portfolio projects"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by title, industry, or description..."
              className="adm-input pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
            <AdminStatusFilterTabs
              value={statusFilter}
              onChange={setStatusFilter}
              counts={statusCounts}
            />
            <AdminViewToggle mode={viewMode} onChange={setViewMode} variant="grid-list" />
          </div>
        </div>
        {viewMode === 'list' && isFiltered && (
          <p className="text-xs text-adm-warn-text px-0.5">
            Clear search and status filters to drag-and-drop reorder projects.
          </p>
        )}
        {viewMode === 'visual' && items.length > 1 && (
          <p className="text-[11px] text-adm-subtle px-0.5">
            Switch to <strong>List</strong> view anytime to drag-and-drop display order.
          </p>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-8 text-center space-y-3">
          <p className="text-sm text-adm-muted">No portfolio projects match your current filter.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset filters
          </Button>
        </div>
      ) : viewMode === 'visual' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const titleLabel = item.title?.trim() || 'Untitled Project'
            const cover = item.cover_image_url?.trim() || ''
            const hasSafeCover =
              Boolean(cover) &&
              (isSafeHttpUrl(cover) || (cover.startsWith('/') && !cover.startsWith('//')))
            const metricsList: PortfolioMetric[] = Array.isArray(item.metrics)
              ? item.metrics.filter((m) => m && (m.value || m.label))
              : []

            return (
              <article
                key={item.id}
                className="group adm-visual-card flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-adm-border bg-adm-surface-2">
                  {hasSafeCover ? (
                    <Image
                      src={cover}
                      alt={titleLabel}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      style={{
                        backgroundImage:
                          'radial-gradient(ellipse 80% 70% at 30% 25%, var(--adm-accent-soft), transparent 72%)',
                      }}
                    >
                      <FolderOpen className="w-9 h-9 text-adm-subtle" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[70%]">
                    {item.industry_tag && (
                      <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        {item.industry_tag}
                      </span>
                    )}
                    {item.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-bold text-black">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="absolute top-3 right-3">
                    <span className="rounded-md bg-black/70 backdrop-blur-md border border-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/90">
                      {item.project_type === 'webrtc'
                        ? item.voice_platform || 'vapi'
                        : item.project_type || 'demo'}
                    </span>
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                    <AdminStatusToggle
                      status={item.status}
                      itemLabel={titleLabel}
                      onToggle={(next) => handleCardToggleStatus(item, next)}
                    />
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(item)}
                      className="inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black/90 transition-colors"
                    >
                      <Eye className="w-3 h-3" />
                      Preview
                    </button>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-1.5">
                    <Link
                      href={`/admin/portfolio/${item.id}`}
                      className="text-base font-semibold text-adm-text group-hover:text-adm-accent transition-colors line-clamp-2 leading-snug"
                    >
                      {titleLabel}
                    </Link>
                    <p className="text-xs text-adm-muted line-clamp-2 leading-relaxed">
                      {item.short_description?.trim() || 'No project summary provided.'}
                    </p>
                  </div>

                  {metricsList.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {metricsList.slice(0, 2).map((m, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-adm-border bg-adm-surface-2/60 px-2.5 py-2"
                        >
                          <p className="text-sm font-bold text-adm-accent adm-num truncate">
                            {m.value || '—'}
                          </p>
                          <p className="text-[10px] text-adm-subtle truncate">{m.label || 'Metric'}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-adm-border">
                    <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
                      <Link href={`/admin/portfolio/${item.id}`}>
                        <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                        Edit Project
                      </Link>
                    </Button>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={duplicatingId === item.id}
                        aria-label={`Duplicate ${titleLabel}`}
                        title="Duplicate as draft"
                        onClick={() => handleCardDuplicate(item)}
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
                        aria-label={`Delete ${titleLabel}`}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className={`space-y-3 ${isUpdating ? 'opacity-60 pointer-events-none' : ''}`}>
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
                <SortableItem
                  key={item.id}
                  id={item.id}
                  item={item}
                  reorderDisabled={isFiltered}
                  onPreview={handleOpenPreview}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Admin Full Portfolio Preview Modal */}
      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) handleClosePreview()
        }}
      >
        {previewItem && (
          <DialogContent
            data-mode={preferences.mode}
            data-accent={preferences.accent}
            data-density={preferences.density}
            className="admin-root w-[calc(100%-2rem)] max-w-3xl max-h-[90vh] flex flex-col bg-adm-surface border border-adm-border rounded-2xl shadow-2xl overflow-hidden text-adm-text"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-adm-border bg-adm-surface-2/60">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                <span className="text-xs font-semibold text-adm-accent uppercase tracking-wider">
                  {previewItem.industry_tag || 'Portfolio Preview'}
                </span>
                <AdminStatusBadge status={previewItem.status} />
                {previewItem.is_featured && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded border border-adm-info-border bg-adm-info-bg text-adm-info-text">
                    Featured
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleClosePreview}
                className="p-1.5 rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors shrink-0"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
              {hasSafePreviewImage ? (
                <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-adm-border bg-adm-surface-2">
                  <Image
                    src={previewImageUrl}
                    alt={previewItem.title || 'Project cover'}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="h-40 rounded-xl bg-adm-surface-2/60 border border-adm-border flex items-center justify-center text-adm-muted text-sm">
                  No Cover Image Uploaded
                </div>
              )}

              <div>
                <DialogTitle className="text-2xl font-bold text-adm-text tracking-tight">
                  {previewItem.title || 'Untitled Project'}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Preview of portfolio project metadata, description, case study, and metrics.
                </DialogDescription>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-xs text-adm-muted">
                  <span>
                    Type:{' '}
                    <strong className="text-adm-text uppercase">
                      {previewItem.project_type || 'WebRTC'}
                    </strong>
                  </span>
                  {previewItem.voice_platform && (
                    <span>
                      Platform:{' '}
                      <strong className="text-adm-text uppercase">
                        {previewItem.voice_platform}
                      </strong>
                    </span>
                  )}
                  {previewItem.media_url && (
                    <span className="truncate max-w-full sm:max-w-xs" title={previewItem.media_url}>
                      Media / ID:{' '}
                      <strong className="text-adm-text">{previewItem.media_url}</strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-adm-muted border-b border-adm-border pb-1.5">
                  <span className="font-semibold uppercase tracking-wider text-adm-text">
                    Complete Description
                  </span>
                  <span className="font-mono">
                    {(previewItem.short_description || '').length.toLocaleString()} / 2,500 characters
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-adm-surface-2/60 border border-adm-border text-sm text-adm-text leading-relaxed whitespace-pre-wrap break-words">
                  {previewItem.short_description || 'No description provided.'}
                </div>
              </div>

              {isLoadingPreviewBody ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-muted flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin text-adm-accent" />
                    Loading Case Study Body...
                  </h3>
                  <div className="p-4 rounded-xl bg-adm-surface-2/60 border border-adm-border space-y-2 animate-pulse">
                    <div className="h-3.5 w-3/4 rounded bg-adm-surface-2" />
                    <div className="h-3.5 w-full rounded bg-adm-surface-2" />
                    <div className="h-3.5 w-2/3 rounded bg-adm-surface-2" />
                  </div>
                </div>
              ) : (
                previewItem.case_study_body &&
                previewItem.case_study_body.trim() && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-muted">
                      Case Study Body
                    </h3>
                    <div
                      className={`p-4 rounded-xl bg-adm-surface-2/60 border border-adm-border prose prose-sm max-w-none text-adm-text ${
                        preferences.mode === 'dark' ? 'prose-invert' : ''
                      }`}
                      dangerouslySetInnerHTML={{
                        __html: sanitizeRichHtml(previewItem.case_study_body),
                      }}
                    />
                  </div>
                )
              )}

              {previewItem.metrics &&
                Array.isArray(previewItem.metrics) &&
                previewItem.metrics.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-muted">
                      Key Metrics
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {previewItem.metrics.map((metric: PortfolioMetric, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 bg-adm-surface-2/60 border border-adm-border rounded-lg"
                        >
                          <div className="text-lg font-bold text-adm-accent">
                            {metric.value || '-'}
                          </div>
                          <div className="text-[11px] text-adm-muted uppercase font-medium">
                            {metric.label || '-'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {previewItem.integrations &&
                Array.isArray(previewItem.integrations) &&
                previewItem.integrations.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-muted">
                      Integrations
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {previewItem.integrations.map((integration: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-adm-surface-2 border border-adm-border text-xs text-adm-text rounded-md"
                        >
                          {integration}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-adm-border bg-adm-surface-2/60">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClosePreview}
              >
                Close Preview
              </Button>
              <Button asChild size="sm">
                <Link href={`/admin/portfolio/${previewItem.id}`}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit Project
                </Link>
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete portfolio project?"
        description={`This will permanently remove "${deleteTarget?.title || 'this project'}" from your portfolio.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}
