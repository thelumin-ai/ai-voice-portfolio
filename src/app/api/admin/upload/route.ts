import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { validateImageFile } from '@/lib/url'

export const runtime = 'nodejs'

const ALLOWED_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif'])

/**
 * Authenticated server-side image upload endpoint for admin forms.
 * Routes uploads through `requireAdmin().supabase` (service role when configured)
 * so image uploads succeed even if the admin session JWT hasn't refreshed `app_metadata.role`.
 */
export async function POST(req: Request) {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    const rawFolder = String(formData.get('folder') || 'uploads')
    const rawPrefix = String(formData.get('prefix') || 'img')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 })
    }

    const validationErr = validateImageFile(file)
    if (validationErr) {
      return NextResponse.json({ error: validationErr }, { status: 400 })
    }

    const rawExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png'
    const ext = ALLOWED_EXTS.has(rawExt) ? rawExt : 'png'
    const safeFolder = rawFolder.replace(/[^a-z0-9-_]/gi, '') || 'uploads'
    const safePrefix = rawPrefix.replace(/[^a-z0-9-_]/gi, '') || 'img'
    const fileName = `${safePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const filePath = `${safeFolder}/${fileName}`

    const arrayBuffer = await file.arrayBuffer()
    const bytes = new Uint8Array(arrayBuffer)

    const { error: uploadError } = await auth.supabase.storage
      .from('portfolio_media')
      .upload(filePath, bytes, {
        contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        upsert: false,
      })

    if (uploadError) {
      console.error('Admin image upload error:', uploadError)
      return NextResponse.json(
        { error: uploadError.message || 'Failed to upload image to storage' },
        { status: 500 }
      )
    }

    const { data } = auth.supabase.storage.from('portfolio_media').getPublicUrl(filePath)
    return NextResponse.json({ publicUrl: data.publicUrl, filePath })
  } catch (err) {
    console.error('Admin upload route error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Image upload failed' },
      { status: 500 }
    )
  }
}
