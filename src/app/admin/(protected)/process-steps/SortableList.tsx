'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Edit, ListOrdered, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { AdminConfirmDialog, AdminStatusToggle } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { isSafeHttpUrl } from '@/lib/url'
import { SortableItem, type ProcessStepItem } from './SortableItem'
import { deleteProcessStep, setProcessStepStatus, updateProcessStepOrder } from './actions'

const STEP_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b']

function ProcessStepVisualCard({
  item,
  stepNumber,
}: {
  item: ProcessStepItem
  stepNumber: number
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

  const titleLabel = item.title?.trim() || 'Untitled Step'
  const accent = STEP_COLORS[(stepNumber - 1) % STEP_COLORS.length]
  const rawIcon = item.icon_url?.trim() || ''
  const isImageIcon =
    Boolean(rawIcon) &&
    (isSafeHttpUrl(rawIcon) || (rawIcon.startsWith('/') && !rawIcon.startsWith('//')))
  const paddedStep = String(stepNumber).padStart(2, '0')

  const handleToggleStatus = async (next: 'published' | 'draft') => {
    const res = await setProcessStepStatus(item.id, next)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setStatus(next)
    toast.success(`Step "${titleLabel}" set to ${next}`)
    router.refresh()
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deleteProcessStep(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Deleted step "${titleLabel}"`)
        setConfirmOpen(false)
        router.refresh()
      }
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <article className="group adm-visual-card p-5 flex flex-col justify-between gap-4">
        <div className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: accent }} />
        <span
          className="pointer-events-none select-none absolute -top-2 right-3 text-6xl font-black tracking-tighter opacity-[0.07] adm-num"
          style={{ color: accent }}
          aria-hidden="true"
        >
          {paddedStep}
        </span>

        <div className="relative space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: `${accent}1f`,
                  borderColor: `${accent}40`,
                  color: accent,
                }}
              >
                {isImageIcon ? (
                  <Image
                    src={rawIcon}
                    alt={titleLabel}
                    width={20}
                    height={20}
                    unoptimized
                    className="w-5 h-5 object-contain"
                  />
                ) : (
                  <DynamicLucideIcon name={rawIcon} fallback="Sparkles" className="w-5 h-5" />
                )}
              </div>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold adm-num"
                style={{ backgroundColor: `${accent}1a`, color: accent }}
              >
                Step {paddedStep}
              </span>
            </div>
            <AdminStatusToggle
              status={status}
              itemLabel={titleLabel}
              onToggle={handleToggleStatus}
            />
          </div>

          <div>
            <Link
              href={`/admin/process-steps/${item.id}`}
              className="text-base font-semibold text-adm-text group-hover:text-adm-accent transition-colors line-clamp-1"
            >
              {titleLabel}
            </Link>
            <p className="text-xs text-adm-muted line-clamp-3 mt-1.5 leading-relaxed">
              {item.description?.trim() || 'No step description provided.'}
            </p>
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-2 pt-3 border-t border-adm-border">
          <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
            <Link href={`/admin/process-steps/${item.id}`}>
              <Edit className="h-3.5 w-3.5 mr-1.5" />
              Edit Step
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
            aria-label={`Delete ${titleLabel}`}
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </article>

      <AdminConfirmDialog
        open={confirmOpen}
        title="Delete process step?"
        description={`This will permanently remove "${titleLabel}" from your workflow steps.`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}

export function SortableList({
  initialItems,
  hasFetchError = false,
}: {
  initialItems: ProcessStepItem[]
  hasFetchError?: boolean
}) {
  return (
    <AdminSortableList
      initialItems={initialItems}
      hasFetchError={hasFetchError}
      entityPlural="process steps"
      searchPlaceholder="Search process steps by title or description..."
      emptyIcon={ListOrdered}
      emptyTitle="No process steps in database yet"
      emptyDescription="Click Import Website Defaults above to load the 5 live homepage workflow steps for editing, or add a custom step."
      createHref="/admin/process-steps/new"
      createLabel="Add Step"
      orderSuccessMessage="Process steps reordered"
      matchesSearch={(item, q) =>
        (item.title || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      }
      onReorder={updateProcessStepOrder}
      renderGridCard={(item, idx) => (
        <ProcessStepVisualCard
          key={item.id}
          item={item}
          stepNumber={(item.display_order ?? idx) + 1}
        />
      )}
      renderItem={(item, idx, reorderDisabled) => (
        <SortableItem
          key={item.id}
          id={item.id}
          item={item}
          stepNumber={(item.display_order ?? idx) + 1}
          reorderDisabled={reorderDisabled}
        />
      )}
    />
  )
}
