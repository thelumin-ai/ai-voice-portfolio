'use server'

import { testimonialSchema, TestimonialFormValues } from '@/lib/validations/testimonial'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { DEFAULT_TESTIMONIALS_SEED } from '@/lib/content/defaults'
import { revalidatePath } from 'next/cache'

export async function getAdminTestimonials() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('testimonials')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) {
    console.error('Error fetching admin testimonials:', error)
    return { error: 'Failed to fetch testimonials' }
  }

  return { data }
}

export async function getTestimonial(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('testimonials')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching testimonial:', error)
    return { error: 'Failed to fetch testimonial' }
  }

  return { data }
}

export async function createTestimonial(data: TestimonialFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = testimonialSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid testimonial data' }
  }

  const validatedData = parsed.data

  const { data: created, error } = await auth.supabase
    .from('testimonials')
    .insert([
      {
        client_name: validatedData.client_name,
        company: validatedData.company,
        content: validatedData.content,
        image_url: validatedData.image_url,
        video_url: validatedData.video_url,
        rating: validatedData.rating,
        status: validatedData.status,
        display_order: validatedData.display_order,
      },
    ])
    .select('id')

  if (error) {
    console.error('Error creating testimonial:', error)
    return { error: formatMutationError('Failed to create testimonial', error) }
  }

  if (!created || created.length === 0) {
    return { error: buildNoRowsAffectedError('Creating testimonial') }
  }

  invalidatePublicTags(CACHE_TAGS.testimonials)
  revalidatePath('/admin/testimonials')
  revalidatePath('/')
  return { success: true }
}

export async function updateTestimonial(id: string, data: TestimonialFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = testimonialSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid testimonial data' }
  }

  const validatedData = parsed.data

  const { data: current } = await auth.supabase
    .from('testimonials')
    .select('image_url')
    .eq('id', id)
    .maybeSingle()

  const { data: updated, error } = await auth.supabase
    .from('testimonials')
    .update({
      client_name: validatedData.client_name,
      company: validatedData.company,
      content: validatedData.content,
      image_url: validatedData.image_url,
      video_url: validatedData.video_url,
      rating: validatedData.rating,
      status: validatedData.status,
      display_order: validatedData.display_order,
    })
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error updating testimonial:', error)
    return { error: formatMutationError('Failed to update testimonial', error) }
  }

  if (!updated || updated.length === 0) {
    return { error: buildNoRowsAffectedError('Updating testimonial') }
  }

  if (current?.image_url && current.image_url !== (validatedData.image_url || '')) {
    await deleteStorageFileByUrl(auth.supabase, current.image_url)
  }

  invalidatePublicTags(CACHE_TAGS.testimonials)
  revalidatePath('/admin/testimonials')
  revalidatePath('/')
  return { success: true }
}

export async function deleteTestimonial(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: current } = await auth.supabase
    .from('testimonials')
    .select('image_url')
    .eq('id', id)
    .maybeSingle()

  const { data: deleted, error } = await auth.supabase
    .from('testimonials')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting testimonial:', error)
    return { error: formatMutationError('Failed to delete testimonial', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting testimonial') }
  }

  if (current?.image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.image_url)
  }

  invalidatePublicTags(CACHE_TAGS.testimonials)
  revalidatePath('/admin/testimonials')
  revalidatePath('/')
  return { success: true }
}

export async function updateTestimonialOrder(items: { id: string; display_order: number }[]) {
  return reorderAdminTableItems({
    table: 'testimonials',
    items,
    revalidatePaths: ['/admin/testimonials', '/'],
    tags: [CACHE_TAGS.testimonials],
  })
}

export async function seedDefaultTestimonials() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: existingRows, error: fetchError } = await auth.supabase
    .from('testimonials')
    .select('id, client_name, display_order')

  if (fetchError) {
    return { error: 'Failed to read existing testimonials' }
  }

  const existingNames = new Set(
    (existingRows || [])
      .map((r) => (typeof r.client_name === 'string' ? r.client_name.trim().toLowerCase() : ''))
      .filter(Boolean)
  )
  const maxOrder = (existingRows || []).reduce(
    (max, r) => (typeof r.display_order === 'number' && r.display_order > max ? r.display_order : max),
    -1
  )

  const missingDefaults = DEFAULT_TESTIMONIALS_SEED.filter(
    (item) => !existingNames.has(item.client_name.trim().toLowerCase())
  ).map((item, idx) => ({
    ...item,
    display_order: maxOrder + 1 + idx,
  }))

  if (missingDefaults.length === 0) {
    return { success: true, added: 0 }
  }

  const { error: insertError } = await auth.supabase.from('testimonials').insert(missingDefaults)
  if (insertError) {
    return { error: 'Failed to seed testimonials' }
  }

  invalidatePublicTags(CACHE_TAGS.testimonials)
  revalidatePath('/admin/testimonials')
  revalidatePath('/')
  return { success: true, added: missingDefaults.length }
}

export async function setTestimonialStatus(
  id: string,
  status: 'published' | 'draft' | 'archived'
) {
  return updateAdminRowStatus({
    table: 'testimonials',
    id,
    status,
    revalidatePaths: ['/admin/testimonials', '/'],
    tags: [CACHE_TAGS.testimonials],
  })
}

export async function duplicateTestimonial(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const { data: src, error: fetchError } = await auth.supabase
    .from('testimonials')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !src) return { error: 'Testimonial not found' }

  const { data: created, error } = await auth.supabase
    .from('testimonials')
    .insert([
      {
        client_name: `${src.client_name || 'Client'} (Copy)`,
        company: src.company || '',
        content: src.content || '',
        image_url: src.image_url || '',
        video_url: src.video_url || '',
        rating: src.rating ?? 5,
        status: 'draft',
        display_order: (typeof src.display_order === 'number' ? src.display_order : 0) + 1,
      },
    ])
    .select('*')
    .single()

  if (error || !created) return { error: 'Failed to duplicate testimonial' }

  invalidatePublicTags(CACHE_TAGS.testimonials)
  revalidatePath('/admin/testimonials')
  revalidatePath('/')
  return { success: true, data: created }
}
