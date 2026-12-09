'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2, RefreshCw, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAdminPreferencesSnapshot } from './AdminPreferencesContext'

interface AdminErrorBannerProps {
  title?: string
  message: string
  showRetry?: boolean
  className?: string
}

const SCHEMA_HINT_PATTERNS = [
  'does not exist',
  'relation',
  'column',
  'permission denied',
  'row-level security',
  'schema cache',
]

export function AdminErrorBanner({
  title = 'Unable to load records',
  message,
  showRetry = true,
  className = '',
}: AdminErrorBannerProps) {
  const router = useRouter()
  const lower = message.toLowerCase()
  const needsSchemaHint = SCHEMA_HINT_PATTERNS.some((pattern) => lower.includes(pattern))

  return (
    <div
      role="alert"
      className={`rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-adm-danger-text ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-sm">{title}</p>
            <p className="text-sm opacity-90 break-words">{message}</p>
            {needsSchemaHint && (
              <p className="text-xs opacity-80 pt-1">
                Tip: Run <code className="font-mono underline">supabase/migrations/20261209_001_master_hardening_and_pro_upgrades.sql</code> in your Supabase SQL Editor to ensure all admin tables and strict RLS policies exist.
              </p>
            )}
          </div>
        </div>
        {showRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.refresh()}
            className="self-start shrink-0 border-adm-danger-border bg-adm-surface/80 text-adm-danger-text hover:bg-adm-surface"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Retry
          </Button>
        )}
      </div>
    </div>
  )
}

interface AdminEmptyStateProps {
  icon: LucideIcon | React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}

export function AdminEmptyState({ icon, title, description, action }: AdminEmptyStateProps) {
  const renderedIcon = React.isValidElement(icon)
    ? icon
    : typeof icon === 'function' || (typeof icon === 'object' && icon !== null)
    ? React.createElement(icon as LucideIcon, { className: 'h-6 w-6' })
    : null

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-adm-border bg-adm-surface/60 px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-adm-border bg-adm-surface-2 text-adm-muted">
        {renderedIcon}
      </div>
      <h3 className="text-base font-semibold text-adm-text">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-adm-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function AdminStatusBadge({ status }: { status?: string | null }) {
  const normalized = (status || 'draft').toLowerCase()

  let palette = 'border-adm-border bg-adm-surface-2 text-adm-muted'
  if (normalized === 'published' || normalized === 'closed') {
    palette = 'border-adm-success-border bg-adm-success-bg text-adm-success-text'
  } else if (normalized === 'draft' || normalized === 'contacted') {
    palette = 'border-adm-warn-border bg-adm-warn-bg text-adm-warn-text'
  } else if (normalized === 'new') {
    palette = 'border-adm-info-border bg-adm-info-bg text-adm-info-text'
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${palette}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
      {normalized}
    </span>
  )
}

export function AdminStatusToggle({
  status,
  itemLabel = 'item',
  onToggle,
}: {
  status?: string | null
  itemLabel?: string
  onToggle: (nextStatus: 'published' | 'draft') => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const normalized = (status || 'draft').toLowerCase()
  const isPublished = normalized === 'published'
  const nextStatus: 'published' | 'draft' = isPublished ? 'draft' : 'published'

  let palette = 'border-adm-border bg-adm-surface-2 text-adm-muted hover:border-adm-accent/50'
  if (isPublished) {
    palette =
      'border-adm-success-border bg-adm-success-bg text-adm-success-text hover:brightness-110'
  } else if (normalized === 'draft') {
    palette = 'border-adm-warn-border bg-adm-warn-bg text-adm-warn-text hover:brightness-110'
  }

  const handleClick = async () => {
    if (busy) return
    setBusy(true)
    try {
      await onToggle(nextStatus)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleClick}
      title={
        isPublished
          ? `Click to switch "${itemLabel}" to Draft`
          : `Click to publish "${itemLabel}" live`
      }
      aria-label={`Toggle status for ${itemLabel} (currently ${normalized}, click to set ${nextStatus})`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition-all cursor-pointer disabled:opacity-60 disabled:cursor-wait ${palette}`}
    >
      {busy ? (
        <Loader2 className="h-3 w-3 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
      )}
      <span>{normalized}</span>
    </button>
  )
}

export type StatusFilterValue = 'all' | 'published' | 'draft' | 'archived'

export function AdminStatusFilterTabs({
  value,
  onChange,
  counts,
}: {
  value: StatusFilterValue
  onChange: (next: StatusFilterValue) => void
  counts: { all: number; published: number; draft: number; archived: number }
}) {
  const options: Array<{ id: StatusFilterValue; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'published', label: 'Published', count: counts.published },
    { id: 'draft', label: 'Draft', count: counts.draft },
    ...(counts.archived > 0 || value === 'archived'
      ? [{ id: 'archived' as const, label: 'Archived', count: counts.archived }]
      : []),
  ]

  return (
    <div
      role="tablist"
      aria-label="Filter by status"
      className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-adm-border bg-adm-surface-2/60 p-1 shrink-0"
    >
      {options.map((opt) => {
        const active = value === opt.id
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
              active
                ? 'bg-adm-surface text-adm-text shadow-xs border border-adm-border/80'
                : 'text-adm-muted hover:text-adm-text border border-transparent'
            }`}
          >
            <span>{opt.label}</span>
            <span
              className={`adm-num rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                active
                  ? 'bg-adm-accent-soft text-adm-accent'
                  : 'bg-adm-surface-2 text-adm-subtle'
              }`}
            >
              {opt.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

interface AdminConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  loading?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

export function AdminConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  loading = false,
  onConfirm,
  onCancel,
}: AdminConfirmDialogProps) {
  const preferences = useAdminPreferencesSnapshot()

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !loading) {
          onCancel()
        }
      }}
    >
      <DialogContent
        role="alertdialog"
        data-mode={preferences.mode}
        data-accent={preferences.accent}
        data-density={preferences.density}
        overlayClassName="z-[110] bg-black/65"
        className="admin-root z-[111] w-[calc(100%-2rem)] max-w-md rounded-xl border border-adm-border bg-adm-surface p-6 text-adm-text shadow-2xl"
        onEscapeKeyDown={(e) => {
          if (loading) e.preventDefault()
        }}
        onPointerDownOutside={(e) => {
          if (loading) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (loading) e.preventDefault()
        }}
      >
        <DialogTitle className="text-lg font-semibold text-adm-text">{title}</DialogTitle>
        <DialogDescription className="mt-2 text-sm text-adm-muted leading-relaxed">
          {description}
        </DialogDescription>
        <div className="mt-6 flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
