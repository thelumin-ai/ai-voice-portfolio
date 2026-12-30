'use server'

import { blogPostSchema, BlogPostFormValues } from '@/lib/validations/blog'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { recordAdminAuditLog } from '@/lib/server/logger'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { revalidatePath } from 'next/cache'

/**
 * Lightweight admin list loader (omits full Markdown `content` payload).
 */
export async function getBlogPosts() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('blog_posts')
    .select('id, title, slug, excerpt, cover_image_url, author, status, created_at, published_at')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching blog posts:', error)
    return { error: 'Failed to fetch blog posts' }
  }

  return { data }
}

export async function getBlogPost(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('blog_posts')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching blog post:', error)
    return { error: 'Failed to fetch blog post' }
  }

  return { data }
}

function resolvePublishedAt(
  status: string,
  requestedIso?: string | null,
  previousStatus?: string | null,
  previousPublishedAt?: string | null
): string | null {
  const trimmed = (requestedIso || '').trim()
  if (trimmed) {
    const parsed = new Date(trimmed)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString()
    }
  }
  if (status === 'published') {
    if (previousStatus === 'published' && previousPublishedAt) {
      return previousPublishedAt
    }
    return previousPublishedAt || new Date().toISOString()
  }
  return previousPublishedAt || null
}

export async function createBlogPost(data: BlogPostFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = blogPostSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid blog post data' }
  }

  const validatedData = parsed.data
  const published_at = resolvePublishedAt(validatedData.status, validatedData.published_at)

  const { data: created, error } = await auth.supabase
    .from('blog_posts')
    .insert([
      {
        title: validatedData.title,
        slug: validatedData.slug,
        excerpt: validatedData.excerpt,
        content: validatedData.content,
        cover_image_url: validatedData.cover_image_url,
        author: validatedData.author,
        status: validatedData.status,
        published_at,
      },
    ])
    .select('id')

  if (error) {
    console.error('Error creating blog post:', error)
    return {
      error:
        error.code === '23505'
          ? 'A blog post with this slug already exists.'
          : formatMutationError('Failed to create blog post', error),
    }
  }

  if (!created || created.length === 0) {
    return { error: buildNoRowsAffectedError('Creating blog post') }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'blog.create',
    resourceType: 'blog_posts',
    resourceId: validatedData.slug,
    metadata: { title: validatedData.title, status: validatedData.status },
  })

  invalidatePublicTags(CACHE_TAGS.blog)
  revalidatePath('/admin/blog')
  revalidatePath('/blog')
  revalidatePath(`/blog/${validatedData.slug}`)
  revalidatePath('/rss.xml')
  revalidatePath('/sitemap.xml')
  revalidatePath('/')
  return { success: true }
}

export async function updateBlogPost(id: string, data: BlogPostFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = blogPostSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid blog post data' }
  }

  const validatedData = parsed.data

  const { data: current } = await auth.supabase
    .from('blog_posts')
    .select('status, published_at, slug, cover_image_url')
    .eq('id', id)
    .single()

  const published_at = resolvePublishedAt(
    validatedData.status,
    validatedData.published_at,
    current?.status,
    current?.published_at
  )

  const { data: updated, error } = await auth.supabase
    .from('blog_posts')
    .update({
      title: validatedData.title,
      slug: validatedData.slug,
      excerpt: validatedData.excerpt,
      content: validatedData.content,
      cover_image_url: validatedData.cover_image_url,
      author: validatedData.author,
      status: validatedData.status,
      published_at,
    })
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error updating blog post:', error)
    return {
      error:
        error.code === '23505'
          ? 'A blog post with this slug already exists.'
          : formatMutationError('Failed to update blog post', error),
    }
  }

  if (!updated || updated.length === 0) {
    return { error: buildNoRowsAffectedError('Updating blog post') }
  }

  if (current?.cover_image_url && current.cover_image_url !== validatedData.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.cover_image_url)
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'blog.update',
    resourceType: 'blog_posts',
    resourceId: id,
    metadata: { slug: validatedData.slug, status: validatedData.status },
  })

  invalidatePublicTags(CACHE_TAGS.blog)
  revalidatePath('/admin/blog')
  revalidatePath('/blog')
  revalidatePath(`/blog/${validatedData.slug}`)
  if (current?.slug && current.slug !== validatedData.slug) {
    revalidatePath(`/blog/${current.slug}`)
  }
  revalidatePath('/rss.xml')
  revalidatePath('/sitemap.xml')
  revalidatePath('/')
  return { success: true }
}

export async function deleteBlogPost(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: current } = await auth.supabase
    .from('blog_posts')
    .select('slug, cover_image_url')
    .eq('id', id)
    .maybeSingle()

  const { data: deleted, error } = await auth.supabase
    .from('blog_posts')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting blog post:', error)
    return { error: formatMutationError('Failed to delete blog post', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting blog post') }
  }

  if (current?.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.cover_image_url)
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'blog.delete',
    resourceType: 'blog_posts',
    resourceId: id,
    metadata: { slug: current?.slug },
  })

  invalidatePublicTags(CACHE_TAGS.blog)
  revalidatePath('/admin/blog')
  revalidatePath('/blog')
  if (current?.slug) {
    revalidatePath(`/blog/${current.slug}`)
  }
  revalidatePath('/rss.xml')
  revalidatePath('/sitemap.xml')
  revalidatePath('/')
  return { success: true }
}

export async function setBlogPostStatus(id: string, status: 'published' | 'draft' | 'archived') {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const { data: current } = await auth.supabase
    .from('blog_posts')
    .select('slug, published_at')
    .eq('id', id)
    .maybeSingle()

  const extraFields =
    status === 'published' && !current?.published_at
      ? { published_at: new Date().toISOString() }
      : undefined

  return updateAdminRowStatus({
    table: 'blog_posts',
    id,
    status,
    extraFields,
    revalidatePaths: [
      '/admin/blog',
      '/blog',
      ...(current?.slug ? [`/blog/${current.slug}`] : []),
      '/rss.xml',
      '/sitemap.xml',
      '/',
    ],
    tags: [CACHE_TAGS.blog],
  })
}

export async function duplicateBlogPost(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const { data: src, error: fetchError } = await auth.supabase
    .from('blog_posts')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !src) return { error: 'Blog post not found' }

  const suffix = Date.now().toString(36).slice(-4)
  const { data: created, error } = await auth.supabase
    .from('blog_posts')
    .insert([
      {
        title: `${src.title || 'Post'} (Copy)`,
        slug: `${src.slug || 'post'}-copy-${suffix}`,
        excerpt: src.excerpt || '',
        content: src.content || '',
        cover_image_url: src.cover_image_url || '',
        author: src.author || 'Abimbola Akinsanmi',
        status: 'draft',
        published_at: null,
      },
    ])
    .select('id, title, slug, excerpt, cover_image_url, author, status, created_at, published_at')
    .single()

  if (error || !created) return { error: 'Failed to duplicate blog post' }

  invalidatePublicTags(CACHE_TAGS.blog)
  revalidatePath('/admin/blog')
  return { success: true, data: created }
}
