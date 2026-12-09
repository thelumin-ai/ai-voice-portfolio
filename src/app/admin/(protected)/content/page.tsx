import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import ContentForm from './ContentForm'
import { getAdminContentSettings } from './actions'

export const dynamic = 'force-dynamic'

export default async function ContentPage() {
  const { error, ...initialContent } = await getAdminContentSettings()

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <AdminPageHeader
        title="Content Editor"
        description="Edit every homepage section—Hero, Proof Metrics, Problem, Section Headings, Project Estimator, ROI Calculator, About, FAQ, Consultation copy, plus global Navbar, Footer, and Chatbot settings."
      />

      {error && <AdminErrorBanner title="Failed to load content settings" message={error} />}

      <ContentForm initialContent={initialContent} />
    </div>
  )
}
