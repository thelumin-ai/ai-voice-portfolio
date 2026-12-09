import Link from 'next/link'
import { Info, PlusCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import { DEFAULT_TESTIMONIALS_SEED } from '@/lib/content/defaults'
import { getAdminTestimonials } from './actions'
import { SortableList } from './SortableList'
import { SeedButton } from './SeedButton'

export const dynamic = 'force-dynamic'

export default async function TestimonialsAdminPage() {
  const { data: testimonials, error } = await getAdminTestimonials()
  const items = testimonials || []
  const hasPublished = items.some((t) => t.status === 'published')

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Testimonials"
        description="Manage client reviews, ratings, and social proof."
        actions={
          <>
            <SeedButton />
            <Button asChild>
              <Link href="/admin/testimonials/new">
                <PlusCircle className="w-4 h-4 mr-2" />
                Add Testimonial
              </Link>
            </Button>
          </>
        }
      />

      {error && <AdminErrorBanner title="Failed to load testimonials" message={error} />}

      {!error && !hasPublished && (
        <div className="rounded-xl border border-adm-info-border bg-adm-info-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-adm-info-text">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              <strong>Public homepage is showing the {DEFAULT_TESTIMONIALS_SEED.length} built-in starter testimonials</strong> because this database table has no published entries yet. Import them to edit or replace them with your client reviews.
            </p>
          </div>
          <div className="shrink-0">
            <SeedButton />
          </div>
        </div>
      )}

      <div className="adm-surface adm-card-pad">
        <SortableList initialItems={items} hasFetchError={Boolean(error)} />
      </div>
    </div>
  )
}
