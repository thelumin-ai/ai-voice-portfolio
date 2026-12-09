'use client'

import { ListOrdered } from 'lucide-react'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { SortableItem, type ProcessStepItem } from './SortableItem'
import { updateProcessStepOrder } from './actions'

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
