import Link from 'next/link'
import { Info, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import { getUseCases } from './actions'
import { UseCasesList } from './UseCasesList'
import { SeedUseCasesButton } from './SeedUseCasesButton'

export const dynamic = 'force-dynamic'

export default async function UseCasesPage() {
  const { data: usecases, error } = await getUseCases()
  const rows = usecases || []
  const publishedCount = rows.filter((row) => row.status === 'published').length

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Use Cases"
        description="Manage your dedicated industry and capability landing pages, deep-dive narratives, scenarios, and sample call transcripts."
        actions={
          <>
            <SeedUseCasesButton />
            <Button asChild>
              <Link href="/admin/use-cases/new">
                <Plus className="w-4 h-4 mr-2" />
                Add Use Case
              </Link>
            </Button>
          </>
        }
      />

      {error && <AdminErrorBanner title="Failed to load use cases" message={error} />}

      {!error && publishedCount === 0 && (
        <div className="rounded-xl border border-adm-accent/30 bg-adm-accent-soft/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Info className="w-5 h-5 text-adm-accent shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-adm-text">
                Your live website is currently displaying the 12 built-in starter use cases.
              </p>
              <p className="text-adm-muted mt-0.5">
                Click &ldquo;Import Live Site Defaults&rdquo; above to load all 12 industry &amp;
                capability pages into your database so you can edit every section, scenario, and
                transcript directly.
              </p>
            </div>
          </div>
          <SeedUseCasesButton />
        </div>
      )}

      <UseCasesList initialItems={rows} hasFetchError={Boolean(error)} />
    </div>
  )
}
