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
import { Briefcase, GripVertical, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusBadge,
} from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { deleteService, updateServiceOrder } from './actions'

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
  onRequestDelete,
}: {
  item: ServiceListItem
  reorderDisabled: boolean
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
          <AdminStatusBadge status={item.status} />

          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon" asChild>
              <Link href={`/admin/services/${item.id}`} aria-label={`Edit ${titleLabel}`}>
                <Pencil className="w-4 h-4" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Delete ${titleLabel}`}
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
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all')
  const [deleteTarget, setDeleteTarget] = useState<ServiceListItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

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

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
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
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'published' | 'draft' | 'archived')
            }
            aria-label="Filter services by status"
            className="adm-input sm:w-48 shrink-0"
          >
            <option value="all">All Statuses ({items.length})</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        {isFiltered && (
          <p className="text-xs text-adm-warn-text">
            Clear search and status filters to drag-and-drop reorder services.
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
