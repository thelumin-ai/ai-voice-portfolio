'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Bold,
  Bot,
  CalendarClock,
  Clock,
  Code,
  Columns2,
  ExternalLink,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  Loader2,
  Pencil,
  RotateCcw,
  Sparkles,
  Wand2,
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
import { generateAndUploadAiCover } from '@/lib/admin/aiCoverUpload'
import {
  buildCoverPromptFromBlog,
  COVER_IMAGE_STYLE_OPTIONS,
  ensurePhotorealisticCoverPrompt,
  type CoverImageStyle,
} from '@/lib/admin/coverPrompt'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { getErrorMessage } from '@/lib/errors'
import { isSafeHttpUrl, validateImageFile } from '@/lib/url'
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
  const [editorMode, setEditorMode] = useState<'write' | 'split' | 'preview'>('write')
  const [isUploadingInlineImage, setIsUploadingInlineImage] = useState(false)
  const contentRef = useRef<HTMLTextAreaElement | null>(null)
  const inlineImgInputRef = useRef<HTMLInputElement | null>(null)
  const supabase = useMemo(() => createClient(), [])

  const [showAiWriter, setShowAiWriter] = useState(false)
  const [aiWriterMounted, setAiWriterMounted] = useState(false)
  const [pendingDraft, setPendingDraft] = useState<GeneratedBlogDraft | null>(null)
  const [restorableDraft, setRestorableDraft] = useState<{
    title?: string
    slug?: string
    excerpt?: string
    content?: string
    coverImagePrompt?: string
    savedAt?: string
  } | null>(null)

  const [showImageAi, setShowImageAi] = useState(false)
  const [imageAiStyle, setImageAiStyle] = useState<CoverImageStyle>('editorial-photo')
  const [imageAiPrompt, setImageAiPrompt] = useState('')
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)

  const draftStorageKey = `admin:blog-draft:${initialData?.id || 'new'}`

  const normalizedStatus =
    initialData?.status === 'published' || initialData?.status === 'archived'
      ? initialData.status
      : 'draft'

  const toLocalDateTimeInput = (iso?: string | null) => {
    if (!iso) return ''
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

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
      published_at: toLocalDateTimeInput(initialData?.published_at),
    },
  })

  const contentVal = useWatch({ control: form.control, name: 'content' }) || ''
  const slugVal = useWatch({ control: form.control, name: 'slug' }) || ''
  const titleVal = useWatch({ control: form.control, name: 'title' }) || ''
  const excerptVal = useWatch({ control: form.control, name: 'excerpt' }) || ''
  const coverImageVal = useWatch({ control: form.control, name: 'cover_image_url' }) || ''
  const statusVal = useWatch({ control: form.control, name: 'status' }) || 'draft'
  const authorVal = useWatch({ control: form.control, name: 'author' }) || 'Abimbola Akinsanmi'
  const wordCount = contentVal.trim() ? contentVal.trim().split(/\s+/).length : 0
  const readMinutes = Math.max(1, Math.ceil(wordCount / 220))
  const hasSafeCover =
    Boolean(coverImageVal) &&
    (isSafeHttpUrl(coverImageVal) ||
      (coverImageVal.startsWith('/') && !coverImageVal.startsWith('//')))

  // Check for unsaved localStorage autosave on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(draftStorageKey)
        if (!raw) return
        const parsed = JSON.parse(raw) as {
          title?: string
          slug?: string
          excerpt?: string
          content?: string
          savedAt?: string
        }
        const differs =
          (parsed.content && parsed.content !== (initialData?.content ?? '')) ||
          (parsed.title && parsed.title !== (initialData?.title ?? ''))
        if (differs) {
          setRestorableDraft(parsed)
        }
      } catch {
        // ignore storage errors
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [draftStorageKey, initialData?.content, initialData?.title])

  // Debounced autosave to localStorage while dirty
  useEffect(() => {
    if (!form.formState.isDirty) return
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          draftStorageKey,
          JSON.stringify({
            title: titleVal,
            slug: slugVal,
            excerpt: excerptVal,
            content: contentVal,
            coverImagePrompt: imageAiPrompt,
            savedAt: new Date().toISOString(),
          })
        )
      } catch {
        // ignore quota errors
      }
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [draftStorageKey, form.formState.isDirty, titleVal, slugVal, excerptVal, contentVal, imageAiPrompt])

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const validationErr = validateImageFile(file)
    if (validationErr) {
      toast.error(validationErr)
      return
    }
    setIsUploadingInlineImage(true)
    try {
      let publicUrl = ''
      if (file.size <= 4 * 1024 * 1024) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('folder', 'blog')
        formData.append('prefix', 'inline')
        const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
        const data = (await res.json().catch(() => ({}))) as { publicUrl?: string; error?: string }
        if (res.ok && data.publicUrl) {
          publicUrl = data.publicUrl
        } else if (res.status !== 413) {
          throw new Error(data.error || 'Failed to upload inline image')
        }
      }

      if (!publicUrl) {
        const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png'
        const uid =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : 'upload'
        const filePath = `blog/inline-${uid}.${ext}`
        const { error: uploadError } = await supabase.storage
          .from('portfolio_media')
          .upload(filePath, file)
        if (uploadError) throw uploadError
        const { data: pub } = supabase.storage.from('portfolio_media').getPublicUrl(filePath)
        publicUrl = pub.publicUrl
      }

      insertMarkdown(`\n![${file.name.replace(/\.[^.]+$/, '')}](${publicUrl})\n`)
      toast.success('Image inserted into article')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload inline image'))
    } finally {
      setIsUploadingInlineImage(false)
    }
  }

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

  const handleGenerateCoverImage = async (promptOverride?: string) => {
    let resolvedPrompt = (typeof promptOverride === 'string' ? promptOverride : imageAiPrompt).trim()
    if (!resolvedPrompt) {
      resolvedPrompt = buildCoverPromptFromBlog({
        title: form.getValues('title'),
        excerpt: form.getValues('excerpt'),
        content: form.getValues('content'),
        style: imageAiStyle,
      })
      if (resolvedPrompt) {
        setImageAiPrompt(resolvedPrompt)
      }
    }
    if (!resolvedPrompt) {
      setAiCoverError('Write or generate a blog post first, or enter a visual prompt above.')
      return
    }
    setIsGeneratingImage(true)
    setAiCoverError(null)
    try {
      const { publicUrl, provider } = await generateAndUploadAiCover({
        supabase,
        prompt: resolvedPrompt,
        folder: 'blog',
      })
      form.setValue('cover_image_url', publicUrl, {
        shouldValidate: true,
        shouldDirty: true,
      })
      setShowImageAi(false)
      toast.success(provider ? `Cover image generated with ${provider}` : 'Cover image generated')
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Error generating image')
      setAiCoverError(msg)
      toast.error(msg)
    } finally {
      setIsGeneratingImage(false)
    }
  }

  const handlePullPromptFromBlog = (nextStyle?: CoverImageStyle) => {
    const activeStyle = nextStyle ?? imageAiStyle
    const derived = buildCoverPromptFromBlog({
      title: form.getValues('title'),
      excerpt: form.getValues('excerpt'),
      content: form.getValues('content'),
      style: activeStyle,
    })
    if (!derived) {
      setAiCoverError('Add a post title, excerpt, or body content first to derive a cover prompt.')
      return
    }
    setAiCoverError(null)
    setImageAiPrompt(derived)
    toast.success('Realistic photo prompt updated from blog content')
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
    const resolvedCoverPrompt = ensurePhotorealisticCoverPrompt(draft.coverImagePrompt, {
      title: draft.title,
      excerpt: draft.excerpt,
      content: draft.content,
      style: imageAiStyle,
    })
    if (resolvedCoverPrompt) {
      setImageAiPrompt(resolvedCoverPrompt)
      setAiCoverError(null)
      if (!form.getValues('cover_image_url')?.trim()) {
        setShowImageAi(true)
      }
    }
    setPendingDraft(null)
    setShowAiWriter(false)
    toast.success(
      draft.modelUsed
        ? `News-grounded draft generated with ${draft.modelUsed}`
        : 'AI draft generated'
    )
    if (draft.autoGenerateCover && resolvedCoverPrompt) {
      void handleGenerateCoverImage(resolvedCoverPrompt)
    }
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

  const onInvalid = (errors: FieldErrors<BlogPostFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: BlogPostFormValues) => {
    setIsSubmitting(true)
    setError(null)

    const payload: BlogPostFormValues = {
      ...values,
      published_at: values.published_at ? new Date(values.published_at).toISOString() : '',
    }

    try {
      const result = initialData?.id
        ? await updateBlogPost(initialData.id, payload)
        : await createBlogPost(payload)

      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        try {
          window.localStorage.removeItem(draftStorageKey)
        } catch {
          // ignore
        }
        toast.success(initialData?.id ? 'Blog post updated' : 'Blog post created')
        router.push('/admin/blog')
        router.refresh()
      }
    } catch (err: unknown) {
      const msg = getErrorMessage(err)
      setError(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const contentRegister = form.register('content')

  return (
    <div className="space-y-6 pb-8">
      {restorableDraft && (
        <div className="rounded-xl border border-adm-warn-border bg-adm-warn-bg p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-adm-warn-text">
          <span>
            Recovered an unsaved local draft
            {restorableDraft.savedAt
              ? ` from ${new Date(restorableDraft.savedAt).toLocaleTimeString()}`
              : ''}
            .
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (restorableDraft.title) form.setValue('title', restorableDraft.title, { shouldDirty: true })
                if (restorableDraft.slug) form.setValue('slug', restorableDraft.slug, { shouldDirty: true })
                if (restorableDraft.excerpt !== undefined) form.setValue('excerpt', restorableDraft.excerpt, { shouldDirty: true })
                if (restorableDraft.content) form.setValue('content', restorableDraft.content, { shouldDirty: true })
                if (restorableDraft.coverImagePrompt) setImageAiPrompt(restorableDraft.coverImagePrompt)
                setRestorableDraft(null)
                toast.success('Autosaved draft restored')
              }}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Restore Draft
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                try {
                  window.localStorage.removeItem(draftStorageKey)
                } catch {
                  // ignore
                }
                setRestorableDraft(null)
              }}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {aiWriterMounted && (
        <div className={showAiWriter ? 'block' : 'hidden'}>
          <BlogAiStudio
            onDraftGenerated={handleDraftGenerated}
            onClose={() => setShowAiWriter(false)}
          />
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-sm text-adm-danger-text"
          >
            {error}
          </div>
        )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className={editorMode === 'split' ? 'lg:col-span-12 space-y-6' : 'lg:col-span-8 space-y-6'}>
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
                    aria-pressed={editorMode === 'split'}
                    onClick={() => setEditorMode('split')}
                    className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                      editorMode === 'split'
                        ? 'bg-adm-surface text-adm-text shadow-sm'
                        : 'text-adm-muted hover:text-adm-text'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    Split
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
                  onClick={() => {
                    setAiWriterMounted(true)
                    setShowAiWriter((prev) => !prev)
                  }}
                >
                  <Sparkles className="w-4 h-4 mr-2 text-adm-accent" />
                  {showAiWriter ? 'Hide AI Writer' : 'AI Writer'}
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-adm-border overflow-hidden bg-adm-surface-2/40">
              {editorMode !== 'preview' && (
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
                  <button
                    type="button"
                    disabled={isUploadingInlineImage}
                    onClick={() => inlineImgInputRef.current?.click()}
                    aria-label="Upload and insert image"
                    title="Upload and insert image"
                    className="p-1.5 rounded-md text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors disabled:opacity-50"
                  >
                    {isUploadingInlineImage ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    ref={inlineImgInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                    className="sr-only"
                    onChange={handleInlineImageUpload}
                  />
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
              ) : editorMode === 'split' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-adm-border">
                  <textarea
                    id="blog-content"
                    {...contentRegister}
                    ref={(el) => {
                      contentRegister.ref(el)
                      contentRef.current = el
                    }}
                    rows={16}
                    className="w-full bg-transparent px-4 py-3 font-mono text-sm leading-relaxed text-adm-text placeholder:text-adm-subtle focus:outline-none resize-y"
                    placeholder="# Introduction&#10;&#10;Write your post content here using Markdown..."
                  />
                  <div
                    className={`min-h-[360px] max-h-[540px] overflow-y-auto custom-scrollbar p-5 prose prose-sm max-w-none text-adm-text ${
                      preferences.mode === 'dark' ? 'prose-invert' : ''
                    }`}
                  >
                    {contentVal.trim() ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{contentVal}</ReactMarkdown>
                    ) : (
                      <p className="text-adm-muted italic">Live Markdown preview appears here...</p>
                    )}
                  </div>
                </div>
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
      </div>

      <aside
        className={
          editorMode === 'split'
            ? 'lg:col-span-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start'
            : 'lg:col-span-4 space-y-5 lg:sticky lg:top-20'
        }
      >
        <Card>
          <CardContent className="pt-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-adm-border">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                Publishing
              </h3>
              {initialData?.id && statusVal === 'published' && slugVal && (
                <a
                  href={`/blog/${slugVal}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-adm-accent hover:underline"
                >
                  View live
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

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

            {statusVal === 'published' && (
              <div className="space-y-1.5">
                <label htmlFor="blog-published-at" className="adm-label flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-adm-accent" />
                  Publish Date / Schedule
                </label>
                <input
                  id="blog-published-at"
                  type="datetime-local"
                  {...form.register('published_at')}
                  className="adm-input text-xs sm:text-sm"
                />
                <p className="adm-hint">
                  Leave blank to publish immediately, or choose a future date to schedule publication.
                </p>
              </div>
            )}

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

            <div className="flex items-center justify-between pt-2 border-t border-adm-border text-xs text-adm-muted">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-adm-subtle" />
                Est. reading time
              </span>
              <span className="font-semibold text-adm-text adm-num">
                {readMinutes} min ({wordCount.toLocaleString()} words)
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-4">
            {showImageAi && (
              <div className="p-3.5 bg-adm-accent-soft border border-adm-accent/30 rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-adm-text flex items-center gap-2">
                    <Bot className="w-4 h-4 text-adm-accent" />
                    Generate Cover Image
                  </h4>
                  <button
                    type="button"
                    onClick={() => handlePullPromptFromBlog()}
                    disabled={isGeneratingImage}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-adm-accent hover:underline disabled:opacity-50"
                    title="Auto-build realistic photo prompt from your blog title, excerpt, and headings"
                  >
                    <Wand2 className="w-3 h-3" />
                    From Blog
                  </button>
                </div>
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-adm-muted">
                    Realistic Photo Style (High CTR)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {COVER_IMAGE_STYLE_OPTIONS.map((opt) => {
                      const active = imageAiStyle === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isGeneratingImage}
                          title={opt.hint}
                          onClick={() => {
                            setImageAiStyle(opt.id)
                            const derived = buildCoverPromptFromBlog({
                              title: form.getValues('title'),
                              excerpt: form.getValues('excerpt'),
                              content: form.getValues('content'),
                              style: opt.id,
                            })
                            if (derived) {
                              setAiCoverError(null)
                              setImageAiPrompt(derived)
                            }
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                            active
                              ? 'border-adm-accent bg-adm-accent text-adm-accent-fg'
                              : 'border-adm-border bg-adm-surface text-adm-muted hover:text-adm-text'
                          }`}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <textarea
                  aria-label="Cover image generation prompt"
                  value={imageAiPrompt}
                  onChange={(e) => {
                    setImageAiPrompt(e.target.value)
                    if (aiCoverError) setAiCoverError(null)
                  }}
                  placeholder="Auto-filled as a photorealistic magazine scene from your blog, or describe a real-world scene..."
                  className="adm-input text-xs leading-relaxed"
                  rows={4}
                />
                {aiCoverError && (
                  <p role="alert" className="adm-error leading-snug">
                    {aiCoverError}
                  </p>
                )}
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
                    onClick={() => handleGenerateCoverImage()}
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
              value={coverImageVal}
              onChange={(url) => {
                setAiCoverError(null)
                form.setValue('cover_image_url', url, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }}
              error={form.formState.errors.cover_image_url?.message || (!showImageAi ? aiCoverError || undefined : undefined)}
              extraActions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const nextOpen = !showImageAi
                    setShowImageAi(nextOpen)
                    if (nextOpen && !imageAiPrompt.trim()) {
                      const derived = buildCoverPromptFromBlog({
                        title: form.getValues('title'),
                        excerpt: form.getValues('excerpt'),
                        content: form.getValues('content'),
                        style: imageAiStyle,
                      })
                      if (derived) setImageAiPrompt(derived)
                    }
                  }}
                >
                  <Sparkles className="w-4 h-4 mr-2 text-adm-accent" />
                  AI Generate
                </Button>
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                Live Blog Card Preview
              </span>
              <span className="text-[11px] font-mono text-adm-subtle">/blog</span>
            </div>
            <div className="rounded-xl border border-adm-border bg-adm-surface-2/60 overflow-hidden">
              <div className="relative aspect-video bg-adm-surface border-b border-adm-border flex items-center justify-center overflow-hidden">
                {hasSafeCover ? (
                  <Image
                    src={coverImageVal}
                    alt={titleVal || 'Blog post cover preview'}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <span className="text-[11px] text-adm-subtle">No cover image</span>
                )}
              </div>
              <div className="p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-adm-subtle">
                  <span className="truncate">{authorVal}</span>
                  <span className="shrink-0 adm-num">{readMinutes} min read</span>
                </div>
                <h4 className="text-sm font-semibold text-adm-text line-clamp-2 leading-snug">
                  {titleVal.trim() || 'Untitled Blog Post'}
                </h4>
                <p className="text-xs text-adm-muted line-clamp-2 leading-relaxed">
                  {excerptVal.trim() ||
                    'Add a short excerpt to preview how this article summarizes on the blog index.'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </aside>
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
