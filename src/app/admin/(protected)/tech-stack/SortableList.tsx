'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Edit, Trash2, Wrench } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { AdminConfirmDialog, AdminStatusToggle } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { isSafeHttpUrl } from '@/lib/url'
import { SortableItem, type TechItem } from './SortableItem'
import { deleteTechItem, setTechItemStatus, updateTechStackOrder } from './actions'

const CATEGORY_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#06b6d4', '#f59e0b', '#ec4899']

function getCategoryAccent(category: string | null | undefined): string {
  const str = (category || 'Tool').trim()
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % CATEGORY_COLORS.length
  }
  return CATEGORY_COLORS[Math.abs(hash) % CATEGORY_COLORS.length]
}

function TechVisualCard({ item }: { item: TechItem }) {
  const router = useRouter()
  const toast = useAdminToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [status, setStatus] = useState(item.status)
  const [prevStatus, setPrevStatus] = useState(item.status)
  if (prevStatus !== item.status) {
    setPrevStatus(item.status)
    setStatus(item.status)
  }

  const nameLabel = item.name?.trim() || 'Unnamed Tool'
  const iconUrl = item.icon_url?.trim() || ''
  const hasSafeIcon =
    Boolean(iconUrl) &&
    (isSafeHttpUrl(iconUrl) || (iconUrl.startsWith('/') && !iconUrl.startsWith('//')))
  const accent = getCategoryAccent(item.category)

  const handleToggleStatus = async (next: 'published' | 'draft') => {
    const res = await setTechItemStatus(item.id, next)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setStatus(next)
    toast.success(`"${nameLabel}" set to ${next}`)
    router.refresh()
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deleteTechItem(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Deleted "${nameLabel}"`)
        setConfirmOpen(false)
        router.refresh()
      }
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <article className="group adm-visual-card p-4 flex flex-col justify-between gap-4">
        <div className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: accent }} />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden bg-adm-surface-2"
              style={{ borderColor: `${accent}35` }}
            >
              {hasSafeIcon ? (
                <Image
                  src={iconUrl}
                  alt={nameLabel}
                  width={26}
                  height={26}
                  unoptimized
                  className="w-6 h-6 object-contain"
                />
              ) : (
                <Wrench className="w-5 h-5" style={{ color: accent }} />
              )}
            </div>
            <div className="min-w-0">
              <Link
                href={`/admin/tech-stack/${item.id}`}
                className="text-sm font-semibold text-adm-text group-hover:text-adm-accent transition-colors truncate block"
              >
                {nameLabel}
              </Link>
              <span
                className="inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: `${accent}1a`, color: accent }}
              >
                {item.category?.trim() || 'Platform'}
              </span>
            </div>
          </div>
          <AdminStatusToggle
            status={status}
            itemLabel={nameLabel}
            onToggle={handleToggleStatus}
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-adm-border">
          <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
            <Link href={`/admin/tech-stack/${item.id}`}>
              <Edit className="h-3.5 w-3.5 mr-1.5" />
              Edit Tool
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
            aria-label={`Delete ${nameLabel}`}
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </article>

      <AdminConfirmDialog
        open={confirmOpen}
        title="Delete tech stack item?"
        description={`This will permanently remove "${nameLabel}" from your tech stack.`}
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
      renderGridCard={(item) => <TechVisualCard key={item.id} item={item} />}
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
