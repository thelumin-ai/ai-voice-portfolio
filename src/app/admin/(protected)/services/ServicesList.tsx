'use client'

import React, { useState } from 'react'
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
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Briefcase, Copy, GripVertical, Loader2, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { AdminViewToggle } from '@/components/admin/AdminCharts'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusFilterTabs,
  AdminStatusToggle,
  type StatusFilterValue,
} from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { deleteService, duplicateService, setServiceStatus, updateServiceOrder } from './actions'

export interface ServiceListItem {
  id: string
  title?: string | null
  description?: string | null
  icon_name?: string | null
  link?: string | null
  status?: string | null
  display_order?: number | null
}

function SortableServiceRow({
  item,
  reorderDisabled,
  duplicatingId,
  onToggleStatus,
  onDuplicate,
  onRequestDelete,
}: {
  item: ServiceListItem
  reorderDisabled: boolean
  duplicatingId: string | null
  onToggleStatus: (item: ServiceListItem, nextStatus: 'published' | 'draft') => Promise<void>
  onDuplicate: (item: ServiceListItem) => Promise<void>
  onRequestDelete: (item: ServiceListItem) => void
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

  const titleLabel = item.title?.trim() || 'Untitled Service'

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
            aria-label={`Drag to reorder ${titleLabel}`}
            title={reorderDisabled ? 'Clear filters to reorder' : 'Drag to reorder'}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <div className="w-10 h-10 rounded-lg bg-adm-accent-soft text-adm-accent border border-adm-accent/25 flex items-center justify-center shrink-0">
            <DynamicLucideIcon name={item.icon_name} fallback="Sparkles" className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/services/${item.id}`}
                className="text-sm sm:text-base font-semibold text-adm-text hover:text-adm-accent transition-colors truncate"
              >
                {titleLabel}
              </Link>
              {item.link && (
                <span className="text-xs font-mono text-adm-subtle truncate">{item.link}</span>
              )}
            </div>
            {item.description && (
              <p className="text-xs sm:text-sm text-adm-muted line-clamp-1 mt-0.5">
                {item.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-adm-border pt-3 sm:pt-0 shrink-0">
          <AdminStatusToggle
            status={item.status}
            itemLabel={titleLabel}
            onToggle={(nextStatus) => onToggleStatus(item, nextStatus)}
          />

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={duplicatingId === item.id}
              aria-label={`Duplicate ${titleLabel}`}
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
              <Link href={`/admin/services/${item.id}`} aria-label={`Edit ${titleLabel}`} title="Edit">
                <Pencil className="w-4 h-4" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Delete ${titleLabel}`}
              title="Delete"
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

export function ServicesList({
  initialItems,
  hasFetchError = false,
}: {
  initialItems: ServiceListItem[]
  hasFetchError?: boolean
}) {
  const router = useRouter()
  const toast = useAdminToast()
  const [items, setItems] = useState<ServiceListItem[]>(initialItems)
  const [prevInitial, setPrevInitial] = useState<ServiceListItem[]>(initialItems)
  const [isUpdating, setIsUpdating] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all')
  const [viewMode, setViewMode] = useState<'visual' | 'list'>('visual')
  const [deleteTarget, setDeleteTarget] = useState<ServiceListItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)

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

  const query = searchQuery.trim().toLowerCase()
  const isFiltered = query.length > 0 || statusFilter !== 'all'
  const filteredItems = items.filter((item) => {
    const normalizedStatus = (item.status || 'draft').toLowerCase()
    if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false
    if (!query) return true
    return (
      (item.title || '').toLowerCase().includes(query) ||
      (item.description || '').toLowerCase().includes(query)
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
      const res = await updateServiceOrder(
        updatedItems.map((i) => ({ id: i.id, display_order: i.display_order ?? 0 }))
      )
      if (res?.error) {
        setItems(previousItems)
        toast.error(res.error)
      } else {
        toast.success('Service order updated')
      }
    } catch {
      setItems(previousItems)
      toast.error('Failed to reorder services')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const res = await deleteService(deleteTarget.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        setItems((prev) => prev.filter((s) => s.id !== deleteTarget.id))
        toast.success(`Deleted "${deleteTarget.title || 'Service'}"`)
        setDeleteTarget(null)
        router.refresh()
      }
    } catch {
      toast.error('Failed to delete service')
    } finally {
      setIsDeleting(false)
    }
  }

  if (items.length === 0) {
    if (hasFetchError) {
      return (
        <p className="py-6 text-center text-sm text-adm-muted">
          Fix the error above and click Retry to load services.
        </p>
      )
    }
    return (
      <AdminEmptyState
        icon={Briefcase}
        title="No services in database yet"
        description="Click Seed Defaults above to load the 7 homepage services for editing, or add a custom service."
        action={
          <Button asChild size="sm">
            <Link href="/admin/services/new">
              <Plus className="w-4 h-4 mr-2" />
              Add Service
            </Link>
          </Button>
        }
      />
    )
  }

  const handleToggleStatus = async (item: ServiceListItem, nextStatus: 'published' | 'draft') => {
    const res = await setServiceStatus(item.id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setItems((prev) => prev.map((s) => (s.id === item.id ? { ...s, status: nextStatus } : s)))
    toast.success(`"${item.title || 'Service'}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleDuplicate = async (item: ServiceListItem) => {
    setDuplicatingId(item.id)
    try {
      const res = await duplicateService(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        if (res.data) {
          setItems((prev) => [...prev, res.data as ServiceListItem])
        }
        toast.success(`Duplicated "${item.title || 'Service'}" as Draft`)
        router.refresh()
      }
    } finally {
      setDuplicatingId(null)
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

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search services"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services by title or description..."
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
          <p className="text-xs text-adm-warn-text">
            Clear search and status filters to drag-and-drop reorder services.
          </p>
        )}
        {viewMode === 'visual' && items.length > 1 && (
          <p className="text-[11px] text-adm-subtle">
            Switch to <strong>List</strong> view anytime to drag-and-drop service order.
          </p>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-8 text-center space-y-3">
          <p className="text-sm text-adm-muted">No services match your current filter.</p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item, idx) => {
            const palette = ['#3b82f6', '#8b5cf6', '#10b981', '#06b6d4', '#f59e0b', '#ec4899', '#6366f1']
            const cardAccent = palette[idx % palette.length]
            const titleLabel = item.title?.trim() || 'Untitled Service'
            return (
              <article
                key={item.id}
                className="group adm-visual-card p-5 flex flex-col justify-between gap-4"
              >
                <div
                  className="absolute inset-x-0 top-0 h-[3px]"
                  style={{ backgroundColor: cardAccent }}
                />
                <div
                  className="pointer-events-none absolute -top-12 -right-12 w-28 h-28 rounded-full opacity-15 blur-2xl group-hover:opacity-30 transition-opacity"
                  style={{ backgroundColor: cardAccent }}
                  aria-hidden="true"
                />

                <div className="relative space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0"
                      style={{
                        backgroundColor: `${cardAccent}1f`,
                        borderColor: `${cardAccent}40`,
                        color: cardAccent,
                      }}
                    >
                      <DynamicLucideIcon name={item.icon_name} fallback="Sparkles" className="w-5 h-5" />
                    </div>
                    <AdminStatusToggle
                      status={item.status}
                      itemLabel={titleLabel}
                      onToggle={(next) => handleToggleStatus(item, next)}
                    />
                  </div>

                  <div>
                    <Link
                      href={`/admin/services/${item.id}`}
                      className="text-base font-semibold text-adm-text group-hover:text-adm-accent transition-colors line-clamp-1"
                    >
                      {titleLabel}
                    </Link>
                    <p className="text-xs text-adm-muted line-clamp-3 mt-1.5 leading-relaxed">
                      {item.description?.trim() || 'No description provided.'}
                    </p>
                  </div>

                  {item.link && (
                    <span className="inline-block rounded-md border border-adm-border bg-adm-surface-2/80 px-2 py-0.5 text-[11px] font-mono text-adm-subtle truncate max-w-full">
                      {item.link}
                    </span>
                  )}
                </div>

                <div className="relative flex items-center justify-between gap-2 pt-3 border-t border-adm-border">
                  <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
                    <Link href={`/admin/services/${item.id}`}>
                      <Pencil className="h-3.5 w-3.5 mr-1.5" />
                      Edit Service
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
                      aria-label={`Delete ${titleLabel}`}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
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
                <SortableServiceRow
                  key={item.id}
                  item={item}
                  reorderDisabled={isFiltered}
                  duplicatingId={duplicatingId}
                  onToggleStatus={handleToggleStatus}
                  onDuplicate={handleDuplicate}
                  onRequestDelete={(target) => setDeleteTarget(target)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete service?"
        description={`This will permanently remove "${deleteTarget?.title || 'this service'}" from your services list.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
