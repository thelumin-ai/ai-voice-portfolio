import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import ContentForm from './ContentForm'
import { getAdminContentSettings } from './actions'

export const dynamic = 'force-dynamic'

export default async function ContentPage() {
  const { error, ...initialContent } = await getAdminContentSettings()

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Content Editor"
        description="Edit every homepage section, global Navbar/Footer/Chatbot copy, Sub-Page headings & CTAs (Blog, Portfolio, Playground, Use Cases), plus Privacy Policy and Terms of Service."
      />

      {error && <AdminErrorBanner title="Failed to load content settings" message={error} />}

      <ContentForm initialContent={initialContent} />
    </div>
  )
}
