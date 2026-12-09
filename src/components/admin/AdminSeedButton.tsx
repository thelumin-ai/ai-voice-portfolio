'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { DatabaseBackup } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminConfirmDialog } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { getErrorMessage } from '@/lib/errors'

interface AdminSeedButtonProps {
  label?: string
  pendingLabel?: string
  confirmTitle: string
  confirmDescription: string
  confirmLabel: string
  errorFallback: string
  onSeed: () => Promise<{ error?: string; added?: number; success?: boolean }>
  formatSuccess: (result: { added?: number }) => string
}

export function AdminSeedButton({
  label = 'Seed Defaults',
  pendingLabel = 'Seeding...',
  confirmTitle,
  confirmDescription,
  confirmLabel,
  errorFallback,
  onSeed,
  formatSuccess,
}: AdminSeedButtonProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleConfirm = () => {
    startTransition(async () => {
      try {
        const result = await onSeed()
        if (result?.error) {
          toast.error(result.error)
        } else {
          toast.success(formatSuccess(result || {}))
          setConfirmOpen(false)
          router.refresh()
        }
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, errorFallback))
      }
    })
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setConfirmOpen(true)}
        disabled={isPending}
      >
        <DatabaseBackup className="w-4 h-4 mr-2" />
        {isPending ? pendingLabel : label}
      </Button>

      <AdminConfirmDialog
        open={confirmOpen}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel={confirmLabel}
        destructive={false}
        loading={isPending}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
