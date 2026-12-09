'use client'

import React, { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Edit, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { isSafeHttpUrl } from '@/lib/url'
import { AdminConfirmDialog, AdminStatusToggle } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { deleteProcessStep, setProcessStepStatus } from './actions'

export interface ProcessStepItem {
  id: string
  title?: string | null
  description?: string | null
  icon_url?: string | null
  status?: string | null
  display_order?: number | null
}

export function SortableItem({
  id,
  item,
  stepNumber,
  reorderDisabled = false,
}: {
  id: string
  item: ProcessStepItem
  stepNumber: number
  reorderDisabled?: boolean
}) {
  const router = useRouter()
  const toast = useAdminToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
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

  const displayTitle = item.title?.trim() || 'Untitled Step'

  const handleToggleStatus = async (nextStatus: 'published' | 'draft') => {
    const res = await setProcessStepStatus(id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setStatus(nextStatus)
    toast.success(`"${displayTitle}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deleteProcessStep(id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Deleted step "${displayTitle}"`)
        setConfirmOpen(false)
        router.refresh()
      }
    } catch {
      toast.error('Failed to delete process step')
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

            <div className="relative w-10 h-10 flex items-center justify-center bg-adm-accent-soft border border-adm-accent/30 text-adm-accent rounded-xl shrink-0">
              {item.icon_url &&
              (isSafeHttpUrl(item.icon_url.trim()) ||
                (item.icon_url.trim().startsWith('/') && !item.icon_url.trim().startsWith('//'))) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.icon_url.trim()} alt="" className="w-5 h-5 object-contain" />
              ) : item.icon_url?.trim() ? (
                <DynamicLucideIcon name={item.icon_url} fallback="Sparkles" className="w-5 h-5" />
              ) : (
                <span className="font-bold text-sm">{stepNumber}</span>
              )}
              <span className="absolute -top-1.5 -right-1.5 h-5 min-w-[20px] px-1 rounded-full bg-adm-surface border border-adm-border text-[10px] font-bold text-adm-text flex items-center justify-center">
                {stepNumber}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <Link
                href={`/admin/process-steps/${id}`}
                className="text-sm sm:text-base font-semibold text-adm-text hover:text-adm-accent transition-colors truncate block"
              >
                {displayTitle}
              </Link>
              {item.description && (
                <p className="text-xs sm:text-sm text-adm-muted line-clamp-1 mt-0.5">
                  {item.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-adm-border pt-3 sm:pt-0 shrink-0">
            <AdminStatusToggle
              status={status}
              itemLabel={displayTitle}
              onToggle={handleToggleStatus}
            />

            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="icon" asChild>
                <Link href={`/admin/process-steps/${id}`} aria-label={`Edit ${displayTitle}`}>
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
        title="Delete process step?"
        description={`This will permanently remove "${displayTitle}" from your workflow timeline.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
