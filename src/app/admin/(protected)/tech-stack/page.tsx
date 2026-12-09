import Link from 'next/link'
import { Info, PlusCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import { DEFAULT_TECH_STACK_SEED } from '@/lib/content/defaults'
import { getTechStack } from './actions'
import { SortableList } from './SortableList'
import { SeedTechStackButton } from './SeedTechStackButton'

export const dynamic = 'force-dynamic'

export default async function TechStackAdminPage() {
  const { data: techStack, error } = await getTechStack()
  const items = techStack || []
  const hasPublished = items.some((t) => t.status === 'published')

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Tech Stack"
        description="Manage the tools, voice platforms, and AI frameworks displayed on your site."
        actions={
          <>
            <SeedTechStackButton />
            <Button asChild>
              <Link href="/admin/tech-stack/new">
                <PlusCircle className="w-4 h-4 mr-2" />
                Add Tool
              </Link>
            </Button>
          </>
        }
      />

      {error && <AdminErrorBanner title="Failed to load tech stack" message={error} />}

      {!error && !hasPublished && (
        <div className="rounded-xl border border-adm-info-border bg-adm-info-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-adm-info-text">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              <strong>Public homepage is showing the {DEFAULT_TECH_STACK_SEED.length} built-in default tools across 5 categories</strong> because this database table has no published entries yet. Import them to edit, upload logos, reorder, or customize what appears live.
            </p>
          </div>
          <div className="shrink-0">
            <SeedTechStackButton />
          </div>
        </div>
      )}

      <div className="adm-surface adm-card-pad">
        <SortableList initialItems={items} hasFetchError={Boolean(error)} />
      </div>
    </div>
  )
}
