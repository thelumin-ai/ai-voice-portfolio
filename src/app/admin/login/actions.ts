'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAdminUser } from '@/lib/auth/admin'
import { checkRateLimitAsync } from '@/lib/server/rateLimit'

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

  const [ipLimit, emailLimit] = await Promise.all([
    checkRateLimitAsync(`admin-login:ip:${ip}`, 10, 15 * 60_000),
    checkRateLimitAsync(`admin-login:email:${email}`, 8, 15 * 60_000),
  ])

  if (!ipLimit.allowed || !emailLimit.allowed) {
    return { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' }
  }

  const supabase = await createClient()
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error || !authData.user) {
    return { error: 'Invalid email or password.' }
  }

  if (!isAdminUser(authData.user)) {
    await supabase.auth.signOut()
    return { error: 'This account is not authorized for admin access.' }
  }

  revalidatePath('/admin', 'layout')
  redirect('/admin/dashboard')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/admin', 'layout')
  redirect('/admin/login')
}
