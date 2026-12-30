'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/admin'
import { recordAdminAuditLog } from '@/lib/server/logger'

export interface MediaAssetItem {
  path: string
  name: string
  folder: string
  publicUrl: string
  size: number
  mimeType: string
  updatedAt: string | null
  inUse: boolean
  usedBy: string[]
}

const BUCKET = 'portfolio_media'

export async function listMediaFiles(): Promise<{
  data: MediaAssetItem[]
  error?: string
}> {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { data: [], error: 'Unauthorized' }
    }
    const supabase = auth.supabase

    // Discover top-level entries (files + folders)
    const { data: rootEntries, error: rootError } = await supabase.storage
      .from(BUCKET)
      .list('', { limit: 200, sortBy: { column: 'created_at', order: 'desc' } })

    if (rootError) {
      return { data: [], error: `Could not read storage bucket: ${rootError.message}` }
    }

    const rawFiles: Array<{
      path: string
      name: string
      folder: string
      size: number
      mimeType: string
      updatedAt: string | null
    }> = []

    const folderQueue: string[] = []
    for (const entry of rootEntries || []) {
      if (!entry.name || entry.name === '.emptyFolderPlaceholder') continue
      if (entry.id === null) {
        folderQueue.push(entry.name)
      } else {
        rawFiles.push({
          path: entry.name,
          name: entry.name,
          folder: 'root',
          size: Number(entry.metadata?.size || 0),
          mimeType: String(entry.metadata?.mimetype || ''),
          updatedAt: entry.updated_at || entry.created_at || null,
        })
      }
    }

    // List one level deep inside every discovered folder in parallel (capped at 20 folders)
    const folderResults = await Promise.all(
      folderQueue.slice(0, 20).map(async (folder) => {
        const { data } = await supabase.storage
          .from(BUCKET)
          .list(folder, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } })
        return { folder, entries: data || [] }
      })
    )

    for (const { folder, entries } of folderResults) {
      for (const entry of entries) {
        if (!entry.name || entry.name === '.emptyFolderPlaceholder' || entry.id === null) continue
        rawFiles.push({
          path: `${folder}/${entry.name}`,
          name: entry.name,
          folder,
          size: Number(entry.metadata?.size || 0),
          mimeType: String(entry.metadata?.mimetype || ''),
          updatedAt: entry.updated_at || entry.created_at || null,
        })
      }
    }

    // Cross-reference all tables that store media URLs to detect orphaned files
    const [
      portfolioRes,
      blogRes,
      useCasesRes,
      testimonialsRes,
      techStackRes,
      processStepsRes,
      seoRes,
      settingsRes,
    ] = await Promise.all([
      supabase
        .from('portfolio_projects')
        .select('title, cover_image_url, media_url, media_files'),
      supabase.from('blog_posts').select('title, cover_image_url, content'),
      supabase.from('use_cases').select('name, cover_image_url'),
      supabase.from('testimonials').select('client_name, image_url'),
      supabase.from('tech_stack').select('name, icon_url'),
      supabase.from('process_steps').select('title, icon_url'),
      supabase.from('seo_settings').select('page_path, og_image_url'),
      supabase
        .from('site_settings')
        .select('setting_key, setting_value')
        .in('setting_key', ['profile_image_url', 'admin_logo_url']),
    ])

    const references: Array<{ label: string; corpus: string }> = []
    for (const row of portfolioRes.data || []) {
      const filesText = Array.isArray(row.media_files)
        ? JSON.stringify(row.media_files)
        : ''
      references.push({
        label: `Portfolio: ${row.title || 'Project'}`,
        corpus: `${row.cover_image_url || ''} ${row.media_url || ''} ${filesText}`,
      })
    }
    for (const row of blogRes.data || []) {
      references.push({
        label: `Blog: ${row.title || 'Post'}`,
        corpus: `${row.cover_image_url || ''} ${row.content || ''}`,
      })
    }
    for (const row of useCasesRes.data || []) {
      references.push({
        label: `Use Case: ${row.name || 'Industry'}`,
        corpus: row.cover_image_url || '',
      })
    }
    for (const row of testimonialsRes.data || []) {
      references.push({
        label: `Testimonial: ${row.client_name || 'Client'}`,
        corpus: row.image_url || '',
      })
    }
    for (const row of techStackRes.data || []) {
      references.push({
        label: `Tech Stack: ${row.name || 'Tool'}`,
        corpus: row.icon_url || '',
      })
    }
    for (const row of processStepsRes.data || []) {
      references.push({
        label: `Process Step: ${row.title || 'Step'}`,
        corpus: row.icon_url || '',
      })
    }
    for (const row of seoRes.data || []) {
      references.push({
        label: `SEO: ${row.page_path || '/'}`,
        corpus: row.og_image_url || '',
      })
    }
    for (const row of settingsRes.data || []) {
      references.push({
        label: `Settings: ${row.setting_key}`,
        corpus: typeof row.setting_value === 'string' ? row.setting_value : '',
      })
    }

    // Index storage bucket paths referenced across every DB corpus in O(total text length)
    // instead of scanning every long blog/portfolio blob once per storage file.
    const bucketPathIndex = new Map<string, Set<string>>()
    const nonBucketReferences: Array<{ label: string; corpus: string }> = []
    const bucketUrlPattern = new RegExp(`/${BUCKET}/([^\\s"'<>\\\\)?#]+)`, 'g')

    const indexPath = (rawPath: string, label: string) => {
      const clean = rawPath.replace(/^\/+/, '')
      if (!clean) return
      let set = bucketPathIndex.get(clean)
      if (!set) {
        set = new Set()
        bucketPathIndex.set(clean, set)
      }
      set.add(label)
      try {
        const decoded = decodeURIComponent(clean)
        if (decoded !== clean) {
          let decodedSet = bucketPathIndex.get(decoded)
          if (!decodedSet) {
            decodedSet = new Set()
            bucketPathIndex.set(decoded, decodedSet)
          }
          decodedSet.add(label)
        }
      } catch {
        // ignore malformed percent encoding
      }
    }

    for (const ref of references) {
      if (!ref.corpus) continue
      let matchedBucketUrl = false
      bucketUrlPattern.lastIndex = 0
      let match: RegExpExecArray | null
      while ((match = bucketUrlPattern.exec(ref.corpus)) !== null) {
        matchedBucketUrl = true
        if (match[1]) indexPath(match[1], ref.label)
      }
      // Retain short non-bucket corpora (e.g. relative paths) for fallback check
      if (!matchedBucketUrl && ref.corpus.trim().length > 0 && ref.corpus.length < 2048) {
        nonBucketReferences.push(ref)
      }
    }

    const assets: MediaAssetItem[] = rawFiles.map((file) => {
      const {
        data: { publicUrl },
      } = supabase.storage.from(BUCKET).getPublicUrl(file.path)
      const encodedPath = file.path
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/')

      const usedBySet = new Set<string>()
      bucketPathIndex.get(file.path)?.forEach((lbl) => usedBySet.add(lbl))
      if (encodedPath !== file.path) {
        bucketPathIndex.get(encodedPath)?.forEach((lbl) => usedBySet.add(lbl))
      }
      for (const ref of nonBucketReferences) {
        if (
          ref.corpus.includes(file.path) ||
          ref.corpus.includes(encodedPath) ||
          (publicUrl && ref.corpus.includes(publicUrl))
        ) {
          usedBySet.add(ref.label)
        }
      }
      const usedBy = Array.from(usedBySet)

      return {
        ...file,
        publicUrl,
        inUse: usedBy.length > 0,
        usedBy,
      }
    })

    assets.sort((a, b) => {
      const tA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0
      const tB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0
      return tB - tA
    })

    return { data: assets }
  } catch (err) {
    console.error('listMediaFiles error:', err)
    return { data: [], error: 'Failed to load media library' }
  }
}

export async function deleteMediaFile(path: string): Promise<{ success?: boolean; error?: string }> {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { error: 'Unauthorized' }
    }

    const cleanPath = (path || '').trim().replace(/^\/+/, '')
    if (!cleanPath || cleanPath.includes('..') || cleanPath.includes('\\')) {
      return { error: 'Invalid media file path' }
    }

    const { error } = await auth.supabase.storage.from(BUCKET).remove([cleanPath])
    if (error) {
      return { error: `Failed to delete file: ${error.message}` }
    }

    await recordAdminAuditLog({
      actorId: auth.user?.id,
      actorEmail: auth.user?.email,
      action: 'media.delete',
      resourceType: 'storage',
      resourceId: cleanPath,
    })

    revalidatePath('/admin/media')
    return { success: true }
  } catch (err) {
    console.error('deleteMediaFile error:', err)
    return { error: 'Failed to delete media file' }
  }
}
