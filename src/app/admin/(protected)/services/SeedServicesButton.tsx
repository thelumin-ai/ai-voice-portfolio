'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { DatabaseBackup } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminConfirmDialog } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { getErrorMessage } from '@/lib/errors'
import { seedDefaultServices } from './actions'

export function SeedServicesButton() {
  const router = useRouter()
  const toast = useAdminToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleConfirm = () => {
    startTransition(async () => {
      try {
        const result = await seedDefaultServices()
        if (result.error) {
          toast.error(result.error)
        } else {
          const addedCount = typeof result.added === 'number' ? result.added : 0
          toast.success(
            addedCount > 0
              ? `Added ${addedCount} missing default service${addedCount === 1 ? '' : 's'}`
              : 'All 7 default services are already present'
          )
          setConfirmOpen(false)
          router.refresh()
        }
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, 'Failed to seed services'))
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
        {isPending ? 'Seeding...' : 'Seed Defaults'}
      </Button>

      <AdminConfirmDialog
        open={confirmOpen}
        title="Add missing default services?"
        description="This safely appends any missing starter AI service cards without modifying or deleting your existing services."
        confirmLabel="Add Missing Services"
        destructive={false}
        loading={isPending}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
