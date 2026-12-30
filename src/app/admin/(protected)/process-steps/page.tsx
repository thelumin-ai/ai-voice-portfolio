import Link from 'next/link'
import { Info, PlusCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import { DEFAULT_PROCESS_STEPS_SEED } from '@/lib/content/defaults'
import { isLegacyVoiceOnlyProcessSteps } from '@/lib/content/polish'
import { getProcessSteps } from './actions'
import { SortableList } from './SortableList'
import { SeedProcessStepsButton, UpgradeProcessStepsButton } from './SeedProcessStepsButton'

export const dynamic = 'force-dynamic'

export default async function ProcessStepsAdminPage() {
  const { data: steps, error } = await getProcessSteps()
  const items = steps || []
  const hasPublished = items.some((s) => s.status === 'published')
  const hasLegacyVoiceSteps = isLegacyVoiceOnlyProcessSteps(items)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Process Steps"
        description="Manage your agency workflow timeline and delivery stages."
        actions={
          <>
            <SeedProcessStepsButton />
            <Button asChild>
              <Link href="/admin/process-steps/new">
                <PlusCircle className="w-4 h-4 mr-2" />
                Add Step
              </Link>
            </Button>
          </>
        }
      />

      {error && <AdminErrorBanner title="Failed to load process steps" message={error} />}

      {!error && !hasPublished && (
        <div className="rounded-xl border border-adm-info-border bg-adm-info-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-adm-info-text">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              <strong>Public homepage is showing the {DEFAULT_PROCESS_STEPS_SEED.length} built-in default workflow steps</strong> because this database table has no published entries yet. Import them to edit, reorder, or customize what appears live.
            </p>
          </div>
          <div className="shrink-0">
            <SeedProcessStepsButton />
          </div>
        </div>
      )}

      {!error && hasLegacyVoiceSteps && (
        <div className="rounded-xl border border-adm-warn-border bg-adm-warn-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-adm-warn-text">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              <strong>Legacy voice-only process steps detected.</strong> Your public homepage is currently showing the updated 5-step end-to-end systems process automatically. Click <strong>Upgrade Legacy Steps</strong> to sync those updated steps into Supabase so you can customize them here.
            </p>
          </div>
          <div className="shrink-0">
            <UpgradeProcessStepsButton />
          </div>
        </div>
      )}

      <div className="adm-surface adm-card-pad">
        <SortableList initialItems={items} hasFetchError={Boolean(error)} />
      </div>
    </div>
  )
}
