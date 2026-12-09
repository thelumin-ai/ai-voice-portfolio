'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Edit2,
  KeyRound,
  Loader2,
  Play,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Webhook as WebhookIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AdminConfirmDialog, AdminEmptyState } from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import type { WebhookDeliveryRecord } from '@/lib/types'
import { Webhook, saveWebhooks, testWebhook } from './actions'

interface WebhookManagerProps {
  initialWebhooks: Webhook[]
  initialDeliveries?: WebhookDeliveryRecord[]
}

const SAMPLE_PAYLOAD_JSON = JSON.stringify(
  {
    event: 'lead_created',
    timestamp: '2026-12-09T14:22:00.000Z',
    data: {
      name: 'Jane Smith',
      email: 'jane@company.com',
      phone: '+1 555 014 8890',
      company: 'Apex Clinics',
      message: 'Looking to automate inbound call booking with Vapi + HubSpot.',
      source: 'consultation',
    },
  },
  null,
  2
)

export default function WebhookManager({
  initialWebhooks,
  initialDeliveries = [],
}: WebhookManagerProps) {
  const router = useRouter()
  const [webhooks, setWebhooks] = useState<Webhook[]>(initialWebhooks)
  const [prevInitial, setPrevInitial] = useState<Webhook[]>(initialWebhooks)
  const [isPending, startTransition] = useTransition()
  const [deleteTarget, setDeleteTarget] = useState<Webhook | null>(null)
  const toast = useAdminToast()

  const [isAdding, setIsAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [event, setEvent] = useState<'all' | 'lead_created' | 'estimate_requested'>('all')
  const [secretInput, setSecretInput] = useState('')
  const [clearSecret, setClearSecret] = useState(false)
  const [editingHasSecret, setEditingHasSecret] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [copiedPayload, setCopiedPayload] = useState(false)

  const [testingId, setTestingId] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<{
    [id: string]: { success: boolean; status?: number; error?: string }
  }>({})

  if (prevInitial !== initialWebhooks) {
    setPrevInitial(initialWebhooks)
    setWebhooks(initialWebhooks)
  }

  const resetForm = () => {
    setName('')
    setUrl('')
    setEvent('all')
    setSecretInput('')
    setClearSecret(false)
    setEditingHasSecret(false)
    setIsAdding(false)
    setEditingId(null)
  }

  const startEdit = (wh: Webhook) => {
    setIsAdding(false)
    setEditingId(wh.id)
    setName(wh.name)
    setUrl(wh.url)
    setEvent(wh.event)
    setSecretInput('')
    setClearSecret(false)
    setEditingHasSecret(Boolean(wh.has_secret))
  }

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !url.trim()) return

    const previousWebhooks = webhooks
    const isEditing = Boolean(editingId)
    const trimmedSecret = secretInput.trim()

    const updatedWebhooks: Webhook[] = isEditing
      ? webhooks.map((w) =>
          w.id === editingId
            ? {
                ...w,
                name: name.trim(),
                url: url.trim(),
                event,
                secret: trimmedSecret,
                has_secret: trimmedSecret ? true : clearSecret ? false : w.has_secret,
              }
            : w
        )
      : [
          ...webhooks,
          {
            id: crypto.randomUUID(),
            name: name.trim(),
            url: url.trim(),
            event,
            is_active: true,
            secret: trimmedSecret,
            has_secret: Boolean(trimmedSecret),
            created_at: new Date().toISOString(),
          },
        ]

    setWebhooks(updatedWebhooks)

    startTransition(async () => {
      const res = await saveWebhooks(updatedWebhooks)
      if (res.error) {
        setWebhooks(previousWebhooks)
        toast.error(res.error)
      } else {
        resetForm()
        toast.success(isEditing ? 'Webhook updated' : 'Webhook added')
        router.refresh()
      }
    })
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    const targetName = deleteTarget.name
    const previousWebhooks = webhooks
    const updatedWebhooks = webhooks.filter((w) => w.id !== targetId)
    setWebhooks(updatedWebhooks)
    setDeleteTarget(null)
    if (editingId === targetId) resetForm()

    startTransition(async () => {
      const res = await saveWebhooks(updatedWebhooks)
      if (res.error) {
        setWebhooks(previousWebhooks)
        toast.error(res.error)
      } else {
        toast.success(`Deleted webhook "${targetName}"`)
        router.refresh()
      }
    })
  }

  const handleToggleWebhook = (id: string) => {
    const previousWebhooks = webhooks
    const updatedWebhooks = webhooks.map((w) =>
      w.id === id ? { ...w, is_active: !w.is_active } : w
    )
    setWebhooks(updatedWebhooks)

    startTransition(async () => {
      const res = await saveWebhooks(updatedWebhooks)
      if (res.error) {
        setWebhooks(previousWebhooks)
        toast.error(res.error)
      } else {
        toast.info('Webhook status updated')
      }
    })
  }

  const handleTestWebhook = async (webhook: Webhook) => {
    setTestingId(webhook.id)
    setTestResult((prev) => {
      const next = { ...prev }
      delete next[webhook.id]
      return next
    })

    try {
      const res = await testWebhook(webhook.url, webhook.event, webhook.id, webhook.name)
      setTestResult((prev) => ({
        ...prev,
        [webhook.id]: {
          success: res.success,
          status: res.status,
          error: res.error,
        },
      }))
      router.refresh()
    } catch (err: unknown) {
      setTestResult((prev) => ({
        ...prev,
        [webhook.id]: {
          success: false,
          error: err instanceof Error ? err.message : 'Network error',
        },
      }))
    } finally {
      setTestingId(null)
    }
  }

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_PAYLOAD_JSON)
      setCopiedPayload(true)
      toast.success('Copied example JSON payload')
      window.setTimeout(() => setCopiedPayload(false), 1800)
    } catch {
      toast.error('Failed to copy payload')
    }
  }

  const successfulDeliveries = initialDeliveries.filter((d) => d.ok).length
  const successRate =
    initialDeliveries.length > 0
      ? Math.round((successfulDeliveries / initialDeliveries.length) * 100)
      : null

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle>Outbound Event Webhooks</CardTitle>
            <CardDescription>
              Deliver signed JSON payloads with automatic exponential-backoff retries to n8n, Make, Zapier, or your CRM.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2 flex flex-wrap items-center gap-2">
            {!isAdding && !editingId && (
              <Button type="button" size="sm" onClick={() => setIsAdding(true)}>
                <Plus className="h-4 w-4 mr-1.5" />
                Add Webhook
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowSample((prev) => !prev)}
            >
              <Code2 className="h-4 w-4 mr-1.5" />
              Payload &amp; Signature Spec
              {showSample ? (
                <ChevronUp className="h-3.5 w-3.5 ml-1.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 ml-1.5" />
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex flex-col justify-between h-full">
            <span className="text-xs font-semibold text-adm-muted uppercase tracking-wider">
              Active Triggers
            </span>
            <div className="text-3xl font-bold text-adm-text mt-2">
              {webhooks.filter((w) => w.is_active).length} / {webhooks.length}
            </div>
            <span className="text-xs text-adm-subtle mt-1">
              {successRate !== null
                ? `${successRate}% delivery success (${initialDeliveries.length} recent)`
                : 'Up to 3 retries on 5xx / timeout'}
            </span>
          </CardContent>
        </Card>
      </div>

      {showSample && (
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">Sample POST Payload &amp; HMAC Headers</CardTitle>
              <CardDescription className="text-xs">
                Headers include <code className="font-mono">X-Webhook-Id</code>,{' '}
                <code className="font-mono">X-Webhook-Timestamp</code>, and{' '}
                <code className="font-mono">X-Webhook-Signature: t=&lt;unix&gt;,v1=&lt;hmac_sha256&gt;</code>{' '}
                computed over <code className="font-mono">{'{timestamp}.{rawBody}'}</code>.
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleCopySample}>
              {copiedPayload ? (
                <>
                  <Check className="h-3.5 w-3.5 mr-1.5 text-adm-success-text" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 mr-1.5" />
                  Copy JSON
                </>
              )}
            </Button>
          </CardHeader>
          <CardContent>
            <pre className="rounded-lg border border-adm-border bg-adm-surface-2 p-3.5 text-xs font-mono text-adm-text overflow-x-auto">
              {SAMPLE_PAYLOAD_JSON}
            </pre>
          </CardContent>
        </Card>
      )}

      {(isAdding || editingId) && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? 'Edit Outbound Webhook' : 'New Outbound Webhook'}</CardTitle>
            <CardDescription>
              Configure the HTTPS endpoint, event filter, and optional per-webhook HMAC signing secret.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveForm} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="webhook-name" className="adm-label">
                    Webhook Name
                  </label>
                  <input
                    id="webhook-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. n8n CRM Integration"
                    className="adm-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="webhook-event" className="adm-label">
                    Trigger Event
                  </label>
                  <select
                    id="webhook-event"
                    value={event}
                    onChange={(e) => setEvent(e.target.value as Webhook['event'])}
                    className="adm-input"
                  >
                    <option value="all">All Events</option>
                    <option value="lead_created">New Lead Captured (Form/Chatbot)</option>
                    <option value="estimate_requested">Project Cost Estimate Submitted</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="webhook-url" className="adm-label">
                  Target Webhook URL (HTTPS)
                </label>
                <input
                  id="webhook-url"
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://hooks.zapier.com/hooks/catch/..."
                  className="adm-input font-mono text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="webhook-secret" className="adm-label">
                    HMAC Signing Secret (Optional, write-only)
                  </label>
                  {editingHasSecret && !clearSecret && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-adm-success-text bg-adm-success-bg border border-adm-success-border px-2 py-0.5 rounded-full">
                      <KeyRound className="w-3 h-3" />
                      Secret Saved
                    </span>
                  )}
                </div>
                <input
                  id="webhook-secret"
                  type="password"
                  autoComplete="new-password"
                  value={secretInput}
                  onChange={(e) => {
                    setSecretInput(e.target.value)
                    if (e.target.value.trim()) setClearSecret(false)
                  }}
                  placeholder={
                    editingHasSecret
                      ? 'Leave blank to keep existing secret, or enter a new one to rotate'
                      : 'Optional per-endpoint secret (falls back to WEBHOOK_SIGNING_SECRET env)'
                  }
                  className="adm-input font-mono text-xs sm:text-sm"
                />
                {editingHasSecret && (
                  <label className="inline-flex items-center gap-2 text-xs text-adm-muted pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clearSecret}
                      onChange={(e) => {
                        setClearSecret(e.target.checked)
                        if (e.target.checked) setSecretInput('')
                      }}
                    />
                    Remove stored signing secret
                  </label>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : 'Create Webhook'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {webhooks.length === 0 ? (
          <div className="adm-surface adm-card-pad">
            <AdminEmptyState
              icon={WebhookIcon}
              title="No webhooks configured"
              description="Connect portfolio lead and estimate events to n8n, Make, Zapier, or your custom backend."
              action={
                <Button type="button" size="sm" onClick={() => setIsAdding(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Webhook
                </Button>
              }
            />
          </div>
        ) : (
          webhooks.map((webhook) => (
            <Card
              key={webhook.id}
              className={`transition-all ${!webhook.is_active ? 'opacity-65' : ''}`}
            >
              <CardContent className="pt-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-semibold text-adm-text">{webhook.name}</h3>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-md font-semibold uppercase tracking-wide border ${
                          webhook.event === 'all'
                            ? 'border-adm-border bg-adm-surface-2 text-adm-muted'
                            : webhook.event === 'lead_created'
                            ? 'border-adm-success-border bg-adm-success-bg text-adm-success-text'
                            : 'border-adm-info-border bg-adm-info-bg text-adm-info-text'
                        }`}
                      >
                        {webhook.event.replace('_', ' ')}
                      </span>
                      {webhook.has_secret && (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <KeyRound className="w-3 h-3" />
                          HMAC Signed
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-adm-muted font-mono select-all break-all">
                      {webhook.url}
                    </p>
                    <p className="text-xs text-adm-subtle">
                      Created: {new Date(webhook.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={webhook.is_active}
                      onClick={() => handleToggleWebhook(webhook.id)}
                      className="text-adm-muted hover:text-adm-text transition-colors"
                      aria-label={webhook.is_active ? `Disable ${webhook.name}` : `Enable ${webhook.name}`}
                      title={webhook.is_active ? 'Disable webhook' : 'Enable webhook'}
                    >
                      {webhook.is_active ? (
                        <ToggleRight className="h-8 w-8 text-adm-accent" />
                      ) : (
                        <ToggleLeft className="h-8 w-8 text-adm-subtle" />
                      )}
                    </button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleTestWebhook(webhook)}
                      disabled={testingId === webhook.id}
                    >
                      {testingId === webhook.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 mr-1.5 fill-current" />
                          Test
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => startEdit(webhook)}
                      aria-label={`Edit ${webhook.name}`}
                      title="Edit webhook"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setDeleteTarget(webhook)}
                      aria-label={`Delete ${webhook.name}`}
                      className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {testResult[webhook.id] && (
                  <div
                    className={`mt-4 p-3 rounded-lg border flex items-center gap-3 text-sm ${
                      testResult[webhook.id].success
                        ? 'bg-adm-success-bg border-adm-success-border text-adm-success-text'
                        : 'bg-adm-danger-bg border-adm-danger-border text-adm-danger-text'
                    }`}
                  >
                    {testResult[webhook.id].success ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {testResult[webhook.id].success
                          ? `Test Succeeded (Status ${testResult[webhook.id].status})`
                          : 'Test Failed'}
                      </p>
                      {testResult[webhook.id].error && (
                        <p className="text-xs opacity-90 font-mono mt-0.5">
                          {testResult[webhook.id].error}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Delivery History Log */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-adm-accent" />
            <CardTitle className="text-base">Recent Delivery Logs</CardTitle>
          </div>
          <CardDescription>
            Last 30 outbound webhook attempts with HTTP status, retry count, and latency.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {initialDeliveries.length === 0 ? (
            <p className="text-xs text-adm-muted py-4 text-center">
              No delivery logs recorded yet. Trigger a test webhook above or submit a lead form to populate delivery telemetry.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-adm-border text-adm-muted uppercase tracking-wider text-[11px]">
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Endpoint</th>
                    <th className="py-2 pr-3">Event</th>
                    <th className="py-2 pr-3">HTTP</th>
                    <th className="py-2 pr-3">Latency</th>
                    <th className="py-2 pr-3">Attempts</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-adm-border">
                  {initialDeliveries.map((d) => (
                    <tr key={d.id} className="hover:bg-adm-surface-2/40">
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {d.ok ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-adm-success-text">
                            <CheckCircle2 className="w-3.5 h-3.5" /> OK
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 font-semibold text-adm-danger-text"
                            title={d.error_message || 'Delivery failed'}
                          >
                            <AlertTriangle className="w-3.5 h-3.5" /> Failed
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 max-w-[220px]">
                        <p className="font-medium text-adm-text truncate">{d.webhook_name || 'Webhook'}</p>
                        {d.error_message && !d.ok && (
                          <p className="text-[11px] text-adm-danger-text truncate">{d.error_message}</p>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-adm-muted whitespace-nowrap">
                        {d.event}
                      </td>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
                        {d.status_code ?? '—'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-adm-muted whitespace-nowrap">
                        {d.duration_ms != null ? `${d.duration_ms}ms` : '—'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-adm-muted whitespace-nowrap">
                        {d.attempts ?? 1}
                      </td>
                      <td className="py-2.5 text-adm-subtle whitespace-nowrap">
                        {d.created_at ? new Date(d.created_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete webhook?"
        description={`This will permanently remove "${deleteTarget?.name || 'this webhook'}".`}
        confirmLabel="Delete"
        loading={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
