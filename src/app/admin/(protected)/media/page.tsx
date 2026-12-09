import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import { listMediaFiles } from './actions'
import { MediaLibraryClient } from './MediaLibraryClient'

export const dynamic = 'force-dynamic'

export default async function MediaLibraryPage() {
  const { data: assets, error } = await listMediaFiles()

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Media Library"
        description="Inspect uploaded images, audio calls, and videos across Supabase Storage and clean up orphaned files."
      />

      {error && <AdminErrorBanner title="Failed to load media library" message={error} />}

      <MediaLibraryClient initialAssets={assets} />
    </div>
  )
}
