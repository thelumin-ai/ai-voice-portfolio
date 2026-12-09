'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAdminUser } from '@/lib/auth/admin'
import { checkRateLimitBuckets } from '@/lib/server/rateLimit'
import { logEvent, recordAdminAuditLog } from '@/lib/server/logger'

export async function login(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase()
  const password = String(formData.get('password') || '')

  if (!email || !password) {
    return { error: 'Email and password are required.' }
  }

  const hdrs = await headers()
  const ip =
    hdrs.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    hdrs.get('x-real-ip')?.trim() ||
    'unknown'

  // Throttle on IP + (IP, email) pair so external actors knowing the admin email
  // cannot lock out the legitimate admin from a different IP, while still capping
  // distributed brute-force attempts at a high global ceiling.
  const rl = await checkRateLimitBuckets([
    { key: `admin-login:ip:${ip}`, limit: 10, windowMs: 15 * 60_000 },
    { key: `admin-login:pair:${ip}:${email}`, limit: 6, windowMs: 15 * 60_000 },
    { key: `admin-login:email-global:${email}`, limit: 30, windowMs: 15 * 60_000 },
  ])

  if (!rl.allowed) {
    logEvent('warn', 'admin.login.rate_limited', { ip })
    return { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' }
  }

  const supabase = await createClient()
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error || !authData.user || !isAdminUser(authData.user)) {
    if (authData.user && !isAdminUser(authData.user)) {
      await supabase.auth.signOut()
      logEvent('warn', 'admin.login.unauthorized_account', { ip })
    } else {
      logEvent('warn', 'admin.login.failed', { ip })
    }
    // Uniform response prevents enumerating valid non-admin accounts
    return { error: 'Invalid email or password.' }
  }

  await recordAdminAuditLog({
    actorId: authData.user.id,
    actorEmail: authData.user.email,
    action: 'admin.login',
    resourceType: 'session',
    metadata: { ip },
  })

  revalidatePath('/admin', 'layout')
  redirect('/admin/dashboard')
}

export async function logout() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) {
    await recordAdminAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: 'admin.logout',
      resourceType: 'session',
    })
  }
  await supabase.auth.signOut()
  revalidatePath('/admin', 'layout')
  redirect('/admin/login')
}
