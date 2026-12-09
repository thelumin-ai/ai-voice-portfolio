'use client'

import { MessageSquare } from 'lucide-react'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { SortableItem, type TestimonialItem } from './SortableItem'
import { updateTestimonialOrder } from './actions'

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
