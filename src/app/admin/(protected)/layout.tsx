import { redirect } from 'next/navigation'
import { getAdminNewLeadsCount, requireAdmin } from '@/lib/auth/admin'
import { getPublicSiteSettings } from '@/lib/data/public'
import type { AdminBranding } from '@/lib/types'
import { AdminShell } from './AdminShell'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const auth = await requireAdmin()

  if (auth.error || !auth.user) {
    redirect('/admin/login')
  }

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())

  let branding: AdminBranding = {
    brandName: 'Admin Panel',
    brandSubtitle: 'Dashboard Console',
    logoUrl: '',
  }

  let newLeadsCount = 0

  try {
    const [{ data: settings }, leadsCountRes] = await Promise.all([
      getPublicSiteSettings(),
      getAdminNewLeadsCount(),
    ])
    if (settings) {
      branding = {
        brandName: settings.admin_brand_name?.trim() || 'Admin Panel',
        brandSubtitle: settings.admin_brand_subtitle?.trim() || 'Dashboard Console',
        logoUrl: settings.admin_logo_url?.trim() || '',
      }
    }
    if (!leadsCountRes.error) {
      newLeadsCount = leadsCountRes.count
    }
  } catch {
    // Use default branding cleanly if tables have not been initialized yet
  }

  return (
    <AdminShell
      userEmail={auth.user.email || ''}
      branding={branding}
      newLeadsCount={newLeadsCount}
      missingJwtAdminRole={!auth.hasJwtAdminRole}
      hasServiceRole={hasServiceRole}
    >
      {children}
    </AdminShell>
  )
}
