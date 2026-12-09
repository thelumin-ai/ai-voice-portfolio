'use client'

import React, { useState } from 'react'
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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import Link from 'next/link'
import { PlusCircle, RotateCcw, Search, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminEmptyState } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'

export interface SortableRecord {
  id: string
  status?: string | null
  display_order?: number | null
}

interface AdminSortableListProps<T extends SortableRecord> {
  initialItems: T[]
  hasFetchError?: boolean
  entityPlural: string
  searchPlaceholder: string
  emptyIcon: LucideIcon
  emptyTitle: string
  emptyDescription: string
  createHref: string
  createLabel: string
  orderSuccessMessage: string
  matchesSearch: (item: T, normalizedQuery: string) => boolean
  onReorder: (
    items: Array<{ id: string; display_order: number }>
  ) => Promise<{ error?: string } | void>
  renderItem: (item: T, index: number, reorderDisabled: boolean) => React.ReactNode
}

export function AdminSortableList<T extends SortableRecord>({
  initialItems,
  hasFetchError = false,
  entityPlural,
  searchPlaceholder,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  createHref,
  createLabel,
  orderSuccessMessage,
  matchesSearch,
  onReorder,
  renderItem,
}: AdminSortableListProps<T>) {
  const [items, setItems] = useState(initialItems)
  const [prevInitial, setPrevInitial] = useState(initialItems)
  const [isUpdating, setIsUpdating] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>(
    'all'
  )
  const toast = useAdminToast()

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
    return matchesSearch(item, query)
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
      const res = await onReorder(
        updatedItems.map((i) => ({ id: i.id, display_order: i.display_order ?? 0 }))
      )
      if (res && 'error' in res && res.error) {
        setItems(previousItems)
        toast.error(res.error)
      } else {
        toast.success(orderSuccessMessage)
      }
    } catch {
      setItems(previousItems)
      toast.error('Failed to update order')
    } finally {
      setIsUpdating(false)
    }
  }

  if (items.length === 0) {
    if (hasFetchError) {
      return (
        <p className="py-6 text-center text-sm text-adm-muted">
          Fix the error above and click Retry to load {entityPlural}.
        </p>
      )
    }
    return (
      <AdminEmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Button asChild size="sm">
            <Link href={createHref}>
              <PlusCircle className="w-4 h-4 mr-2" />
              {createLabel}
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
              aria-label={`Search ${entityPlural}`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="adm-input pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'published' | 'draft' | 'archived')
            }
            aria-label={`Filter ${entityPlural} by status`}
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
            Clear search and status filters to drag-and-drop reorder {entityPlural}.
          </p>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-8 text-center space-y-3">
          <p className="text-sm text-adm-muted">No {entityPlural} match your current filter.</p>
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
              {filteredItems.map((item, idx) => renderItem(item, idx, isFiltered))}
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  )
}
