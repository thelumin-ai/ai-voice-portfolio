import Link from 'next/link'
import { Info, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import { DEFAULT_SERVICES_SEED } from '@/lib/content/defaults'
import { getServices } from './actions'
import { ServicesList } from './ServicesList'
import { SeedServicesButton } from './SeedServicesButton'

export const dynamic = 'force-dynamic'

export default async function ServicesPage() {
  const { data: services, error } = await getServices()
  const items = services || []
  const hasPublished = items.some((s) => s.status === 'published')

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Services & Solutions"
        description="Manage the core offerings and capability cards showcased on your homepage."
        actions={
          <>
            <SeedServicesButton />
            <Button asChild>
              <Link href="/admin/services/new">
                <Plus className="w-4 h-4 mr-2" />
                Add Service
              </Link>
            </Button>
          </>
        }
      />

      {error && <AdminErrorBanner title="Failed to load services" message={error} />}

      {!error && !hasPublished && (
        <div className="rounded-xl border border-adm-info-border bg-adm-info-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-adm-info-text">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              <strong>Public homepage is showing the {DEFAULT_SERVICES_SEED.length} built-in default services</strong> because this database table has no published entries yet. Import them to edit, reorder, or customize what appears live.
            </p>
          </div>
          <div className="shrink-0">
            <SeedServicesButton />
          </div>
        </div>
      )}

      <div className="adm-surface adm-card-pad">
        <ServicesList initialItems={items} hasFetchError={Boolean(error)} />
      </div>
    </div>
  )
}
