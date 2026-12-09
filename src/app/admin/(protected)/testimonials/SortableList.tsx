'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Copy, Edit, Loader2, MessageSquare, Quote, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { AdminConfirmDialog, AdminStatusToggle } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { isSafeHttpUrl } from '@/lib/url'
import { SortableItem, type TestimonialItem } from './SortableItem'
import {
  deleteTestimonial,
  duplicateTestimonial,
  setTestimonialStatus,
  updateTestimonialOrder,
} from './actions'

function TestimonialVisualCard({ item }: { item: TestimonialItem }) {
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

  const clientName = item.client_name?.trim() || 'Anonymous Client'
  const rating = Math.min(5, Math.max(1, Math.round(Number(item.rating) || 5)))
  const imgUrl = item.image_url?.trim() || ''
  const hasSafeAvatar =
    Boolean(imgUrl) &&
    (isSafeHttpUrl(imgUrl) || (imgUrl.startsWith('/') && !imgUrl.startsWith('//')))

  const handleToggleStatus = async (next: 'published' | 'draft') => {
    const res = await setTestimonialStatus(item.id, next)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setStatus(next)
    toast.success(`Review from "${clientName}" set to ${next}`)
    router.refresh()
  }

  const handleDuplicate = async () => {
    setIsDuplicating(true)
    try {
      const res = await duplicateTestimonial(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Duplicated review from "${clientName}" as Draft`)
        router.refresh()
      }
    } finally {
      setIsDuplicating(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deleteTestimonial(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Deleted review from "${clientName}"`)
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
        <Quote
          className="pointer-events-none absolute top-4 right-4 w-12 h-12 text-adm-accent/10"
          aria-hidden="true"
        />

        <div className="relative space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 text-amber-400" aria-label={`${rating} out of 5 stars`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 ${i < rating ? 'fill-amber-400 text-amber-400' : 'text-adm-border'}`}
                />
              ))}
            </div>
            <AdminStatusToggle
              status={status}
              itemLabel={clientName}
              onToggle={handleToggleStatus}
            />
          </div>

          <p className="text-sm text-adm-text/95 leading-relaxed line-clamp-4 italic">
            &ldquo;{item.content?.trim() || 'No review quote provided.'}&rdquo;
          </p>
        </div>

        <div className="relative space-y-3 pt-3 border-t border-adm-border">
          <div className="flex items-center gap-3 min-w-0">
            {hasSafeAvatar ? (
              <Image
                src={imgUrl}
                alt={clientName}
                width={38}
                height={38}
                unoptimized
                className="w-9 h-9 rounded-full object-cover border border-adm-border shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500/25 to-adm-accent-soft border border-adm-accent/30 flex items-center justify-center text-xs font-bold text-adm-accent shrink-0">
                {clientName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <Link
                href={`/admin/testimonials/${item.id}`}
                className="text-sm font-semibold text-adm-text group-hover:text-adm-accent transition-colors truncate block"
              >
                {clientName}
              </Link>
              <p className="text-xs text-adm-muted truncate">
                {item.company?.trim() || 'Verified Client'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
              <Link href={`/admin/testimonials/${item.id}`}>
                <Edit className="h-3.5 w-3.5 mr-1.5" />
                Edit Review
              </Link>
            </Button>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={isDuplicating}
                aria-label={`Duplicate ${clientName}`}
                title="Duplicate as draft"
                onClick={handleDuplicate}
              >
                {isDuplicating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                aria-label={`Delete ${clientName}`}
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </article>

      <AdminConfirmDialog
        open={confirmOpen}
        title="Delete testimonial?"
        description={`This will permanently remove the review from "${clientName}".`}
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
  initialItems: TestimonialItem[]
  hasFetchError?: boolean
}) {
  return (
    <AdminSortableList
      initialItems={initialItems}
      hasFetchError={hasFetchError}
      entityPlural="testimonials"
      searchPlaceholder="Search testimonials by client or company..."
      emptyIcon={MessageSquare}
      emptyTitle="No testimonials yet"
      emptyDescription="Add client testimonials manually or load the starter set using Seed Defaults."
      createHref="/admin/testimonials/new"
      createLabel="Add Testimonial"
      orderSuccessMessage="Testimonial order updated"
      matchesSearch={(item, q) =>
        (item.client_name || '').toLowerCase().includes(q) ||
        (item.company || '').toLowerCase().includes(q)
      }
      onReorder={updateTestimonialOrder}
      renderGridCard={(item) => <TestimonialVisualCard key={item.id} item={item} />}
      renderItem={(item, _idx, reorderDisabled) => (
        <SortableItem
          key={item.id}
          id={item.id}
          item={item}
          reorderDisabled={reorderDisabled}
        />
      )}
    />
  )
}
