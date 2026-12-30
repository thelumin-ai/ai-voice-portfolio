'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Building,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  DollarSign,
  Download,
  FileEdit,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Save,
  Search,
  Send,
  Square,
  StickyNote,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { AdminViewToggle, InteractiveDonutChart } from '@/components/admin/AdminCharts'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusBadge,
} from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { escapeCsvCell } from '@/lib/csv'
import {
  bulkDeleteLeads,
  bulkUpdateLeadStatus,
  deleteLead,
  updateLeadDetails,
  updateLeadStatus,
} from './actions'

export interface Lead {
  id: string
  name?: string | null
  email?: string | null
  phone?: string | null
  company?: string | null
  message?: string | null
  status?: 'new' | 'contacted' | 'closed' | string | null
  source?: string | null
  estimated_value?: number | null
  notes?: string | null
  next_follow_up_at?: string | null
  created_at?: string | null
}

const PAGE_SIZE = 10

function formatLeadDate(raw: string | null | undefined): string {
  if (!raw) return '—'
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

function toDatetimeLocalValue(raw?: string | null): string {
  if (!raw) return ''
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function inferLeadSource(lead: Lead): 'consultation' | 'estimator' | 'chatbot' | 'other' {
  const s = (lead.source || '').toLowerCase()
  if (s === 'estimator' || s.includes('estimate')) return 'estimator'
  if (s === 'chatbot' || s.includes('chat')) return 'chatbot'
  if (s === 'consultation' || s.includes('contact')) return 'consultation'
  const msg = (lead.message || '').toLowerCase()
  if (msg.includes('estimated investment') || msg.includes('project estimate')) return 'estimator'
  if (msg.includes('captured via ai assistant') || msg.includes('chatbot')) return 'chatbot'
  return 'consultation'
}

const SOURCE_LABELS: Record<string, { label: string; className: string }> = {
  consultation: {
    label: 'Consultation',
    className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
  },
  estimator: {
    label: 'Estimator',
    className: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
  },
  chatbot: {
    label: 'AI Chatbot',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
  },
  other: {
    label: 'Inbound',
    className: 'bg-adm-surface-2 text-adm-muted border-adm-border',
  },
}

function buildMailtoHref(lead: Lead, template: 'discovery' | 'followup' | 'proposal'): string {
  const email = (lead.email || '').trim()
  if (!email) return '#'
  const firstName = (lead.name || 'there').trim().split(' ')[0]
  const company = lead.company ? ` for ${lead.company}` : ''

  if (template === 'discovery') {
    const subject = `AI Voice Strategy Session${company}`
    const body = `Hi ${firstName},\n\nThanks for reaching out about AI voice automation${company}. I reviewed your inquiry and would love to map out a tailored architecture and ROI plan on a quick 20-minute strategy call.\n\nWhat times work best for you this week?\n\nBest,\nAbimbola`
    return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }
  if (template === 'proposal') {
    const subject = `Your Custom AI Voice Architecture Proposal${company}`
    const body = `Hi ${firstName},\n\nFollowing up on your scope request${
      lead.estimated_value ? ` (~$${Number(lead.estimated_value).toLocaleString()} ballpark)` : ''
    }. I have put together a recommended architecture, timeline, and integration blueprint${company}.\n\nLet me know when you'd like to walk through it live.\n\nBest,\nAbimbola`
    return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }
  const subject = `Quick follow-up — AI Voice Automation${company}`
  const body = `Hi ${firstName},\n\nJust checking in on your AI voice automation inquiry${company}. Happy to share a tailored live demo or answer any technical questions whenever you're ready.\n\nBest,\nAbimbola`
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export function LeadList({
  initialLeads,
  hasFetchError = false,
  initialStatusFilter = 'all',
  initialLeadId = null,
}: {
  initialLeads: Lead[]
  hasFetchError?: boolean
  initialStatusFilter?: 'all' | 'new' | 'contacted' | 'closed'
  initialLeadId?: string | null
}) {
  const router = useRouter()
  const [leads, setLeads] = useState(initialLeads)
  const [prevInitial, setPrevInitial] = useState(initialLeads)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('')
  const deferredSearchQuery = useDeferredValue(searchQuery)
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'contacted' | 'closed'>(
    initialStatusFilter
  )
  const [sourceFilter, setSourceFilter] = useState<'all' | 'consultation' | 'estimator' | 'chatbot'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'value'>('newest')
  const [viewMode, setViewMode] = useState<'visual' | 'list'>('visual')
  const [page, setPage] = useState(1)

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isBulkBusy, setIsBulkBusy] = useState(false)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)

  // CRM Detail Drawer / Modal (auto-open if ?lead=<id> was passed)
  const [activeLead, setActiveLead] = useState<Lead | null>(() => {
    if (!initialLeadId) return null
    return initialLeads.find((l) => l.id === initialLeadId) || null
  })
  const [crmStatus, setCrmStatus] = useState<'new' | 'contacted' | 'closed'>(
    activeLead?.status === 'contacted' || activeLead?.status === 'closed'
      ? activeLead.status
      : 'new'
  )
  const [crmNotes, setCrmNotes] = useState(activeLead?.notes || '')
  const [crmFollowUp, setCrmFollowUp] = useState(toDatetimeLocalValue(activeLead?.next_follow_up_at))
  const [crmValue, setCrmValue] = useState(
    activeLead?.estimated_value != null ? String(activeLead.estimated_value) : ''
  )
  const [isSavingDetails, setIsSavingDetails] = useState(false)

  const toast = useAdminToast()

  if (prevInitial !== initialLeads) {
    setPrevInitial(initialLeads)
    setLeads(initialLeads)
  }

  const openLeadEditor = (lead: Lead) => {
    setActiveLead(lead)
    setCrmStatus(
      lead.status === 'contacted' || lead.status === 'closed' ? lead.status : 'new'
    )
    setCrmNotes(lead.notes || '')
    setCrmFollowUp(toDatetimeLocalValue(lead.next_follow_up_at))
    setCrmValue(lead.estimated_value != null ? String(lead.estimated_value) : '')
  }

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeLead) return
    setIsSavingDetails(true)
    try {
      const parsedValue = crmValue.trim() ? Number(crmValue) : null
      if (parsedValue !== null && (!Number.isFinite(parsedValue) || parsedValue < 0)) {
        toast.error('Deal value must be a valid positive number')
        setIsSavingDetails(false)
        return
      }
      const nextFollowUpIso = crmFollowUp.trim()
        ? new Date(crmFollowUp).toISOString()
        : null

      const res = await updateLeadDetails(activeLead.id, {
        status: crmStatus,
        notes: crmNotes,
        next_follow_up_at: nextFollowUpIso,
        estimated_value: parsedValue,
      })

      if (res.success) {
        setLeads((prev) =>
          prev.map((l) =>
            l.id === activeLead.id
              ? {
                  ...l,
                  status: crmStatus,
                  notes: crmNotes,
                  next_follow_up_at: nextFollowUpIso,
                  estimated_value: parsedValue,
                }
              : l
          )
        )
        toast.success('CRM details updated')
        setActiveLead(null)
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to save lead details')
      }
    } catch {
      toast.error('Failed to save lead details')
    } finally {
      setIsSavingDetails(false)
    }
  }

  const handleStatusChange = async (id: string, newStatus: 'new' | 'contacted' | 'closed') => {
    setUpdatingId(id)
    try {
      const result = await updateLeadStatus(id, newStatus)
      if (result.success) {
        setLeads((prev) =>
          prev.map((lead) => (lead.id === id ? { ...lead, status: newStatus } : lead))
        )
        toast.success(`Lead status marked "${newStatus}"`)
        router.refresh()
      } else {
        toast.error(result.error || 'Failed to update lead status')
      }
    } catch {
      toast.error('Failed to update lead status')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleCopyEmail = async (leadId: string, email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      setCopiedId(leadId)
      toast.success(`Copied ${email}`)
      window.setTimeout(() => setCopiedId((prev) => (prev === leadId ? null : prev)), 1800)
    } catch {
      toast.error('Could not copy email to clipboard')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const result = await deleteLead(deleteTarget.id)
      if (result.success) {
        setLeads((prev) => prev.filter((lead) => lead.id !== deleteTarget.id))
        setSelectedIds((prev) => {
          const next = new Set(prev)
          next.delete(deleteTarget.id)
          return next
        })
        toast.success(`Deleted lead "${deleteTarget.name || deleteTarget.email || ''}"`)
        setDeleteTarget(null)
        router.refresh()
      } else {
        toast.error(result.error || 'Failed to delete lead')
      }
    } catch {
      toast.error('Failed to delete lead')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleBulkStatus = async (status: 'new' | 'contacted' | 'closed') => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return
    setIsBulkBusy(true)
    try {
      const res = await bulkUpdateLeadStatus(ids, status)
      if (res.success) {
        setLeads((prev) =>
          prev.map((lead) => (selectedIds.has(lead.id) ? { ...lead, status } : lead))
        )
        setSelectedIds(new Set())
        toast.success(`Updated ${ids.length} lead${ids.length === 1 ? '' : 's'} to "${status}"`)
        router.refresh()
      } else {
        toast.error(res.error || 'Bulk status update failed')
      }
    } finally {
      setIsBulkBusy(false)
    }
  }

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return
    setIsBulkBusy(true)
    try {
      const res = await bulkDeleteLeads(ids)
      if (res.success) {
        setLeads((prev) => prev.filter((l) => !selectedIds.has(l.id)))
        setSelectedIds(new Set())
        setConfirmBulkDelete(false)
        toast.success(`Deleted ${ids.length} lead${ids.length === 1 ? '' : 's'}`)
        router.refresh()
      } else {
        toast.error(res.error || 'Bulk delete failed')
      }
    } finally {
      setIsBulkBusy(false)
    }
  }

  const filteredLeads = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase()
    const list = leads.filter((lead) => {
      const normalizedStatus = (lead.status || 'new').toLowerCase()
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false
      if (sourceFilter !== 'all' && inferLeadSource(lead) !== sourceFilter) return false
      if (!query) return true
      return (
        (lead.name || '').toLowerCase().includes(query) ||
        (lead.email || '').toLowerCase().includes(query) ||
        (lead.company || '').toLowerCase().includes(query) ||
        (lead.message || '').toLowerCase().includes(query) ||
        (lead.notes || '').toLowerCase().includes(query)
      )
    })

    if (sortBy === 'value') {
      return [...list].sort(
        (a, b) => Number(b.estimated_value || 0) - Number(a.estimated_value || 0)
      )
    }
    return list
  }, [leads, deferredSearchQuery, statusFilter, sourceFilter, sortBy])

  if (leads.length === 0) {
    if (hasFetchError) {
      return (
        <div className="adm-surface adm-card-pad text-center text-sm text-adm-muted">
          Fix the error above and click Retry to load leads.
        </div>
      )
    }
    return (
      <div className="adm-surface adm-card-pad">
        <AdminEmptyState
          icon={Users}
          title="No leads yet"
          description="Inbound submissions from your consultation form, cost estimator, or AI chatbot will appear here."
        />
      </div>
    )
  }

  const counts = leads.reduce(
    (acc, lead) => {
      const st = (lead.status || 'new').toLowerCase()
      const val = Number(lead.estimated_value || 0)
      if (st === 'contacted') {
        acc.contacted += 1
        acc.contactedValue += val
      } else if (st === 'closed') {
        acc.closed += 1
        acc.closedValue += val
      } else {
        acc.new += 1
        acc.newValue += val
      }
      acc.pipelineValue += val
      const src = inferLeadSource(lead)
      if (src === 'estimator') acc.srcEstimator += 1
      else if (src === 'chatbot') acc.srcChatbot += 1
      else acc.srcConsultation += 1
      return acc
    },
    {
      new: 0,
      contacted: 0,
      closed: 0,
      newValue: 0,
      contactedValue: 0,
      closedValue: 0,
      pipelineValue: 0,
      srcConsultation: 0,
      srcEstimator: 0,
      srcChatbot: 0,
    }
  )

  const closeRate = leads.length > 0 ? Math.round((counts.closed / leads.length) * 100) : 0
  const sourceSlices = [
    { label: 'Consultation', value: counts.srcConsultation, color: '#3b82f6' },
    { label: 'Estimator', value: counts.srcEstimator, color: '#8b5cf6' },
    { label: 'AI Chatbot', value: counts.srcChatbot, color: '#10b981' },
  ]

  const handleExportCsv = () => {
    const header = [
      'Name',
      'Email',
      'Phone',
      'Company',
      'Source',
      'Status',
      'Estimated Value',
      'Next Follow-Up',
      'Created',
      'Message',
      'Notes',
    ]
    const rows = filteredLeads.map((lead) => [
      escapeCsvCell(lead.name),
      escapeCsvCell(lead.email),
      escapeCsvCell(lead.phone),
      escapeCsvCell(lead.company),
      escapeCsvCell(inferLeadSource(lead)),
      escapeCsvCell(lead.status || 'new'),
      escapeCsvCell(lead.estimated_value != null ? String(lead.estimated_value) : ''),
      escapeCsvCell(lead.next_follow_up_at),
      escapeCsvCell(lead.created_at),
      escapeCsvCell(lead.message),
      escapeCsvCell(lead.notes),
    ])
    const csv = `\uFEFF${[header.join(','), ...rows.map((r) => r.join(','))].join('\n')}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filteredLeads.length} lead${filteredLeads.length === 1 ? '' : 's'} to CSV`)
  }

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  const allPageSelected =
    paginatedLeads.length > 0 && paginatedLeads.every((l) => selectedIds.has(l.id))

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allPageSelected) {
        paginatedLeads.forEach((l) => next.delete(l.id))
      } else {
        paginatedLeads.forEach((l) => next.add(l.id))
      }
      return next
    })
  }

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const filterPills: Array<{ id: 'all' | 'new' | 'contacted' | 'closed'; label: string; count: number }> = [
    { id: 'all', label: 'All', count: leads.length },
    { id: 'new', label: 'New', count: counts.new },
    { id: 'contacted', label: 'Contacted', count: counts.contacted },
    { id: 'closed', label: 'Closed / Won', count: counts.closed },
  ]

  return (
    <div className="space-y-5">
      {/* Visual CRM Pipeline & Source Breakdown Graphics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 adm-surface-elevated p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-adm-text">Sales Pipeline Overview</h2>
              <p className="text-xs text-adm-subtle mt-0.5">
                Stage distribution across {leads.length} total lead{leads.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-adm-success-border bg-adm-success-bg px-2.5 py-0.5 text-[11px] font-semibold text-adm-success-text adm-num">
                {closeRate}% Won
              </span>
              {counts.pipelineValue > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-adm-accent/30 bg-adm-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-adm-accent adm-num">
                  <DollarSign className="w-3 h-3" />
                  {counts.pipelineValue.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {/* Proportional Multi-Stage Pipeline Bar */}
          <div className="space-y-2">
            <div className="h-3 w-full rounded-full bg-adm-surface-2 overflow-hidden flex gap-0.5 p-0.5 border border-adm-border">
              {counts.new > 0 && (
                <div
                  style={{ width: `${(counts.new / leads.length) * 100}%` }}
                  title={`New: ${counts.new}`}
                  className="h-full rounded-full bg-blue-500 transition-all"
                />
              )}
              {counts.contacted > 0 && (
                <div
                  style={{ width: `${(counts.contacted / leads.length) * 100}%` }}
                  title={`Contacted: ${counts.contacted}`}
                  className="h-full rounded-full bg-amber-500 transition-all"
                />
              )}
              {counts.closed > 0 && (
                <div
                  style={{ width: `${(counts.closed / leads.length) * 100}%` }}
                  title={`Closed / Won: ${counts.closed}`}
                  className="h-full rounded-full bg-emerald-500 transition-all"
                />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {[
                {
                  id: 'new' as const,
                  label: 'New',
                  count: counts.new,
                  val: counts.newValue,
                  color: '#3b82f6',
                },
                {
                  id: 'contacted' as const,
                  label: 'Contacted',
                  count: counts.contacted,
                  val: counts.contactedValue,
                  color: '#f59e0b',
                },
                {
                  id: 'closed' as const,
                  label: 'Closed / Won',
                  count: counts.closed,
                  val: counts.closedValue,
                  color: '#10b981',
                },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter((prev) => (prev === st.id ? 'all' : st.id))
                    setPage(1)
                  }}
                  className={`text-left rounded-xl border p-3 transition-all relative overflow-hidden ${
                    statusFilter === st.id
                      ? 'border-adm-accent bg-adm-surface-2 ring-1 ring-adm-accent/30'
                      : 'border-adm-border bg-adm-surface-2/40 hover:border-adm-accent/40'
                  }`}
                >
                  <div
                    className="absolute inset-x-0 top-0 h-[2px]"
                    style={{ backgroundColor: st.color }}
                  />
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-adm-muted">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: st.color }}
                    />
                    <span className="truncate">{st.label}</span>
                  </div>
                  <p className="text-2xl font-bold text-adm-text adm-num mt-1 leading-none">
                    {st.count}
                  </p>
                  <p className="text-[11px] text-adm-subtle adm-num mt-1 truncate">
                    {st.val > 0 ? `$${st.val.toLocaleString()}` : `${Math.round((st.count / Math.max(1, leads.length)) * 100)}% of total`}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 adm-surface-elevated p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-adm-text">Lead Sources</h2>
            <p className="text-xs text-adm-subtle mt-0.5">
              Channel attribution across your interactive site funnels
            </p>
          </div>
          <InteractiveDonutChart
            slices={sourceSlices}
            centerLabel="Total Leads"
            size={140}
            thickness={16}
          />
        </div>
      </div>

      {/* Toolbar */}
      <div className="adm-surface p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search leads"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search leads by name, email, company, message, or notes..."
              className="adm-input pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Filter by source"
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value as typeof sourceFilter)
                setPage(1)
              }}
              className="adm-input w-auto text-xs py-1.5"
            >
              <option value="all">All Sources</option>
              <option value="consultation">Consultation</option>
              <option value="estimator">Estimator</option>
              <option value="chatbot">AI Chatbot</option>
            </select>

            <select
              aria-label="Sort leads"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'value')}
              className="adm-input w-auto text-xs py-1.5"
            >
              <option value="newest">Sort: Newest</option>
              <option value="value">Sort: Highest Value</option>
            </select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredLeads.length === 0}
              className="shrink-0"
            >
              <Download className="w-4 h-4 mr-1.5" />
              Export CSV ({filteredLeads.length})
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter leads by status">
            {filterPills.map((pill) => {
              const active = statusFilter === pill.id
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(pill.id)
                    setPage(1)
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'border-adm-accent bg-adm-accent-soft text-adm-accent'
                      : 'border-adm-border bg-adm-surface-2/60 text-adm-muted hover:text-adm-text'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span className="text-[11px] opacity-80">({pill.count})</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {counts.pipelineValue > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-adm-text bg-adm-surface-2 px-2.5 py-1 rounded-full border border-adm-border adm-num">
                <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                ${counts.pipelineValue.toLocaleString()}
              </span>
            )}
            <AdminViewToggle mode={viewMode} onChange={setViewMode} variant="board-table" />
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="rounded-xl border border-adm-accent/40 bg-adm-accent-soft px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-adm-accent">
            <span>{selectedIds.size} selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="underline font-medium hover:opacity-80"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBulkBusy}
              onClick={() => handleBulkStatus('contacted')}
            >
              Mark Contacted
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBulkBusy}
              onClick={() => handleBulkStatus('closed')}
            >
              Mark Closed
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBulkBusy}
              onClick={() => setConfirmBulkDelete(true)}
              className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Delete Selected
            </Button>
          </div>
        </div>
      )}

      {filteredLeads.length === 0 ? (
        <div className="adm-surface p-8 text-center space-y-3">
          <p className="text-sm text-adm-muted">No leads match your current filter.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
              setSourceFilter('all')
              setPage(1)
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset filters
          </Button>
        </div>
      ) : viewMode === 'visual' ? (
        /* Kanban Pipeline Board */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {(
            [
              {
                id: 'new' as const,
                title: 'New Inquiries',
                color: '#3b82f6',
                badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
              },
              {
                id: 'contacted' as const,
                title: 'Contacted',
                color: '#f59e0b',
                badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
              },
              {
                id: 'closed' as const,
                title: 'Closed / Won',
                color: '#10b981',
                badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
              },
            ] as const
          ).map((col) => {
            const colLeads = filteredLeads.filter((l) => {
              const st = l.status === 'contacted' || l.status === 'closed' ? l.status : 'new'
              return st === col.id
            })
            const colValue = colLeads.reduce((s, l) => s + Number(l.estimated_value || 0), 0)

            return (
              <section
                key={col.id}
                aria-label={col.title}
                className="adm-surface overflow-hidden flex flex-col"
              >
                <div className="h-1 w-full" style={{ backgroundColor: col.color }} />
                <div className="px-4 py-3 border-b border-adm-border bg-adm-surface-2/50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: col.color }}
                    />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-adm-text truncate">
                      {col.title}
                    </h3>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold adm-num ${col.badgeClass}`}
                    >
                      {colLeads.length}
                    </span>
                  </div>
                  {colValue > 0 && (
                    <span className="text-[11px] font-semibold text-adm-muted adm-num shrink-0">
                      ${colValue.toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="p-3 space-y-3 min-h-[160px]">
                  {colLeads.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-adm-border p-6 text-center text-xs text-adm-subtle">
                      No leads in {col.title.toLowerCase()}
                    </div>
                  ) : (
                    colLeads.map((lead) => {
                      const leadName = lead.name?.trim() || 'Unknown Contact'
                      const leadEmail = lead.email?.trim() || ''
                      const sourceKey = inferLeadSource(lead)
                      const sourceBadge = SOURCE_LABELS[sourceKey] || SOURCE_LABELS.other
                      const isBusy = updatingId === lead.id

                      return (
                        <article
                          key={lead.id}
                          className="group adm-visual-card p-3.5 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm"
                                style={{
                                  background: `linear-gradient(135deg, ${col.color}, var(--adm-accent))`,
                                }}
                              >
                                {leadName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => openLeadEditor(lead)}
                                  className="text-sm font-semibold text-adm-text hover:text-adm-accent transition-colors truncate block text-left max-w-full"
                                >
                                  {leadName}
                                </button>
                                <p className="text-[11px] text-adm-muted truncate">
                                  {lead.company || leadEmail || '—'}
                                </p>
                              </div>
                            </div>

                            {lead.estimated_value != null && Number(lead.estimated_value) > 0 && (
                              <span className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-500 adm-num shrink-0">
                                ${Number(lead.estimated_value).toLocaleString()}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${sourceBadge.className}`}
                            >
                              {sourceBadge.label}
                            </span>
                            <span className="text-adm-subtle adm-num ml-auto">
                              {formatLeadDate(lead.created_at)}
                            </span>
                          </div>

                          {lead.message && (
                            <p className="text-xs text-adm-muted line-clamp-2 leading-relaxed bg-adm-surface-2/60 rounded-lg p-2 border border-adm-border/60">
                              {lead.message}
                            </p>
                          )}

                          <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-adm-border">
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                className="h-7 px-2.5 text-[11px]"
                                onClick={() => openLeadEditor(lead)}
                              >
                                <FileEdit className="w-3 h-3 mr-1" />
                                Details
                              </Button>
                              {leadEmail && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7"
                                  aria-label={`Copy ${leadEmail}`}
                                  title="Copy email"
                                  onClick={() => handleCopyEmail(lead.id, leadEmail)}
                                >
                                  {copiedId === lead.id ? (
                                    <Check className="w-3 h-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </Button>
                              )}
                            </div>

                            {col.id === 'new' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(lead.id, 'contacted')}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-500 hover:bg-amber-500/20 transition-colors disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <>
                                    Contacted
                                    <ArrowRight className="w-3 h-3" />
                                  </>
                                )}
                              </button>
                            )}
                            {col.id === 'contacted' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(lead.id, 'closed')}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-500 hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    Mark Won
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </article>
                      )
                    })
                  )}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Select all toggle row */}
          <div className="flex items-center justify-between px-1 text-xs text-adm-muted">
            <button
              type="button"
              onClick={toggleSelectAllOnPage}
              className="inline-flex items-center gap-2 hover:text-adm-text transition-colors"
            >
              {allPageSelected ? (
                <CheckSquare className="w-4 h-4 text-adm-accent" />
              ) : (
                <Square className="w-4 h-4" />
              )}
              <span>{allPageSelected ? 'Deselect page' : 'Select all on page'}</span>
            </button>
            <span>
              {filteredLeads.length} matching lead{filteredLeads.length === 1 ? '' : 's'}
            </span>
          </div>

          {paginatedLeads.map((lead) => {
            const leadName = lead.name?.trim() || 'Unknown Contact'
            const leadEmail = lead.email?.trim() || ''
            const leadStatus =
              lead.status === 'contacted' || lead.status === 'closed' ? lead.status : 'new'
            const sourceKey = inferLeadSource(lead)
            const sourceBadge = SOURCE_LABELS[sourceKey] || SOURCE_LABELS.other
            const isSelected = selectedIds.has(lead.id)
            const barClass =
              leadStatus === 'new'
                ? 'bg-adm-accent'
                : leadStatus === 'contacted'
                ? 'bg-adm-warn-text'
                : 'bg-adm-success-text'

            return (
              <div
                key={lead.id}
                className={`adm-surface overflow-hidden transition-colors ${
                  isSelected ? 'ring-1 ring-adm-accent border-adm-accent/50' : ''
                }`}
              >
                <div className="flex flex-col md:flex-row">
                  <div className={`h-1.5 md:h-auto w-full md:w-1.5 shrink-0 ${barClass}`} />

                  <div className="flex-1 p-5 space-y-3 min-w-0">
                    <div className="flex flex-wrap justify-between items-start gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(lead.id)}
                          aria-label={isSelected ? `Deselect ${leadName}` : `Select ${leadName}`}
                          className="mt-1 text-adm-muted hover:text-adm-accent shrink-0"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-adm-accent" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-semibold text-adm-text break-words">
                              {leadName}
                            </h3>
                            <AdminStatusBadge status={leadStatus} />
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${sourceBadge.className}`}
                            >
                              {sourceBadge.label}
                            </span>
                            {lead.estimated_value != null && Number(lead.estimated_value) > 0 && (
                              <span className="inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                                ${Number(lead.estimated_value).toLocaleString()}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-adm-muted">
                            {leadEmail && (
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Mail className="w-3.5 h-3.5 text-adm-subtle shrink-0" />
                                <a
                                  href={`mailto:${leadEmail}`}
                                  className="hover:text-adm-text transition-colors truncate"
                                >
                                  {leadEmail}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyEmail(lead.id, leadEmail)}
                                  aria-label={`Copy ${leadEmail}`}
                                  title="Copy email"
                                  className="p-1 rounded text-adm-subtle hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
                                >
                                  {copiedId === lead.id ? (
                                    <Check className="w-3.5 h-3.5 text-adm-success-text" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            )}
                            {lead.phone && (
                              <div className="flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-adm-subtle shrink-0" />
                                <a
                                  href={`tel:${lead.phone}`}
                                  className="hover:text-adm-text transition-colors"
                                >
                                  {lead.phone}
                                </a>
                              </div>
                            )}
                            {lead.company && (
                              <div className="flex items-center gap-1.5">
                                <Building className="w-3.5 h-3.5 text-adm-subtle shrink-0" />
                                <span className="text-adm-text">{lead.company}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-xs font-mono text-adm-muted bg-adm-surface-2 px-2 py-1 rounded border border-adm-border">
                          {formatLeadDate(lead.created_at)}
                        </span>
                        {lead.next_follow_up_at && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                            <CalendarClock className="w-3 h-3" />
                            Follow-up: {formatLeadDate(lead.next_follow_up_at)}
                          </span>
                        )}
                      </div>
                    </div>

                    {lead.message && (
                      <div className="p-3.5 bg-adm-surface-2/60 rounded-lg border border-adm-border text-sm text-adm-text leading-relaxed whitespace-pre-wrap break-words">
                        {lead.message}
                      </div>
                    )}

                    {lead.notes && (
                      <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs text-adm-text flex items-start gap-2">
                        <StickyNote className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <p className="whitespace-pre-wrap break-words">{lead.notes}</p>
                      </div>
                    )}
                  </div>

                  <div className="bg-adm-surface-2/40 p-4 sm:p-5 flex flex-col sm:flex-row md:flex-col items-stretch sm:items-end md:items-stretch justify-between md:justify-center gap-2.5 border-t md:border-t-0 md:border-l border-adm-border md:w-56 shrink-0">
                    <div className="w-full space-y-1.5">
                      <label
                        htmlFor={`lead-status-${lead.id}`}
                        className="text-xs font-semibold text-adm-muted uppercase tracking-wider block"
                      >
                        Status
                      </label>
                      <select
                        id={`lead-status-${lead.id}`}
                        value={leadStatus}
                        disabled={updatingId === lead.id}
                        onChange={(e) =>
                          handleStatusChange(
                            lead.id,
                            e.target.value as 'new' | 'contacted' | 'closed'
                          )
                        }
                        className="adm-input"
                      >
                        <option value="new">New Lead</option>
                        <option value="contacted">Contacted</option>
                        <option value="closed">Closed / Won</option>
                      </select>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openLeadEditor(lead)}
                      className="w-full"
                    >
                      <FileEdit className="w-3.5 h-3.5 mr-1.5" />
                      CRM Notes &amp; Reply
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(lead)}
                      className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border w-full shrink-0"
                    >
                      <Trash2 className="w-4 h-4 mr-1.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {viewMode === 'list' && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-adm-muted">
          <span>
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, filteredLeads.length)} of {filteredLeads.length}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Prev
            </Button>
            <span className="font-mono px-2">
              Page {currentPage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Mini-CRM Lead Details & Quick Reply Dialog */}
      <Dialog
        open={Boolean(activeLead)}
        onOpenChange={(open) => {
          if (!open) setActiveLead(null)
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-xl rounded-2xl border border-adm-border bg-adm-surface text-adm-text shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
          {activeLead && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-adm-border pb-3">
                <div>
                  <DialogTitle className="text-lg font-bold text-adm-text">
                    {activeLead.name || 'Unknown Contact'}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-adm-muted mt-0.5">
                    {activeLead.email || 'No email'} {activeLead.company ? `• ${activeLead.company}` : ''}
                  </DialogDescription>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLead(null)}
                  className="p-1.5 rounded-lg text-adm-muted hover:text-adm-text hover:bg-adm-surface-2"
                  aria-label="Close lead details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Email Reply Templates */}
              {activeLead.email && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-adm-muted">
                    One-Click Email Reply Templates
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={buildMailtoHref(activeLead, 'discovery')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-adm-border bg-adm-surface-2 hover:border-adm-accent text-xs font-medium text-adm-text transition-colors"
                    >
                      <Send className="w-3 h-3 text-adm-accent" />
                      Discovery Call Invite
                    </a>
                    <a
                      href={buildMailtoHref(activeLead, 'proposal')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-adm-border bg-adm-surface-2 hover:border-adm-accent text-xs font-medium text-adm-text transition-colors"
                    >
                      <Send className="w-3 h-3 text-adm-accent" />
                      Proposal Ready
                    </a>
                    <a
                      href={buildMailtoHref(activeLead, 'followup')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-adm-border bg-adm-surface-2 hover:border-adm-accent text-xs font-medium text-adm-text transition-colors"
                    >
                      <Send className="w-3 h-3 text-adm-accent" />
                      Gentle Follow-Up
                    </a>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveDetails} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="crm-status" className="adm-label">
                      Pipeline Status
                    </label>
                    <select
                      id="crm-status"
                      value={crmStatus}
                      onChange={(e) =>
                        setCrmStatus(e.target.value as 'new' | 'contacted' | 'closed')
                      }
                      className="adm-input"
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Contacted</option>
                      <option value="closed">Closed / Won</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="crm-value" className="adm-label">
                      Estimated Deal Value (USD)
                    </label>
                    <input
                      id="crm-value"
                      type="number"
                      min="0"
                      step="50"
                      value={crmValue}
                      onChange={(e) => setCrmValue(e.target.value)}
                      placeholder="e.g. 2500"
                      className="adm-input"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="crm-followup" className="adm-label">
                    Next Follow-Up Reminder
                  </label>
                  <input
                    id="crm-followup"
                    type="datetime-local"
                    value={crmFollowUp}
                    onChange={(e) => setCrmFollowUp(e.target.value)}
                    className="adm-input"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="crm-notes" className="adm-label">
                    Internal CRM Notes
                  </label>
                  <textarea
                    id="crm-notes"
                    rows={4}
                    value={crmNotes}
                    onChange={(e) => setCrmNotes(e.target.value)}
                    placeholder="Call summary, CRM stack, budget signals, next actions..."
                    className="adm-input"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-adm-border">
                  <Button type="button" variant="outline" onClick={() => setActiveLead(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSavingDetails}>
                    {isSavingDetails ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-1.5" />
                        Save CRM Details
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete lead?"
        description={`This will permanently delete the lead from "${deleteTarget?.name || deleteTarget?.email || 'this contact'}".`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminConfirmDialog
        open={confirmBulkDelete}
        title={`Delete ${selectedIds.size} selected lead${selectedIds.size === 1 ? '' : 's'}?`}
        description="This action cannot be undone and will permanently remove all selected leads."
        confirmLabel="Delete Selected"
        destructive
        loading={isBulkBusy}
        onConfirm={handleBulkDelete}
        onCancel={() => setConfirmBulkDelete(false)}
      />
    </div>
  )
}
