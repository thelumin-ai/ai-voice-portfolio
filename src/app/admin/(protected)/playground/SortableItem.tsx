'use client'

import React, { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Copy, Edit, GripVertical, Loader2, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { PlaygroundIcon } from '@/components/PlaygroundIcon'
import { AdminConfirmDialog, AdminStatusToggle } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { deletePlaygroundApp, duplicatePlaygroundApp, setPlaygroundAppStatus } from './actions'

export interface PlaygroundItem {
  id: string
  title?: string | null
  description?: string | null
  category?: string | null
  icon_name?: string | null
  status?: string | null
  display_order?: number | null
}

export function SortableItem({
  id,
  item,
  reorderDisabled = false,
}: {
  id: string
  item: PlaygroundItem
  reorderDisabled?: boolean
}) {
  const router = useRouter()
  const toast = useAdminToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDuplicating, setIsDuplicating] = useState(false)
  const [status, setStatus] = useState(item.status)
  const [prevStatus, setPrevStatus] = useState(item.status)
  if (prevStatus !== item.status) {
    setPrevStatus(item.status)
    setStatus(item.status)
  }

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: reorderDisabled })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.6 : 1,
  }

  const displayTitle = item.title?.trim() || 'Untitled Demo'

  const handleToggleStatus = async (nextStatus: 'published' | 'draft') => {
    const res = await setPlaygroundAppStatus(id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setStatus(nextStatus)
    toast.success(`"${displayTitle}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleDuplicate = async () => {
    setIsDuplicating(true)
    try {
      const res = await duplicatePlaygroundApp(id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Duplicated "${displayTitle}" as Draft`)
        router.refresh()
      }
    } finally {
      setIsDuplicating(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deletePlaygroundApp(id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Deleted "${displayTitle}"`)
        setConfirmOpen(false)
        router.refresh()
      }
    } catch {
      toast.error('Failed to delete playground app')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`group rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 transition-all ${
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
              aria-label={`Drag to reorder ${displayTitle}`}
              title={reorderDisabled ? 'Clear filters to reorder' : 'Drag to reorder'}
            >
              <GripVertical className="h-4 w-4" />
            </button>

            <div className="w-10 h-10 rounded-lg border border-adm-border bg-adm-accent-soft text-adm-accent flex items-center justify-center shrink-0">
              <PlaygroundIcon
                name={item.icon_name}
                category={item.category}
                title={item.title}
                className="h-5 w-5"
              />
            </div>

            <div className="min-w-0 flex-1">
              <Link
                href={`/admin/playground/${id}`}
                className="text-sm sm:text-base font-semibold text-adm-text hover:text-adm-accent transition-colors truncate block"
              >
                {displayTitle}
              </Link>
              <p className="text-xs font-medium text-adm-muted uppercase tracking-wide truncate mt-0.5">
                {item.category || 'General'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-adm-border pt-3 sm:pt-0 shrink-0">
            <AdminStatusToggle
              status={status}
              itemLabel={displayTitle}
              onToggle={handleToggleStatus}
            />

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isDuplicating}
                aria-label={`Duplicate ${displayTitle}`}
                title="Duplicate as draft"
                onClick={handleDuplicate}
              >
                {isDuplicating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              <Button variant="outline" size="icon" asChild>
                <Link href={`/admin/playground/${id}`} aria-label={`Edit ${displayTitle}`} title="Edit">
                  <Edit className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Delete ${displayTitle}`}
                onClick={() => setConfirmOpen(true)}
                className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <AdminConfirmDialog
        open={confirmOpen}
        title="Delete playground app?"
        description={`This will permanently remove "${displayTitle}" from the public playground.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
