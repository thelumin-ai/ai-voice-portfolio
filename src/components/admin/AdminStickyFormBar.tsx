'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminConfirmDialog } from '@/components/admin/AdminStates'

interface AdminStickyFormBarProps {
  isSubmitting: boolean
  isDirty?: boolean
  submitLabel: string
  submittingLabel?: string
  cancelHref?: string
  onCancel?: () => void
  onSaveShortcut?: () => void
  onSubmitClick?: () => void
  leftSlot?: React.ReactNode
}

export function AdminStickyFormBar({
  isSubmitting,
  isDirty = false,
  submitLabel,
  submittingLabel = 'Saving...',
  cancelHref,
  onCancel,
  onSaveShortcut,
  onSubmitClick,
  leftSlot,
}: AdminStickyFormBarProps) {
  const router = useRouter()
  const barRef = useRef<HTMLDivElement>(null)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)

  // Warn browser tab close/reload when unsaved changes exist
  useEffect(() => {
    if (!isDirty || isSubmitting) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty, isSubmitting])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
          return
        }
        e.preventDefault()
        if (isSubmitting) return
        if (onSaveShortcut) {
          onSaveShortcut()
          return
        }
        if (onSubmitClick) {
          onSubmitClick()
          return
        }
        const form = barRef.current?.closest('form')
        if (form) {
          form.requestSubmit()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isSubmitting, onSaveShortcut, onSubmitClick])

  const executeCancel = () => {
    if (onCancel) {
      onCancel()
    } else if (cancelHref) {
      router.push(cancelHref)
    }
  }

  const handleCancelClick = () => {
    if (isDirty && !isSubmitting) {
      setConfirmDiscardOpen(true)
      return
    }
    executeCancel()
  }

  return (
    <>
      <div
        ref={barRef}
        className="sticky bottom-3 z-20 rounded-xl border border-adm-border bg-adm-surface/95 backdrop-blur-md px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 text-xs">
          {leftSlot ? (
            leftSlot
          ) : isDirty ? (
            <>
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <span className="font-medium text-adm-text">Unsaved changes</span>
              <span className="hidden sm:inline text-adm-subtle">• Press ⌘S / Ctrl+S to save</span>
            </>
          ) : (
            <span className="text-adm-subtle">Tip: Press ⌘S / Ctrl+S to save quickly</span>
          )}
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          {(cancelHref || onCancel) && (
            <Button type="button" variant="outline" onClick={handleCancelClick}>
              Cancel
            </Button>
          )}

          <Button
            type={onSubmitClick ? 'button' : 'submit'}
            onClick={onSubmitClick}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {submittingLabel}
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {submitLabel}
              </>
            )}
          </Button>
        </div>
      </div>

      <AdminConfirmDialog
        open={confirmDiscardOpen}
        title="Discard unsaved changes?"
        description="You have unsaved edits on this page. Leaving now will discard them."
        confirmLabel="Discard Changes"
        destructive
        onConfirm={() => {
          setConfirmDiscardOpen(false)
          executeCancel()
        }}
        onCancel={() => setConfirmDiscardOpen(false)}
      />
    </>
  )
}
