'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Copy, Edit, Loader2, PlayCircle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PlaygroundIcon } from '@/components/PlaygroundIcon'
import { VoiceWaveMini } from '@/components/admin/AdminCharts'
import { AdminSortableList } from '@/components/admin/AdminSortableList'
import { AdminConfirmDialog, AdminStatusToggle } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { SortableItem, type PlaygroundItem } from './SortableItem'
import {
  deletePlaygroundApp,
  duplicatePlaygroundApp,
  setPlaygroundAppStatus,
  updatePlaygroundOrder,
} from './actions'

const CARD_ACCENTS = ['#3b82f6', '#8b5cf6', '#10b981', '#06b6d4', '#f59e0b', '#ec4899']

function PlaygroundVisualCard({
  item,
  index,
}: {
  item: PlaygroundItem
  index: number
}) {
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

  const displayTitle = item.title?.trim() || 'Untitled Demo'
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length]

  const handleToggleStatus = async (nextStatus: 'published' | 'draft') => {
    const res = await setPlaygroundAppStatus(item.id, nextStatus)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setStatus(nextStatus)
    toast.success(`"${displayTitle}" set to ${nextStatus}`)
    router.refresh()
  }

  const handleDuplicate = async () => {
    setIsDuplicating(true)
    try {
      const res = await duplicatePlaygroundApp(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Duplicated "${displayTitle}" as Draft`)
        router.refresh()
      }
    } finally {
      setIsDuplicating(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deletePlaygroundApp(item.id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Deleted "${displayTitle}"`)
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
        <div className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: accent }} />
        <div
          className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-15 blur-2xl group-hover:opacity-30 transition-opacity"
          style={{ backgroundColor: accent }}
          aria-hidden="true"
        />

        <div className="relative space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0"
              style={{
                backgroundColor: `${accent}1f`,
                borderColor: `${accent}40`,
                color: accent,
              }}
            >
              <PlaygroundIcon
                name={item.icon_name}
                title={item.title}
                category={item.category}
                className="w-5 h-5"
              />
            </div>
            <AdminStatusToggle
              status={status}
              itemLabel={displayTitle}
              onToggle={handleToggleStatus}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/admin/playground/${item.id}`}
                className="text-base font-semibold text-adm-text group-hover:text-adm-accent transition-colors line-clamp-1"
              >
                {displayTitle}
              </Link>
            </div>
            {item.category && (
              <span className="inline-block mt-1 rounded-full border border-adm-border bg-adm-surface-2/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-adm-muted">
                {item.category}
              </span>
            )}
            <p className="text-xs text-adm-muted line-clamp-2 mt-2 leading-relaxed">
              {item.description?.trim() || 'Interactive live voice AI agent configured for the public playground.'}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-adm-border bg-adm-surface-2/50 px-3 py-2">
            <span className="text-[11px] font-medium text-adm-muted">Live Voice Ready</span>
            <VoiceWaveMini color={accent} />
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-2 pt-3 border-t border-adm-border">
          <Button variant="secondary" size="sm" asChild className="flex-1 h-8 text-xs">
            <Link href={`/admin/playground/${item.id}`}>
              <Edit className="h-3.5 w-3.5 mr-1.5" />
              Configure Agent
            </Link>
          </Button>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={isDuplicating}
              aria-label={`Duplicate ${displayTitle}`}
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
              aria-label={`Delete ${displayTitle}`}
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </article>

      <AdminConfirmDialog
        open={confirmOpen}
        title="Delete playground app?"
        description={`This will permanently remove "${displayTitle}" from the Playground.`}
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
      renderGridCard={(item, idx) => (
        <PlaygroundVisualCard key={item.id} item={item} index={idx} />
      )}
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
