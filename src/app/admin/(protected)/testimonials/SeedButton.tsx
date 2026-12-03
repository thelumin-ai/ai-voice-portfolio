'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { DatabaseBackup } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminConfirmDialog } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { getErrorMessage } from '@/lib/errors'
import { seedDefaultTestimonials } from './actions'

export function SeedButton() {
  const router = useRouter()
  const toast = useAdminToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleConfirm = () => {
    startTransition(async () => {
      try {
        const result = await seedDefaultTestimonials()
        if (result.error) {
          toast.error(result.error)
        } else {
          const addedCount = typeof result.added === 'number' ? result.added : 0
          toast.success(
            addedCount > 0
              ? `Added ${addedCount} missing starter testimonial${addedCount === 1 ? '' : 's'}`
              : 'All 6 starter testimonials are already present'
          )
          setConfirmOpen(false)
          router.refresh()
        }
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, 'Failed to seed testimonials'))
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
        title="Add missing starter testimonials?"
        description="This safely appends any missing starter client reviews while keeping all of your existing testimonials untouched."
        confirmLabel="Add Missing Reviews"
        destructive={false}
        loading={isPending}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
