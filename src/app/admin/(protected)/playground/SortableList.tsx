'use client'

import { PlayCircle } from 'lucide-react'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { SortableItem, type PlaygroundItem } from './SortableItem'
import { updatePlaygroundOrder } from './actions'

export function SortableList({
  initialItems,
  hasFetchError = false,
}: {
  initialItems: PlaygroundItem[]
  hasFetchError?: boolean
}) {
  return (
    <AdminSortableList
      initialItems={initialItems}
      hasFetchError={hasFetchError}
      entityPlural="playground apps"
      searchPlaceholder="Search apps by title, category, or description..."
      emptyIcon={PlayCircle}
      emptyTitle="No playground apps yet"
      emptyDescription="Add an interactive demo URL so visitors can test your AI agents live."
      createHref="/admin/playground/new"
      createLabel="Add App"
      orderSuccessMessage="Playground order updated"
      matchesSearch={(item, q) =>
        (item.title || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      }
      onReorder={updatePlaygroundOrder}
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
