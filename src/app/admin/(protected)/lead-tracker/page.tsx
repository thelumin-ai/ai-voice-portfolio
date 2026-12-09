import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import { getLeads } from './actions'
import { LeadList } from './LeadList'

export const dynamic = 'force-dynamic'

export default async function LeadTrackerAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; lead?: string }>
}) {
  const [{ data: leads, error }, resolvedParams] = await Promise.all([
    getLeads(),
    searchParams,
  ])

  const initialStatus =
    resolvedParams.status === 'new' ||
    resolvedParams.status === 'contacted' ||
    resolvedParams.status === 'closed'
      ? resolvedParams.status
      : 'all'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Lead Tracker & CRM"
        description="Qualify inbound inquiries, track deal values and follow-ups, send quick replies, or export to CSV."
      />

      {error && <AdminErrorBanner title="Failed to load leads" message={error} />}

      <LeadList
        initialLeads={leads || []}
        hasFetchError={Boolean(error)}
        initialStatusFilter={initialStatus}
        initialLeadId={resolvedParams.lead || null}
      />
    </div>
  )
}
