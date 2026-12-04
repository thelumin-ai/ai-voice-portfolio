'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface AdminStickyFormBarProps {
  isSubmitting: boolean
  isDirty?: boolean
  submitLabel: string
  submittingLabel?: string
  cancelHref?: string
  onCancel?: () => void
  onSaveShortcut?: () => void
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
  leftSlot,
}: AdminStickyFormBarProps) {
  const barRef = useRef<HTMLDivElement>(null)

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
        const form = barRef.current?.closest('form')
        if (form) {
          form.requestSubmit()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isSubmitting, onSaveShortcut])

  return (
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
        {cancelHref ? (
          <Button type="button" variant="outline" asChild>
            <Link href={cancelHref}>Cancel</Link>
          </Button>
        ) : onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}

        <Button type="submit" disabled={isSubmitting}>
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
  )
}
