'use server'

import { techStackSchema, TechStackFormValues } from '@/lib/validations/techStack'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { DEFAULT_TECH_STACK_SEED } from '@/lib/content/defaults'
import { revalidatePath } from 'next/cache'

export async function getTechStack() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('tech_stack')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) {
    console.error('Error fetching tech stack:', error)
    return { error: 'Failed to fetch tech stack' }
  }

  return { data }
}

export async function getTechItem(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('tech_stack')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching tech item:', error)
    return { error: 'Failed to fetch tech item' }
  }

  return { data }
}

export async function createTechItem(data: TechStackFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = techStackSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid tech stack data' }
  }

  const validatedData = parsed.data

  const { data: inserted, error } = await auth.supabase
    .from('tech_stack')
    .insert([
      {
        name: validatedData.name,
        category: validatedData.category,
        icon_url: validatedData.icon_url,
        status: validatedData.status,
        display_order: validatedData.display_order,
      },
    ])
    .select()
    .single()

  if (error) {
    console.error('Error creating tech item:', error)
    return { error: formatMutationError('Failed to create tech item', error) }
  }

  if (!inserted) {
    return { error: buildNoRowsAffectedError('Creating tech item') }
  }

  invalidatePublicTags(CACHE_TAGS.techStack)
  revalidatePath('/admin/tech-stack')
  revalidatePath('/')
  return { success: true, data: inserted }
}

export async function updateTechItem(id: string, data: TechStackFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = techStackSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid tech stack data' }
  }

  const validatedData = parsed.data

  const { data: current } = await auth.supabase
    .from('tech_stack')
    .select('icon_url')
    .eq('id', id)
    .maybeSingle()

  const { data: updated, error } = await auth.supabase
    .from('tech_stack')
    .update({
      name: validatedData.name,
      category: validatedData.category,
      icon_url: validatedData.icon_url,
      status: validatedData.status,
      display_order: validatedData.display_order,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Error updating tech item:', error)
    if (error.code === 'PGRST116') {
      return { error: buildNoRowsAffectedError('Updating tech item') }
    }
    return { error: formatMutationError('Failed to update tech item', error) }
  }

  if (!updated) {
    return { error: buildNoRowsAffectedError('Updating tech item') }
  }

  if (current?.icon_url && current.icon_url !== (validatedData.icon_url || '')) {
    await deleteStorageFileByUrl(auth.supabase, current.icon_url)
  }

  invalidatePublicTags(CACHE_TAGS.techStack)
  revalidatePath('/admin/tech-stack')
  revalidatePath('/')
  return { success: true, data: updated }
}

export async function deleteTechItem(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: current } = await auth.supabase
    .from('tech_stack')
    .select('icon_url')
    .eq('id', id)
    .maybeSingle()

  const { data: deleted, error } = await auth.supabase
    .from('tech_stack')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting tech item:', error)
    return { error: formatMutationError('Failed to delete tech item', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting tech item') }
  }

  if (current?.icon_url) {
    await deleteStorageFileByUrl(auth.supabase, current.icon_url)
  }

  invalidatePublicTags(CACHE_TAGS.techStack)
  revalidatePath('/admin/tech-stack')
  revalidatePath('/')
  return { success: true }
}

export async function updateTechStackOrder(items: { id: string; display_order: number }[]) {
  return reorderAdminTableItems({
    table: 'tech_stack',
    items,
    revalidatePaths: ['/admin/tech-stack', '/'],
    tags: [CACHE_TAGS.techStack],
  })
}

export async function seedDefaultTechStack() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: existingRows, error: fetchError } = await auth.supabase
    .from('tech_stack')
    .select('id, name, category, display_order')

  if (fetchError) {
    return { error: 'Failed to read existing tech stack items' }
  }

  const existingKeys = new Set(
    (existingRows || [])
      .map((r) => {
        const cat = typeof r.category === 'string' ? r.category.trim().toLowerCase() : ''
        const name = typeof r.name === 'string' ? r.name.trim().toLowerCase() : ''
        return `${cat}::${name}`
      })
      .filter((k) => k !== '::')
  )
  const maxOrder = (existingRows || []).reduce(
    (max, r) =>
      typeof r.display_order === 'number' && r.display_order > max ? r.display_order : max,
    -1
  )

  const missingDefaults = DEFAULT_TECH_STACK_SEED.filter(
    (item) =>
      !existingKeys.has(
        `${item.category.trim().toLowerCase()}::${item.name.trim().toLowerCase()}`
      )
  ).map((item, idx) => ({
    name: item.name,
    category: item.category,
    icon_url: item.icon_url,
    status: item.status,
    display_order: maxOrder + 1 + idx,
  }))

  if (missingDefaults.length === 0) {
    return { success: true, added: 0 }
  }

  const { error: insertError } = await auth.supabase
    .from('tech_stack')
    .insert(missingDefaults)

  if (insertError) {
    console.error('Error seeding tech stack:', insertError)
    return { error: 'Failed to import default tech stack tools' }
  }

  invalidatePublicTags(CACHE_TAGS.techStack)
  revalidatePath('/admin/tech-stack')
  revalidatePath('/')
  return { success: true, added: missingDefaults.length }
}

export async function setTechItemStatus(id: string, status: 'published' | 'draft' | 'archived') {
  return updateAdminRowStatus({
    table: 'tech_stack',
    id,
    status,
    revalidatePaths: ['/admin/tech-stack', '/'],
    tags: [CACHE_TAGS.techStack],
  })
}
