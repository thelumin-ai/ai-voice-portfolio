'use client'

import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Bold,
  Bot,
  Code,
  Eye,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  Loader2,
  Pencil,
  Sparkles,
} from 'lucide-react'
import { blogPostSchema, BlogPostFormValues } from '@/lib/validations/blog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminConfirmDialog } from '@/components/admin/AdminStates'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import type { GeneratedBlogDraft } from '@/components/admin/BlogAiStudio'
import { useAdminPreferences } from '@/components/admin/AdminPreferencesContext'
import { useAdminToast } from '@/components/admin/AdminToast'
import { createClient } from '@/lib/supabase/client'
import { getErrorMessage } from '@/lib/errors'
import { createBlogPost, updateBlogPost } from './actions'

const BlogAiStudio = dynamic(
  () => import('@/components/admin/BlogAiStudio').then((m) => m.BlogAiStudio),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-adm-border bg-adm-surface p-6 text-xs text-adm-muted flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-adm-accent" />
        Loading AI Editorial Studio...
      </div>
    ),
  }
)

interface BlogFormProps {
  initialData?: Partial<BlogPostFormValues> & { id?: string }
}

export function BlogForm({ initialData }: BlogFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const { preferences } = useAdminPreferences()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aiCoverError, setAiCoverError] = useState<string | null>(null)
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(initialData?.id))
  const [editorMode, setEditorMode] = useState<'write' | 'preview'>('write')
  const contentRef = useRef<HTMLTextAreaElement | null>(null)
  const supabase = createClient()

  const [showAiWriter, setShowAiWriter] = useState(false)
  const [pendingDraft, setPendingDraft] = useState<GeneratedBlogDraft | null>(null)

  const [showImageAi, setShowImageAi] = useState(false)
  const [imageAiPrompt, setImageAiPrompt] = useState('')
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)

  const normalizedStatus =
    initialData?.status === 'published' || initialData?.status === 'archived'
      ? initialData.status
      : 'draft'

  const form = useForm<BlogPostFormValues>({
    resolver: zodResolver(blogPostSchema),
    defaultValues: {
      id: initialData?.id,
      title: initialData?.title ?? '',
      slug: initialData?.slug ?? '',
      excerpt: initialData?.excerpt ?? '',
      content: initialData?.content ?? '',
      cover_image_url: initialData?.cover_image_url ?? '',
      author: initialData?.author ?? 'Abimbola Akinsanmi',
      status: normalizedStatus,
    },
  })

  const contentVal = form.watch('content') || ''
  const slugVal = form.watch('slug') || ''
  const wordCount = contentVal.trim() ? contentVal.trim().split(/\s+/).length : 0
  const readMinutes = Math.max(1, Math.ceil(wordCount / 220))

  const insertMarkdown = (before: string, after = '', placeholder = '') => {
    const textarea = contentRef.current
    const current = form.getValues('content') || ''
    if (!textarea) {
      form.setValue('content', `${current}${before}${placeholder}${after}`, {
        shouldValidate: true,
        shouldDirty: true,
      })
      return
    }
    const start = textarea.selectionStart ?? current.length
    const end = textarea.selectionEnd ?? current.length
    const selected = current.slice(start, end) || placeholder
    const next = `${current.slice(0, start)}${before}${selected}${after}${current.slice(end)}`
    form.setValue('content', next, { shouldValidate: true, shouldDirty: true })
    window.requestAnimationFrame(() => {
      textarea.focus()
      const cursorStart = start + before.length
      textarea.setSelectionRange(cursorStart, cursorStart + selected.length)
    })
  }

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value
    form.setValue('title', title, { shouldValidate: true, shouldDirty: true })

    if (!slugManuallyEdited) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
      form.setValue('slug', generatedSlug, { shouldValidate: true, shouldDirty: true })
    }
  }

  const applyGeneratedDraft = (draft: GeneratedBlogDraft) => {
    if (draft.title) form.setValue('title', draft.title, { shouldValidate: true, shouldDirty: true })
    if (draft.slug) {
      form.setValue('slug', draft.slug, { shouldValidate: true, shouldDirty: true })
      setSlugManuallyEdited(true)
    }
    if (draft.excerpt) {
      form.setValue('excerpt', draft.excerpt, { shouldValidate: true, shouldDirty: true })
    }
    if (draft.content) {
      form.setValue('content', draft.content, { shouldValidate: true, shouldDirty: true })
    }
    if (draft.coverImagePrompt) {
      setImageAiPrompt(draft.coverImagePrompt)
    }
    setPendingDraft(null)
    setShowAiWriter(false)
    toast.success(
      draft.modelUsed
        ? `News-grounded draft generated with ${draft.modelUsed}`
        : 'AI draft generated'
    )
  }

  const handleDraftGenerated = (draft: GeneratedBlogDraft) => {
    const existingTitle = (form.getValues('title') || '').trim()
    const existingContent = (form.getValues('content') || '').trim()
    if (existingTitle || existingContent) {
      setPendingDraft(draft)
      return
    }
    applyGeneratedDraft(draft)
  }

  const handleGenerateCoverImage = async () => {
    if (!imageAiPrompt.trim()) return
    setIsGeneratingImage(true)
    setAiCoverError(null)
    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: imageAiPrompt }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to generate')

      const res = await fetch(`data:${data.mimeType};base64,${data.base64}`)
      const blob = await res.blob()
      const mimeExt =
        (data.mimeType?.split('/')[1] || 'jpeg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
      const file = new File(
        [blob],
        `ai-cover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${mimeExt}`,
        { type: data.mimeType }
      )

      const filePath = `covers/${file.name}`
      const { error: storageError } = await supabase.storage
        .from('portfolio_media')
        .upload(filePath, file)
      if (storageError) throw storageError

      const { data: publicData } = supabase.storage
        .from('portfolio_media')
        .getPublicUrl(filePath)
      form.setValue('cover_image_url', publicData.publicUrl, {
        shouldValidate: true,
        shouldDirty: true,
      })
      setShowImageAi(false)
      toast.success('Cover image generated')
    } catch (err: unknown) {
      setAiCoverError(getErrorMessage(err, 'Error generating image'))
    } finally {
      setIsGeneratingImage(false)
    }
  }

  const onSubmit = async (values: BlogPostFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = initialData?.id
        ? await updateBlogPost(initialData.id, values)
        : await createBlogPost(values)

      if (result.error) {
        setError(result.error)
      } else {
        toast.success(initialData?.id ? 'Blog post updated' : 'Blog post created')
        router.push('/admin/blog')
        router.refresh()
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  const contentRegister = form.register('content')

  return (
    <div className="space-y-6 pb-8">
      {showAiWriter && (
        <BlogAiStudio
          onDraftGenerated={handleDraftGenerated}
          onClose={() => setShowAiWriter(false)}
        />
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-sm text-adm-danger-text"
          >
            {error}
          </div>
        )}

      <Card>
        <CardContent className="pt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="blog-title" className="adm-label">
                Post Title <span className="text-adm-danger-text">*</span>
              </label>
              <input
                id="blog-title"
                {...form.register('title')}
                onChange={handleTitleChange}
                className="adm-input"
                placeholder="e.g. The Future of Voice AI"
              />
              {form.formState.errors.title && (
                <p className="adm-error">{form.formState.errors.title.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="blog-slug" className="adm-label">
                URL Slug <span className="text-adm-danger-text">*</span>
              </label>
              <input
                id="blog-slug"
                {...form.register('slug', {
                  onChange: () => setSlugManuallyEdited(true),
                })}
                className="adm-input font-mono text-xs sm:text-sm"
                placeholder="the-future-of-voice-ai"
              />
              <p className="adm-hint font-mono">Live URL: /blog/{slugVal || 'your-post-slug'}</p>
              {form.formState.errors.slug && (
                <p className="adm-error">{form.formState.errors.slug.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="blog-excerpt" className="adm-label">
              Short Excerpt
            </label>
            <textarea
              id="blog-excerpt"
              {...form.register('excerpt')}
              rows={2}
              className="adm-input"
              placeholder="A brief plain-text summary shown on the blog index cards..."
            />
            {form.formState.errors.excerpt && (
              <p className="adm-error">{form.formState.errors.excerpt.message}</p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div className="flex items-center gap-3">
                <label htmlFor="blog-content" className="adm-label">
                  Content (Markdown) <span className="text-adm-danger-text">*</span>
                </label>
                <span className="text-xs text-adm-subtle">
                  {wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'} • {readMinutes} min read
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-adm-border bg-adm-surface-2 p-0.5 text-xs">
                  <button
                    type="button"
                    aria-pressed={editorMode === 'write'}
                    onClick={() => setEditorMode('write')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                      editorMode === 'write'
                        ? 'bg-adm-surface text-adm-text shadow-sm'
                        : 'text-adm-muted hover:text-adm-text'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Write
                  </button>
                  <button
                    type="button"
                    aria-pressed={editorMode === 'preview'}
                    onClick={() => setEditorMode('preview')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                      editorMode === 'preview'
                        ? 'bg-adm-surface text-adm-text shadow-sm'
                        : 'text-adm-muted hover:text-adm-text'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-expanded={showAiWriter}
                  onClick={() => setShowAiWriter((prev) => !prev)}
                >
                  <Sparkles className="w-4 h-4 mr-2 text-adm-accent" />
                  {showAiWriter ? 'Hide AI Writer' : 'AI Writer'}
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-adm-border overflow-hidden bg-adm-surface-2/40">
              {editorMode === 'write' && (
                <div className="flex flex-wrap items-center gap-1 border-b border-adm-border bg-adm-surface px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => insertMarkdown('\n## ', '\n', 'Section Heading')}
                    aria-label="Insert Heading 2"
                    title="Heading 2"
                    className="p-1.5 rounded-md text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <Heading2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('**', '**', 'bold text')}
                    aria-label="Bold"
                    title="Bold"
                    className="p-1.5 rounded-md text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('*', '*', 'italic text')}
                    aria-label="Italic"
                    title="Italic"
                    className="p-1.5 rounded-md text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('\n- ', '', 'Key takeaway')}
                    aria-label="Bullet list"
                    title="Bullet list"
                    className="p-1.5 rounded-md text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('[', '](https://example.com)', 'link label')}
                    aria-label="Insert link"
                    title="Insert link"
                    className="p-1.5 rounded-md text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <LinkIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdown('`', '`', 'code')}
                    aria-label="Inline code"
                    title="Inline code"
                    className="p-1.5 rounded-md text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
                  >
                    <Code className="w-4 h-4" />
                  </button>
                </div>
              )}

              {editorMode === 'write' ? (
                <textarea
                  id="blog-content"
                  {...contentRegister}
                  ref={(el) => {
                    contentRegister.ref(el)
                    contentRef.current = el
                  }}
                  rows={15}
                  className="w-full bg-transparent px-4 py-3 font-mono text-sm leading-relaxed text-adm-text placeholder:text-adm-subtle focus:outline-none resize-y"
                  placeholder="# Introduction&#10;&#10;Write your post content here using Markdown..."
                />
              ) : (
                <div
                  className={`min-h-[340px] max-h-[540px] overflow-y-auto custom-scrollbar p-6 prose prose-sm sm:prose-base max-w-none text-adm-text ${
                    preferences.mode === 'dark' ? 'prose-invert' : ''
                  }`}
                >
                  {contentVal.trim() ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{contentVal}</ReactMarkdown>
                  ) : (
                    <p className="text-adm-muted italic">
                      Nothing to preview yet. Switch to Write or generate a draft with AI Writer.
                    </p>
                  )}
                </div>
              )}
            </div>

            {form.formState.errors.content && (
              <p className="adm-error">{form.formState.errors.content.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardContent className="pt-6 space-y-4">
            {showImageAi && (
              <div className="p-4 bg-adm-accent-soft border border-adm-accent/30 rounded-xl space-y-3">
                <h4 className="text-sm font-semibold text-adm-text flex items-center gap-2">
                  <Bot className="w-4 h-4 text-adm-accent" />
                  Generate Cover Image
                </h4>
                <textarea
                  aria-label="Cover image generation prompt"
                  value={imageAiPrompt}
                  onChange={(e) => setImageAiPrompt(e.target.value)}
                  placeholder="Describe the editorial visual style..."
                  className="adm-input"
                  rows={2}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowImageAi(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleGenerateCoverImage}
                    disabled={isGeneratingImage}
                  >
                    {isGeneratingImage ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate Image'
                    )}
                  </Button>
                </div>
              </div>
            )}

            <AdminImageUpload
              label="Cover Image (Optional)"
              hint="PNG, JPG, WebP, GIF, or AVIF up to 5 MB."
              folder="blog"
              prefix="blog"
              aspect="video"
              allowManualUrl
              value={form.watch('cover_image_url') || ''}
              onChange={(url) => {
                setAiCoverError(null)
                form.setValue('cover_image_url', url, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }}
              error={form.formState.errors.cover_image_url?.message || aiCoverError || undefined}
              extraActions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowImageAi(!showImageAi)}
                >
                  <Sparkles className="w-4 h-4 mr-2 text-adm-accent" />
                  AI Generate
                </Button>
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="blog-status" className="adm-label">
                Status
              </label>
              <select
                id="blog-status"
                {...form.register('status')}
                className="adm-input"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="blog-author" className="adm-label">
                Author <span className="text-adm-danger-text">*</span>
              </label>
              <input
                id="blog-author"
                {...form.register('author')}
                className="adm-input"
              />
              {form.formState.errors.author && (
                <p className="adm-error">{form.formState.errors.author.message}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty}
        submitLabel={initialData?.id ? 'Update Post' : 'Create Post'}
        cancelHref="/admin/blog"
      />
      </form>

      <AdminConfirmDialog
        open={Boolean(pendingDraft)}
        title="Replace existing draft?"
        description="Your post already has a title or body text. Applying the AI-generated draft will overwrite the current title, slug, excerpt, and markdown content."
        confirmLabel="Replace Draft"
        destructive={false}
        onConfirm={() => {
          if (pendingDraft) applyGeneratedDraft(pendingDraft)
        }}
        onCancel={() => setPendingDraft(null)}
      />
    </div>
  )
}
