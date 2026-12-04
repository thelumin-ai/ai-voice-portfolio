'use server'

import { createPublicClient } from '@/lib/supabase/public'
import { playgroundAppSchema, PlaygroundAppFormValues } from '@/lib/validations/playground'
import { reorderItemsSchema } from '@/lib/validations/reorder'
import { requireAdmin } from '@/lib/auth/admin'
import { revalidatePath } from 'next/cache'

const ICON_MAP_SETTING_KEY = 'playground_app_icons'

type SupabaseLike = Awaited<ReturnType<typeof requireAdmin>>['supabase']

async function readPlaygroundIconMap(
  supabase: ReturnType<typeof createPublicClient> | NonNullable<SupabaseLike>
): Promise<Record<string, string>> {
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', ICON_MAP_SETTING_KEY)
      .maybeSingle()

    if (!error && data?.setting_value && typeof data.setting_value === 'object') {
      return data.setting_value as Record<string, string>
    }
  } catch {
    // Gracefully return empty map if site_settings isn't initialized yet
  }
  return {}
}

async function writePlaygroundIconEntry(
  supabase: NonNullable<SupabaseLike>,
  appId: string,
  iconName?: string | null
) {
  try {
    const currentMap = await readPlaygroundIconMap(supabase)
    const nextMap = { ...currentMap }
    const clean = (iconName || '').trim()
    if (clean) {
      nextMap[appId] = clean
    } else {
      delete nextMap[appId]
    }
    await supabase.from('site_settings').upsert(
      {
        setting_key: ICON_MAP_SETTING_KEY,
        setting_value: nextMap,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_key' }
    )
  } catch (err) {
    console.error('Error persisting playground icon preference:', err)
  }
}

function isMissingIconColumnError(message?: string | null): boolean {
  const lower = (message || '').toLowerCase()
  return lower.includes('icon_name') && (lower.includes('column') || lower.includes('schema cache'))
}

export async function getPublishedPlaygroundApps() {
  try {
    const supabase = createPublicClient()
    const [{ data, error }, iconMap] = await Promise.all([
      supabase
        .from('playground_apps')
        .select('*')
        .eq('status', 'published')
        .order('display_order', { ascending: true }),
      readPlaygroundIconMap(supabase),
    ])

    if (error) {
      console.error('Error fetching published playground apps:', error)
      return { error: 'Failed to fetch playground apps' }
    }

    const hydrated = (data || []).map((row) => ({
      ...row,
      icon_name: (row as { icon_name?: string | null }).icon_name || iconMap[row.id] || '',
    }))

    return { data: hydrated }
  } catch (error) {
    console.error('Error fetching published playground apps:', error)
    return { error: 'Failed to fetch playground apps' }
  }
}

export async function getPlaygroundApps() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const [{ data, error }, iconMap] = await Promise.all([
    auth.supabase
      .from('playground_apps')
      .select('*')
      .order('display_order', { ascending: true }),
    readPlaygroundIconMap(auth.supabase),
  ])

  if (error) {
    console.error('Error fetching playground apps:', error)
    return { error: error.message || 'Failed to fetch playground apps' }
  }

  const hydrated = (data || []).map((row) => ({
    ...row,
    icon_name: (row as { icon_name?: string | null }).icon_name || iconMap[row.id] || '',
  }))

  return { data: hydrated }
}

export async function getPlaygroundApp(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const [{ data, error }, iconMap] = await Promise.all([
    auth.supabase.from('playground_apps').select('*').eq('id', id).single(),
    readPlaygroundIconMap(auth.supabase),
  ])

  if (error) {
    console.error('Error fetching playground app:', error)
    return { error: error.message || 'Failed to fetch playground app' }
  }

  return {
    data: data
      ? {
          ...data,
          icon_name: (data as { icon_name?: string | null }).icon_name || iconMap[data.id] || '',
        }
      : data,
  }
}

export async function createPlaygroundApp(data: PlaygroundAppFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = playgroundAppSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid playground app data' }
  }

  const validatedData = parsed.data
  const basePayload = {
    title: validatedData.title,
    description: validatedData.description,
    category: validatedData.category,
    embed_url: validatedData.embed_url,
    status: validatedData.status,
    display_order: validatedData.display_order,
  }

  let createdId: string | null = null
  let insertResult = await auth.supabase
    .from('playground_apps')
    .insert([{ ...basePayload, icon_name: validatedData.icon_name || null }])
    .select('id')
    .single()

  if (insertResult.error && isMissingIconColumnError(insertResult.error.message)) {
    insertResult = await auth.supabase
      .from('playground_apps')
      .insert([basePayload])
      .select('id')
      .single()
  }

  if (insertResult.error) {
    console.error('Error creating playground app:', insertResult.error)
    return { error: insertResult.error.message }
  }

  createdId = insertResult.data?.id || null
  if (createdId && validatedData.icon_name) {
    await writePlaygroundIconEntry(auth.supabase, createdId, validatedData.icon_name)
  }

  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return { success: true }
}

export async function updatePlaygroundApp(id: string, data: PlaygroundAppFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = playgroundAppSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid playground app data' }
  }

  const validatedData = parsed.data
  const basePayload = {
    title: validatedData.title,
    description: validatedData.description,
    category: validatedData.category,
    embed_url: validatedData.embed_url,
    status: validatedData.status,
    display_order: validatedData.display_order,
  }

  let { error } = await auth.supabase
    .from('playground_apps')
    .update({ ...basePayload, icon_name: validatedData.icon_name || null })
    .eq('id', id)

  if (error && isMissingIconColumnError(error.message)) {
    const retry = await auth.supabase
      .from('playground_apps')
      .update(basePayload)
      .eq('id', id)
    error = retry.error
  }

  if (error) {
    console.error('Error updating playground app:', error)
    return { error: error.message }
  }

  await writePlaygroundIconEntry(auth.supabase, id, validatedData.icon_name || '')

  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return { success: true }
}

export async function deletePlaygroundApp(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { error } = await auth.supabase.from('playground_apps').delete().eq('id', id)

  if (error) {
    console.error('Error deleting playground app:', error)
    return { error: error.message }
  }

  await writePlaygroundIconEntry(auth.supabase, id, '')

  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return { success: true }
}

export async function updatePlaygroundOrder(items: { id: string; display_order: number }[]) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = reorderItemsSchema.safeParse(items)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid reorder payload' }
  }

  const results = await Promise.all(
    parsed.data.map((item) =>
      auth.supabase!
        .from('playground_apps')
        .update({ display_order: item.display_order })
        .eq('id', item.id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) {
    console.error('Error updating order:', failed.error)
    return { error: failed.error.message || 'Failed to update order' }
  }

  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return { success: true }
}
