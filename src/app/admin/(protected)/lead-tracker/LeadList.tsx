'use client'

import { useState } from 'react'
import {
  Building,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Mail,
  Phone,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AdminConfirmDialog,
  AdminEmptyState,
  AdminStatusBadge,
} from '@/components/admin/AdminStates'
import { useAdminToast } from '@/components/admin/AdminToast'
import { deleteLead, updateLeadStatus } from './actions'

interface Lead {
  id: string
  name?: string | null
  email?: string | null
  phone?: string | null
  company?: string | null
  message?: string | null
  status?: 'new' | 'contacted' | 'closed' | string | null
  created_at?: string | null
}

const PAGE_SIZE = 10

function formatLeadDate(raw: string | null | undefined): string {
  if (!raw) return '—'
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

function escapeCsvCell(value: string | null | undefined): string {
  const str = (value ?? '').replace(/\r?\n/g, ' ')
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function LeadList({
  initialLeads,
  hasFetchError = false,
}: {
  initialLeads: Lead[]
  hasFetchError?: boolean
}) {
  const [leads, setLeads] = useState(initialLeads)
  const [prevInitial, setPrevInitial] = useState(initialLeads)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'contacted' | 'closed'>('all')
  const [page, setPage] = useState(1)
  const toast = useAdminToast()

  if (prevInitial !== initialLeads) {
    setPrevInitial(initialLeads)
    setLeads(initialLeads)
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
        toast.success(`Deleted lead "${deleteTarget.name || deleteTarget.email || ''}"`)
        setDeleteTarget(null)
      } else {
        toast.error(result.error || 'Failed to delete lead')
      }
    } catch {
      toast.error('Failed to delete lead')
    } finally {
      setIsDeleting(false)
    }
  }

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
          description="Inbound submissions from your website contact form or cost estimator will appear here."
        />
      </div>
    )
  }

  const counts = leads.reduce(
    (acc, lead) => {
      const st = (lead.status || 'new').toLowerCase()
      if (st === 'contacted') acc.contacted += 1
      else if (st === 'closed') acc.closed += 1
      else acc.new += 1
      return acc
    },
    { new: 0, contacted: 0, closed: 0 }
  )

  const query = searchQuery.trim().toLowerCase()
  const filteredLeads = leads.filter((lead) => {
    const normalizedStatus = (lead.status || 'new').toLowerCase()
    if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false
    if (!query) return true
    return (
      (lead.name || '').toLowerCase().includes(query) ||
      (lead.email || '').toLowerCase().includes(query) ||
      (lead.company || '').toLowerCase().includes(query) ||
      (lead.message || '').toLowerCase().includes(query)
    )
  })

  const handleExportCsv = () => {
    const header = ['Name', 'Email', 'Phone', 'Company', 'Status', 'Created', 'Message']
    const rows = filteredLeads.map((lead) => [
      escapeCsvCell(lead.name),
      escapeCsvCell(lead.email),
      escapeCsvCell(lead.phone),
      escapeCsvCell(lead.company),
      escapeCsvCell(lead.status || 'new'),
      escapeCsvCell(lead.created_at),
      escapeCsvCell(lead.message),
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

  const filterPills: Array<{ id: 'all' | 'new' | 'contacted' | 'closed'; label: string; count: number }> = [
    { id: 'all', label: 'All', count: leads.length },
    { id: 'new', label: 'New', count: counts.new },
    { id: 'contacted', label: 'Contacted', count: counts.contacted },
    { id: 'closed', label: 'Closed / Won', count: counts.closed },
  ]

  return (
    <div className="space-y-4">
      <div className="adm-surface p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search leads by name, email, company, or message..."
              className="adm-input pl-9"
            />
          </div>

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
      </div>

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
              setPage(1)
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedLeads.map((lead) => {
            const leadName = lead.name?.trim() || 'Unknown Contact'
            const leadEmail = lead.email?.trim() || ''
            const leadStatus =
              lead.status === 'contacted' || lead.status === 'closed' ? lead.status : 'new'
            const barClass =
              leadStatus === 'new'
                ? 'bg-adm-accent'
                : leadStatus === 'contacted'
                ? 'bg-adm-warn-text'
                : 'bg-adm-success-text'

            return (
              <div key={lead.id} className="adm-surface overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className={`h-1.5 md:h-auto w-full md:w-1.5 shrink-0 ${barClass}`} />

                  <div className="flex-1 p-5 space-y-3 min-w-0">
                    <div className="flex flex-wrap justify-between items-start gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-lg font-semibold text-adm-text break-words">
                            {leadName}
                          </h3>
                          <AdminStatusBadge status={leadStatus} />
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
                      <span className="text-xs font-mono text-adm-muted bg-adm-surface-2 px-2 py-1 rounded border border-adm-border shrink-0">
                        {formatLeadDate(lead.created_at)}
                      </span>
                    </div>

                    {lead.message && (
                      <div className="p-3.5 bg-adm-surface-2/60 rounded-lg border border-adm-border text-sm text-adm-text leading-relaxed whitespace-pre-wrap break-words">
                        {lead.message}
                      </div>
                    )}
                  </div>

                  <div className="bg-adm-surface-2/40 p-4 sm:p-5 flex flex-col sm:flex-row md:flex-col items-stretch sm:items-end md:items-stretch justify-between md:justify-center gap-3 border-t md:border-t-0 md:border-l border-adm-border md:w-52 shrink-0">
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

      {totalPages > 1 && (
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

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete lead?"
        description={`This will permanently delete the lead from "${deleteTarget?.name || deleteTarget?.email || 'this contact'}".`}
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
