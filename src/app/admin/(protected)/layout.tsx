import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { hasAdminJwtRole, isAdminUser } from '@/lib/auth/admin'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { getPublicSiteSettings } from '@/lib/data/public'
import type { AdminBranding } from '@/lib/types'
import { AdminShell } from './AdminShell'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!isAdminUser(user)) {
    redirect('/admin/login')
  }

  const hasJwtAdminRole = hasAdminJwtRole(user)
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())
  const adminDb = hasServiceRole ? createServerSupabaseAdminClient() : supabase

  let branding: AdminBranding = {
    brandName: 'Admin Panel',
    brandSubtitle: 'Dashboard Console',
    logoUrl: '',
  }

  let newLeadsCount = 0

  try {
    const [{ data: settings }, leadsCountRes] = await Promise.all([
      getPublicSiteSettings(),
      adminDb
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new'),
    ])
    if (settings) {
      branding = {
        brandName: settings.admin_brand_name?.trim() || 'Admin Panel',
        brandSubtitle: settings.admin_brand_subtitle?.trim() || 'Dashboard Console',
        logoUrl: settings.admin_logo_url?.trim() || '',
      }
    }
    if (typeof leadsCountRes.count === 'number') {
      newLeadsCount = leadsCountRes.count
    }
  } catch {
    // Use default branding cleanly if tables have not been initialized yet
  }

  return (
    <AdminShell
      userEmail={user?.email || ''}
      branding={branding}
      newLeadsCount={newLeadsCount}
      missingJwtAdminRole={!hasJwtAdminRole}
      hasServiceRole={hasServiceRole}
    >
      {children}
    </AdminShell>
  )
}
