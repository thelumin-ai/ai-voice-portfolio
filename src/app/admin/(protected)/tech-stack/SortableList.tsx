'use client'

import { Wrench } from 'lucide-react'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { SortableItem, type TechItem } from './SortableItem'
import { updateTechStackOrder } from './actions'

export function SortableList({
  initialItems,
  hasFetchError = false,
}: {
  initialItems: TechItem[]
  hasFetchError?: boolean
}) {
  return (
    <AdminSortableList
      initialItems={initialItems}
      hasFetchError={hasFetchError}
      entityPlural="tech stack tools"
      searchPlaceholder="Search tools by name or category..."
      emptyIcon={Wrench}
      emptyTitle="No tech stack items in database yet"
      emptyDescription="Click Import Website Defaults above to load the 20 live homepage tools across 5 categories for editing, or add a custom tool."
      createHref="/admin/tech-stack/new"
      createLabel="Add Tool"
      orderSuccessMessage="Tech stack order updated"
      matchesSearch={(item, q) =>
        (item.name || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      }
      onReorder={updateTechStackOrder}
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
