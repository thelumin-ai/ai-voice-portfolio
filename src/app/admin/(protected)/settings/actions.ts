'use server'

import { settingsSchema, SettingsFormValues } from '@/lib/validations/settings'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { encryptSecret } from '@/lib/server/crypto'
import { invalidateServerApiKeysCache } from '@/lib/server/secrets'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { recordAdminAuditLog } from '@/lib/server/logger'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  isMissingColumnError,
} from '@/lib/server/adminMutations'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const PUBLIC_SETTING_KEYS = [
  'contact_email',
  'footer_text',
  'admin_brand_name',
  'admin_brand_subtitle',
  'admin_logo_url',
  'social_links',
  'profile_image_url',
  'consultation_provider',
  'consultation_link_upwork',
  'consultation_link_fiverr',
  'consultation_link_calendly',
  'vapi_public_key',
] as const

const SECRET_SETTING_KEYS = [
  'openai_api_key',
  'anthropic_api_key',
  'gemini_api_key',
  'openrouter_api_key',
  'retell_api_key',
  'elevenlabs_api_key',
] as const

export type SecretSettingKey = (typeof SECRET_SETTING_KEYS)[number]
export type ConfiguredSecretsMap = Record<SecretSettingKey, boolean>

const ALL_SETTING_KEYS = [...PUBLIC_SETTING_KEYS, ...SECRET_SETTING_KEYS] as const

function buildConfiguredSecretsMap(
  rows: Array<{ setting_key: string; setting_value: unknown }> | null
): ConfiguredSecretsMap {
  const map: ConfiguredSecretsMap = {
    openai_api_key: false,
    anthropic_api_key: false,
    gemini_api_key: false,
    openrouter_api_key: false,
    retell_api_key: false,
    elevenlabs_api_key: false,
  }
  rows?.forEach((row) => {
    const val =
      typeof row.setting_value === 'string'
        ? row.setting_value.trim()
        : String(row.setting_value || '').trim()
    if (!val) return
    if (row.setting_key in map) {
      map[row.setting_key as SecretSettingKey] = true
    }
  })
  return map
}

function buildSettingsObject(
  rows: Array<{ setting_key: string; setting_value: unknown }> | null
): SettingsFormValues {
  const settingsObj: SettingsFormValues = {
    contact_email: '',
    footer_text: '',
    admin_brand_name: '',
    admin_brand_subtitle: '',
    admin_logo_url: '',
    social_links: {
      twitter: '',
      linkedin: '',
      github: '',
      tiktok: '',
      instagram: '',
      youtube: '',
    },
    profile_image_url: '',
    consultation_provider: 'internal',
    consultation_link_upwork: '',
    consultation_link_fiverr: '',
    consultation_link_calendly: '',
    openai_api_key: '',
    anthropic_api_key: '',
    gemini_api_key: '',
    openrouter_api_key: '',
    vapi_public_key: '',
    retell_api_key: '',
    elevenlabs_api_key: '',
  }

  rows?.forEach((row) => {
    const val = row.setting_value
    if (row.setting_key === 'contact_email') settingsObj.contact_email = String(val || '')
    if (row.setting_key === 'footer_text') settingsObj.footer_text = String(val || '')
    if (row.setting_key === 'admin_brand_name') settingsObj.admin_brand_name = String(val || '')
    if (row.setting_key === 'admin_brand_subtitle')
      settingsObj.admin_brand_subtitle = String(val || '')
    if (row.setting_key === 'admin_logo_url') settingsObj.admin_logo_url = String(val || '')
    if (row.setting_key === 'social_links' && val && typeof val === 'object') {
      settingsObj.social_links = {
        ...settingsObj.social_links,
        ...(val as Record<string, string>),
      }
    }
    if (row.setting_key === 'profile_image_url')
      settingsObj.profile_image_url = String(val || '')
    if (row.setting_key === 'consultation_provider') {
      const p = String(val || 'internal')
      settingsObj.consultation_provider =
        p === 'upwork' || p === 'fiverr' || p === 'calendly' || p === 'internal'
          ? p
          : 'internal'
    }
    if (row.setting_key === 'consultation_link_upwork')
      settingsObj.consultation_link_upwork = String(val || '')
    if (row.setting_key === 'consultation_link_fiverr')
      settingsObj.consultation_link_fiverr = String(val || '')
    if (row.setting_key === 'consultation_link_calendly')
      settingsObj.consultation_link_calendly = String(val || '')
    if (row.setting_key === 'vapi_public_key') settingsObj.vapi_public_key = String(val || '')
  })

  return settingsObj
}

/**
 * Admin-only settings loader. Secret API keys are NEVER hydrated back to the client
 * in plaintext; only boolean configured flags are returned so keys remain write-only.
 */
export async function getAdminSiteSettings(): Promise<{
  data?: SettingsFormValues
  configuredSecrets?: ConfiguredSecretsMap
  error?: string
}> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('site_settings')
    .select('setting_key, setting_value')
    .in('setting_key', [...ALL_SETTING_KEYS])

  if (error) {
    console.error('Error fetching admin site settings:', error)
    return { error: 'Failed to fetch site settings' }
  }

  return {
    data: buildSettingsObject(data),
    configuredSecrets: buildConfiguredSecretsMap(data),
  }
}

export async function updateSiteSettings(
  data: SettingsFormValues,
  clearSecrets?: Partial<Record<SecretSettingKey, boolean>>
) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = settingsSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid settings data' }
  }

  const validatedData = parsed.data

  const { data: existingImageRows } = await auth.supabase
    .from('site_settings')
    .select('setting_key, setting_value')
    .in('setting_key', ['profile_image_url', 'admin_logo_url'])

  const previousImages = new Map<string, string>()
  existingImageRows?.forEach((row) => {
    if (row.setting_value) {
      previousImages.set(row.setting_key, String(row.setting_value))
    }
  })

  const nowIso = new Date().toISOString()
  const updates: Array<{ setting_key: string; setting_value: unknown; updated_at: string }> = [
    { setting_key: 'contact_email', setting_value: validatedData.contact_email || '', updated_at: nowIso },
    { setting_key: 'footer_text', setting_value: validatedData.footer_text || '', updated_at: nowIso },
    { setting_key: 'admin_brand_name', setting_value: validatedData.admin_brand_name || '', updated_at: nowIso },
    { setting_key: 'admin_brand_subtitle', setting_value: validatedData.admin_brand_subtitle || '', updated_at: nowIso },
    { setting_key: 'admin_logo_url', setting_value: validatedData.admin_logo_url || '', updated_at: nowIso },
    { setting_key: 'social_links', setting_value: validatedData.social_links, updated_at: nowIso },
    { setting_key: 'profile_image_url', setting_value: validatedData.profile_image_url || '', updated_at: nowIso },
    { setting_key: 'consultation_provider', setting_value: validatedData.consultation_provider || 'internal', updated_at: nowIso },
    { setting_key: 'consultation_link_upwork', setting_value: validatedData.consultation_link_upwork || '', updated_at: nowIso },
    { setting_key: 'consultation_link_fiverr', setting_value: validatedData.consultation_link_fiverr || '', updated_at: nowIso },
    { setting_key: 'consultation_link_calendly', setting_value: validatedData.consultation_link_calendly || '', updated_at: nowIso },
    { setting_key: 'vapi_public_key', setting_value: validatedData.vapi_public_key || '', updated_at: nowIso },
  ]

  const mutatedSecretKeys: string[] = []
  for (const key of SECRET_SETTING_KEYS) {
    const nextVal = (validatedData[key] || '').trim()
    if (nextVal) {
      updates.push({
        setting_key: key,
        setting_value: encryptSecret(nextVal),
        updated_at: nowIso,
      })
      mutatedSecretKeys.push(`${key}:set`)
    } else if (clearSecrets?.[key]) {
      updates.push({ setting_key: key, setting_value: '', updated_at: nowIso })
      mutatedSecretKeys.push(`${key}:cleared`)
    }
  }

  let upsertRes = await auth.supabase
    .from('site_settings')
    .upsert(updates, { onConflict: 'setting_key' })
    .select('setting_key')

  if (upsertRes.error && isMissingColumnError(upsertRes.error.message, 'updated_at')) {
    const withoutUpdatedAt = updates.map(({ setting_key, setting_value }) => ({
      setting_key,
      setting_value,
    }))
    upsertRes = await auth.supabase
      .from('site_settings')
      .upsert(withoutUpdatedAt, { onConflict: 'setting_key' })
      .select('setting_key')
  }

  if (upsertRes.error) {
    console.error('Error updating site settings:', upsertRes.error)
    return { error: formatMutationError('Failed to save settings', upsertRes.error) }
  }

  if (!upsertRes.data || upsertRes.data.length === 0) {
    return { error: buildNoRowsAffectedError('Settings update') }
  }

  invalidateServerApiKeysCache()

  const previousProfileUrl = previousImages.get('profile_image_url') || ''
  if (previousProfileUrl && previousProfileUrl !== (validatedData.profile_image_url || '')) {
    await deleteStorageFileByUrl(auth.supabase, previousProfileUrl)
  }

  const previousLogoUrl = previousImages.get('admin_logo_url') || ''
  if (previousLogoUrl && previousLogoUrl !== (validatedData.admin_logo_url || '')) {
    await deleteStorageFileByUrl(auth.supabase, previousLogoUrl)
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'settings.update',
    resourceType: 'site_settings',
    metadata: { secretsChanged: mutatedSecretKeys },
  })

  invalidatePublicTags(CACHE_TAGS.siteSettings, CACHE_TAGS.content)
  revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath('/about')
  revalidatePath('/solutions')
  revalidatePath('/blog')
  revalidatePath('/portfolio')
  revalidatePath('/playground')
  revalidatePath('/use-cases')
  revalidatePath('/privacy')
  revalidatePath('/terms')
  revalidatePath('/admin/settings')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin', 'layout')
  revalidatePath('/admin/login')
  return { success: true }
}

export interface CustomRssFeedRecord {
  name: string
  url: string
}

const customRssFeedItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  url: z
    .string()
    .trim()
    .url('Invalid RSS feed URL')
    .refine((u) => u.startsWith('https://'), { message: 'Only https:// RSS feeds are allowed' }),
})

const customRssFeedsSchema = z.array(customRssFeedItemSchema).max(15)

export async function getAdminCustomRssFeeds(): Promise<{
  data: CustomRssFeedRecord[]
  error?: string
}> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { data: [], error: 'Unauthorized' }
  }

  const { data } = await auth.supabase
    .from('site_settings')
    .select('setting_value')
    .eq('setting_key', 'blog_custom_rss_feeds')
    .maybeSingle()

  if (Array.isArray(data?.setting_value)) {
    const normalized: CustomRssFeedRecord[] = []
    for (const entry of data.setting_value) {
      if (typeof entry === 'string' && entry.startsWith('https://')) {
        try {
          const host = new URL(entry).hostname.replace(/^www\./, '')
          normalized.push({ name: host, url: entry })
        } catch {
          // skip invalid
        }
      } else if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as { url?: unknown }).url === 'string'
      ) {
        const url = String((entry as { url: string }).url).trim()
        const name = String((entry as { name?: string }).name || '').trim() || url
        if (url.startsWith('https://')) {
          normalized.push({ name: name.slice(0, 80), url })
        }
      }
    }
    return { data: normalized }
  }
  return { data: [] }
}

export async function saveAdminCustomRssFeeds(
  feeds: CustomRssFeedRecord[]
): Promise<{ success?: true; error?: string }> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = customRssFeedsSchema.safeParse(feeds)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid RSS feed list' }
  }

  const { error } = await auth.supabase.from('site_settings').upsert(
    {
      setting_key: 'blog_custom_rss_feeds',
      setting_value: parsed.data,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'setting_key' }
  )

  if (error) {
    console.error('Error saving custom RSS feeds:', error)
    return { error: 'Failed to save custom RSS feeds' }
  }

  return { success: true }
}
