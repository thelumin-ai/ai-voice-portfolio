'use server'

import { seoSchema, SeoFormValues } from '@/lib/validations/seo'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  isMissingColumnError,
} from '@/lib/server/adminMutations'
import { revalidatePath } from 'next/cache'

export async function getAdminSeoSettings() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('seo_settings')
    .select('*')
    .order('page_path', { ascending: true })

  if (error) {
    console.error('Error fetching admin SEO settings:', error)
    return { error: 'Failed to fetch SEO settings' }
  }

  return { data }
}

export async function getSeoSetting(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('seo_settings')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching SEO setting:', error)
    return { error: 'Failed to fetch SEO setting' }
  }

  return { data }
}

export async function createSeoSetting(data: SeoFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = seoSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid SEO setting data' }
  }

  const validatedData = parsed.data

  const { data: created, error } = await auth.supabase
    .from('seo_settings')
    .insert([
      {
        page_path: validatedData.page_path,
        title: validatedData.title,
        description: validatedData.description,
        keywords: validatedData.keywords,
        og_image_url: validatedData.og_image_url,
      },
    ])
    .select('id')

  if (error) {
    console.error('Error creating SEO setting:', error)
    return {
      error:
        error.code === '23505'
          ? 'An SEO rule for this page path already exists.'
          : formatMutationError('Failed to create SEO setting', error),
    }
  }

  if (!created || created.length === 0) {
    return { error: buildNoRowsAffectedError('Creating SEO setting') }
  }

  invalidatePublicTags(CACHE_TAGS.seo)
  revalidatePath('/admin/seo')
  revalidatePath(validatedData.page_path)
  return { success: true }
}

export async function updateSeoSetting(id: string, data: SeoFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = seoSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid SEO setting data' }
  }

  const validatedData = parsed.data

  const { data: current } = await auth.supabase
    .from('seo_settings')
    .select('page_path, og_image_url')
    .eq('id', id)
    .maybeSingle()

  const corePayload = {
    page_path: validatedData.page_path,
    title: validatedData.title,
    description: validatedData.description,
    keywords: validatedData.keywords,
    og_image_url: validatedData.og_image_url,
  }

  let res = await auth.supabase
    .from('seo_settings')
    .update({ ...corePayload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id')

  if (res.error && isMissingColumnError(res.error.message, 'updated_at')) {
    res = await auth.supabase.from('seo_settings').update(corePayload).eq('id', id).select('id')
  }

  if (res.error) {
    console.error('Error updating SEO setting:', res.error)
    return {
      error:
        res.error.code === '23505'
          ? 'Another SEO rule already exists for that page path.'
          : formatMutationError('Failed to update SEO setting', res.error),
    }
  }

  if (!res.data || res.data.length === 0) {
    return { error: buildNoRowsAffectedError('Updating SEO setting') }
  }

  if (current?.og_image_url && current.og_image_url !== (validatedData.og_image_url || '')) {
    await deleteStorageFileByUrl(auth.supabase, current.og_image_url)
  }

  invalidatePublicTags(CACHE_TAGS.seo)
  revalidatePath('/admin/seo')
  revalidatePath(validatedData.page_path)
  if (current?.page_path && current.page_path !== validatedData.page_path) {
    revalidatePath(current.page_path)
  }
  return { success: true }
}

export async function deleteSeoSetting(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: current } = await auth.supabase
    .from('seo_settings')
    .select('page_path, og_image_url')
    .eq('id', id)
    .maybeSingle()

  const { data: deleted, error } = await auth.supabase
    .from('seo_settings')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting SEO setting:', error)
    return { error: formatMutationError('Failed to delete SEO setting', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting SEO setting') }
  }

  if (current?.og_image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.og_image_url)
  }

  invalidatePublicTags(CACHE_TAGS.seo)
  revalidatePath('/admin/seo')
  if (current?.page_path) {
    revalidatePath(current.page_path)
  }
  return { success: true }
}
