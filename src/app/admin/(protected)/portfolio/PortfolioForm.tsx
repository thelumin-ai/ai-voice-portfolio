'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useForm, useFieldArray, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Bot, ExternalLink, Loader2, Plus, Sparkles, Star, Trash2, UploadCloud, Wand2 } from 'lucide-react'
import { portfolioSchema, PortfolioFormValues } from '@/lib/validations/portfolio'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { createClient } from '@/lib/supabase/client'
import { generateAndUploadAiCover } from '@/lib/admin/aiCoverUpload'
import {
  buildCoverPromptFromPortfolio,
  COVER_IMAGE_STYLE_OPTIONS,
  type CoverImageStyle,
} from '@/lib/admin/coverPrompt'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { isSafeHttpUrl } from '@/lib/url'
import { getErrorMessage } from '@/lib/errors'
import type { PortfolioProject } from '@/lib/types'
import { createPortfolioProject, updatePortfolioProject } from './actions'

const TipTapEditor = dynamic(
  () => import('./TipTapEditor').then((mod) => mod.TipTapEditor),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[240px] border border-adm-border rounded-xl bg-adm-surface-2/40 animate-pulse" />
    ),
  }
)

const ALLOWED_MEDIA_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'avif',
  'mp4',
  'webm',
  'mov',
  'mp3',
  'wav',
  'ogg',
  'm4a',
  'json',
])

const ALLOWED_MEDIA_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/webm',
  'application/json',
])

const MAX_IMAGE_OR_JSON_BYTES = 5 * 1024 * 1024
const MAX_AV_BYTES = 25 * 1024 * 1024

function validatePortfolioUploadFile(
  file: File,
  allowedKind?: 'audio' | 'video' | 'any'
): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  if (!ALLOWED_MEDIA_EXTENSIONS.has(ext)) {
    return `Unsupported file type ".${ext || 'unknown'}". SVG, HTML, and script files are blocked.`
  }
  if (!file.type || !ALLOWED_MEDIA_MIMES.has(file.type)) {
    return `Unsupported or missing MIME type "${file.type || 'unknown'}".`
  }
  const isAudio = file.type.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(ext)
  const isVideo = file.type.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)
  if (allowedKind === 'audio' && !isAudio) {
    return 'Please upload a valid audio file (MP3, WAV, OGG, or M4A).'
  }
  if (allowedKind === 'video' && !isVideo) {
    return 'Please upload a valid video file (MP4, WebM, or MOV).'
  }
  const maxBytes = isAudio || isVideo ? MAX_AV_BYTES : MAX_IMAGE_OR_JSON_BYTES
  if (file.size > maxBytes) {
    return `File "${file.name}" exceeds the ${maxBytes / (1024 * 1024)} MB limit.`
  }
  return null
}

interface PortfolioFormProps {
  initialData?: Partial<PortfolioProject> & { id?: string }
}

export function PortfolioForm({ initialData }: PortfolioFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aiCoverError, setAiCoverError] = useState<string | null>(null)
  const [mediaUploadError, setMediaUploadError] = useState<string | null>(null)
  const [uploadingPrimaryMedia, setUploadingPrimaryMedia] = useState(false)
  const [uploadingMedia, setUploadingMedia] = useState(false)

  const [showImageAi, setShowImageAi] = useState(false)
  const [imageAiStyle, setImageAiStyle] = useState<CoverImageStyle>('editorial-photo')
  const [imageAiPrompt, setImageAiPrompt] = useState('')
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)

  const supabase = useMemo(() => createClient(), [])

  const normalizedProjectType =
    initialData?.project_type === 'webrtc' ||
    initialData?.project_type === 'audio' ||
    initialData?.project_type === 'video' ||
    initialData?.project_type === 'iframe'
      ? initialData.project_type
      : 'webrtc'

  const normalizedPlatform =
    initialData?.voice_platform === 'retell'
      ? 'retell'
      : initialData?.voice_platform === 'elevenlabs'
      ? 'elevenlabs'
      : 'vapi'

  const normalizedStatus =
    initialData?.status === 'draft' || initialData?.status === 'archived'
      ? initialData.status
      : 'published'

  const form = useForm<PortfolioFormValues>({
    resolver: zodResolver(portfolioSchema),
    defaultValues: {
      id: initialData?.id,
      slug: initialData?.slug ?? '',
      title: initialData?.title ?? '',
      industry_tag: initialData?.industry_tag ?? '',
      short_description: initialData?.short_description ?? '',
      case_study_body: initialData?.case_study_body ?? '',
      metrics: Array.isArray(initialData?.metrics) ? initialData.metrics : [],
      integrations: Array.isArray(initialData?.integrations) ? initialData.integrations : [],
      media_files: Array.isArray(initialData?.media_files) ? initialData.media_files : [],
      project_type: normalizedProjectType,
      media_url: initialData?.media_url ?? '',
      api_key: initialData?.api_key ?? '',
      clear_api_key: false,
      cover_image_url: initialData?.cover_image_url ?? '',
      status: normalizedStatus,
      is_featured: Boolean(initialData?.is_featured),
      display_order: typeof initialData?.display_order === 'number' ? initialData.display_order : 0,
      voice_platform: normalizedPlatform,
    },
  })

  const { fields: metricFields, append: appendMetric, remove: removeMetric } = useFieldArray({
    control: form.control,
    name: 'metrics',
  })

  const { fields: mediaFields, append: appendMedia, remove: removeMedia } = useFieldArray({
    control: form.control,
    name: 'media_files',
  })

  const handleGenerateCoverImage = async () => {
    let resolvedPrompt = imageAiPrompt.trim()
    if (!resolvedPrompt) {
      resolvedPrompt = buildCoverPromptFromPortfolio({
        title: form.getValues('title'),
        industryTag: form.getValues('industry_tag'),
        description: form.getValues('short_description'),
        style: imageAiStyle,
      })
      if (resolvedPrompt) setImageAiPrompt(resolvedPrompt)
    }
    if (!resolvedPrompt) {
      setAiCoverError('Enter a project title/description first, or type a cover prompt above.')
      return
    }
    setIsGeneratingImage(true)
    setAiCoverError(null)
    try {
      const { publicUrl, provider } = await generateAndUploadAiCover({
        supabase,
        prompt: resolvedPrompt,
        folder: 'covers',
      })
      form.setValue('cover_image_url', publicUrl, { shouldValidate: true, shouldDirty: true })
      setShowImageAi(false)
      toast.success(provider ? `AI cover image generated with ${provider}` : 'AI cover image generated')
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Error generating cover image')
      setAiCoverError(msg)
      toast.error(msg)
    } finally {
      setIsGeneratingImage(false)
    }
  }

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingMedia(true)
    setMediaUploadError(null)
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const validationError = validatePortfolioUploadFile(file, 'any')
        if (validationError) {
          throw new Error(validationError)
        }
        const fileExt =
          file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'
        let type: 'image' | 'video' | 'audio' | 'json' = 'image'
        if (file.type.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(fileExt)) type = 'video'
        else if (file.type.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(fileExt)) type = 'audio'
        else if (file.type === 'application/json' || fileExt === 'json') type = 'json'

        let publicUrl = ''
        if (type === 'image' && file.size <= 4 * 1024 * 1024) {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('folder', 'portfolio_files')
          formData.append('prefix', 'media')
          const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
          const uploaded = (await res.json().catch(() => ({}))) as {
            publicUrl?: string
            error?: string
          }
          if (res.ok && uploaded.publicUrl) {
            publicUrl = uploaded.publicUrl
          } else if (res.status !== 413) {
            throw new Error(uploaded.error || 'Failed to upload image')
          }
        }

        if (!publicUrl) {
          const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`
          const filePath = `portfolio_files/${fileName}`

          const { error: uploadError } = await supabase.storage
            .from('portfolio_media')
            .upload(filePath, file, { contentType: file.type || undefined })

          if (uploadError) throw uploadError

          const { data } = supabase.storage.from('portfolio_media').getPublicUrl(filePath)
          publicUrl = data.publicUrl
        }

        appendMedia({
          url: publicUrl,
          type,
          name: file.name,
        })

        const projectType = form.getValues('project_type')
        const currentMediaUrl = form.getValues('media_url')
        if (
          !currentMediaUrl &&
          ((projectType === 'audio' && type === 'audio') ||
            (projectType === 'video' && type === 'video'))
        ) {
          form.setValue('media_url', publicUrl, { shouldDirty: true })
        }
      }
      toast.success('Additional media uploaded')
    } catch (err: unknown) {
      setMediaUploadError(`Error uploading media: ${getErrorMessage(err)}`)
    } finally {
      setUploadingMedia(false)
      if (e.target) e.target.value = ''
    }
  }

  const handlePrimaryAudioVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const currentProjectType = form.getValues('project_type')
    const validationError = validatePortfolioUploadFile(
      file,
      currentProjectType === 'audio' ? 'audio' : currentProjectType === 'video' ? 'video' : 'any'
    )
    if (validationError) {
      setError(validationError)
      e.target.value = ''
      return
    }

    setUploadingPrimaryMedia(true)
    setError(null)
    try {
      const fileExt =
        file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`
      const filePath = `portfolio_assets/${fileName}`
      const { error: uploadError } = await supabase.storage
        .from('portfolio_media')
        .upload(filePath, file, { contentType: file.type || undefined })
      if (uploadError) throw uploadError
      const { data } = supabase.storage.from('portfolio_media').getPublicUrl(filePath)
      form.setValue('media_url', data.publicUrl, { shouldValidate: true, shouldDirty: true })
      toast.success('Primary media file uploaded')
    } catch (err: unknown) {
      setError(`Upload failed: ${getErrorMessage(err)}`)
    } finally {
      setUploadingPrimaryMedia(false)
      e.target.value = ''
    }
  }

  const onInvalid = (errors: FieldErrors<PortfolioFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: PortfolioFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = initialData?.id
        ? await updatePortfolioProject(initialData.id, values)
        : await createPortfolioProject(values)

      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success(initialData?.id ? 'Portfolio project updated' : 'Portfolio project created')
        router.push('/admin/portfolio')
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

  const titleVal = useWatch({ control: form.control, name: 'title' }) || ''
  const shortDescVal = useWatch({ control: form.control, name: 'short_description' }) || ''
  const descLength = shortDescVal.length
  const projectType = useWatch({ control: form.control, name: 'project_type' })
  const voicePlatform = useWatch({ control: form.control, name: 'voice_platform' }) || 'vapi'
  const mediaUrl = useWatch({ control: form.control, name: 'media_url' }) || ''
  const industryTagVal = useWatch({ control: form.control, name: 'industry_tag' }) || ''
  const coverImageUrlVal = useWatch({ control: form.control, name: 'cover_image_url' }) || ''
  const caseStudyBodyVal = useWatch({ control: form.control, name: 'case_study_body' }) || ''
  const watchedMediaFiles = useWatch({ control: form.control, name: 'media_files' }) || []
  const watchedIntegrations = useWatch({ control: form.control, name: 'integrations' }) || []
  const watchedMetrics = useWatch({ control: form.control, name: 'metrics' }) || []
  const slugVal = useWatch({ control: form.control, name: 'slug' }) || ''
  const statusVal = useWatch({ control: form.control, name: 'status' }) || 'published'
  const isFeaturedVal = Boolean(useWatch({ control: form.control, name: 'is_featured' }))
  const hasSafeCover =
    Boolean(coverImageUrlVal) &&
    (isSafeHttpUrl(coverImageUrlVal) ||
      (coverImageUrlVal.startsWith('/') && !coverImageUrlVal.startsWith('//')))

  return (
    <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6 pb-16">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-sm text-adm-danger-text"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-6">
      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pf-title" className="adm-label">
                Project Title <span className="text-adm-danger-text">*</span>
              </label>
              <input
                id="pf-title"
                {...form.register('title')}
                className="adm-input"
                placeholder="e.g. Real Estate Speed-to-Lead Agent"
              />
              {form.formState.errors.title && (
                <p className="adm-error">
                  {String(form.formState.errors.title?.message || '')}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pf-category" className="adm-label">
                Industry Tag <span className="text-adm-danger-text">*</span>
              </label>
              <CategorySelect
                id="pf-category"
                value={industryTagVal}
                onChange={(val) =>
                  form.setValue('industry_tag', val, { shouldValidate: true, shouldDirty: true })
                }
              />
              {form.formState.errors.industry_tag && (
                <p className="adm-error">
                  {String(form.formState.errors.industry_tag?.message || '')}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pf-slug" className="adm-label">
              Case Study URL Slug (Optional)
            </label>
            <input
              id="pf-slug"
              {...form.register('slug')}
              className="adm-input font-mono text-xs sm:text-sm"
              placeholder="auto-generated-from-title"
            />
            <p className="adm-hint font-mono">
              Shareable page: /portfolio/{slugVal || 'auto-generated-slug'}
            </p>
            {form.formState.errors.slug && (
              <p className="adm-error">{String(form.formState.errors.slug.message || '')}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pf-description" className="adm-label">
              Portfolio Description <span className="text-adm-danger-text">*</span>
            </label>
            <textarea
              id="pf-description"
              {...form.register('short_description')}
              rows={5}
              maxLength={2500}
              placeholder="Enter a detailed description of the project (up to 2,500 characters)..."
              className="adm-input resize-y"
            />
            <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
              {form.formState.errors.short_description ? (
                <p className="adm-error font-medium">
                  {String(form.formState.errors.short_description?.message || '')}
                </p>
              ) : (
                <span className="adm-hint">
                  Previews display first 400 characters; full modal displays complete text.
                </span>
              )}
              <span
                className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                  descLength >= 2500
                    ? 'bg-adm-danger-bg text-adm-danger-text border-adm-danger-border'
                    : descLength >= 2300
                    ? 'bg-adm-warn-bg text-adm-warn-text border-adm-warn-border'
                    : 'bg-adm-surface-2 text-adm-muted border-adm-border'
                }`}
              >
                {descLength.toLocaleString()} / 2,500 characters
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pf-type" className="adm-label">
                Project Type
              </label>
              <select
                id="pf-type"
                {...form.register('project_type')}
                className="adm-input"
              >
                <option value="webrtc">Interactive Voice Agent (ElevenLabs / Vapi / Retell)</option>
                <option value="iframe">Shareable AI Demo Link (Embed)</option>
                <option value="audio">Audio Call Recording</option>
                <option value="video">Video Demonstration</option>
              </select>
            </div>

            {(projectType === 'webrtc' || projectType === 'iframe') && (
              <div className="space-y-1.5">
                <label htmlFor="pf-platform" className="adm-label">
                  Platform Type
                </label>
                <select
                  id="pf-platform"
                  {...form.register('voice_platform')}
                  className="adm-input"
                >
                  <option value="vapi">Vapi.ai</option>
                  <option value="elevenlabs">ElevenLabs Conversational AI</option>
                  <option value="retell">Retell AI</option>
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="pf-media-url" className="adm-label">
                {projectType === 'webrtc'
                  ? `${voicePlatform === 'retell' ? 'Retell' : voicePlatform === 'elevenlabs' ? 'ElevenLabs' : 'Vapi'} Agent Link or ID`
                  : projectType === 'iframe'
                  ? 'Shareable Demo URL or Agent Link'
                  : 'Media File / URL (Audio or Video)'}
              </label>
              <div className="flex gap-2">
                <input
                  id="pf-media-url"
                  {...form.register('media_url')}
                  className="adm-input flex-1"
                  placeholder={projectType === 'webrtc' ? 'e.g. 087efbdc-...' : 'https://...'}
                />
                {(projectType === 'audio' || projectType === 'video') && (
                  <label className="cursor-pointer inline-flex items-center justify-center px-3.5 rounded-lg border border-adm-border bg-adm-surface-2 text-adm-text hover:bg-adm-border/60 focus-within:ring-2 focus-within:ring-adm-accent transition-colors shrink-0">
                    <UploadCloud className="w-4 h-4 mr-1.5" />
                    <span className="text-xs font-medium">
                      {uploadingPrimaryMedia ? 'Uploading...' : 'Upload'}
                    </span>
                    <input
                      type="file"
                      className="sr-only"
                      accept={
                        projectType === 'audio'
                          ? 'audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a'
                          : 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov'
                      }
                      disabled={uploadingPrimaryMedia}
                      onChange={handlePrimaryAudioVideoUpload}
                    />
                  </label>
                )}
              </div>
              {mediaUrl && (projectType === 'audio' || projectType === 'video') && (
                <div className="mt-2 p-3 bg-adm-surface-2/60 border border-adm-border rounded-lg">
                  <p className="text-[10px] uppercase font-bold text-adm-muted mb-2">
                    Media Preview
                  </p>
                  {projectType === 'audio' ? (
                    <audio src={mediaUrl} controls className="w-full h-8" />
                  ) : (
                    <video src={mediaUrl} controls className="w-full aspect-video rounded-md" />
                  )}
                  <p className="text-xs text-adm-subtle mt-1 truncate">{mediaUrl}</p>
                </div>
              )}
              <p className="adm-hint">
                {projectType === 'webrtc'
                  ? 'Enter the assistant UUID from the voice platform.'
                  : projectType === 'iframe'
                  ? 'Paste the shareable https:// demo URL provided by the AI platform.'
                  : 'Upload an audio/video file or paste a direct media URL.'}
              </p>
            </div>

            {projectType === 'webrtc' && (
              <div className="space-y-1.5">
                <label htmlFor="pf-api-key" className="adm-label flex items-center gap-2">
                  <span>
                    {voicePlatform === 'vapi' ? 'Custom Vapi Public Key' : 'Custom Secret API Key'}
                  </span>
                  <span className="text-[11px] bg-adm-surface-2 border border-adm-border px-2 py-0.5 rounded text-adm-muted">
                    Optional
                  </span>
                  {voicePlatform !== 'vapi' && initialData?.has_api_key && (
                    <span className="text-[11px] bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-semibold">
                      Key Saved
                    </span>
                  )}
                </label>
                <input
                  id="pf-api-key"
                  type={voicePlatform === 'vapi' ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...form.register('api_key')}
                  className="adm-input"
                  placeholder={
                    voicePlatform !== 'vapi' && initialData?.has_api_key
                      ? '•••••••••••• (leave blank to keep existing key)'
                      : 'Leave blank to use default key from Settings'
                  }
                />
                {voicePlatform !== 'vapi' && initialData?.has_api_key && (
                  <label className="inline-flex items-center gap-2 text-xs text-adm-muted pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register('clear_api_key')}
                      className="adm-checkbox"
                    />
                    Clear saved project API key on save
                  </label>
                )}
                <p className="adm-hint">
                  {voicePlatform === 'vapi'
                    ? 'If this Vapi agent lives on a client account, provide its public key here.'
                    : 'Stored write-only on the server and never sent back to browsers.'}
                </p>
              </div>
            )}

          </div>
        </CardContent>
      </Card>

      {/* Additional Media */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-adm-text">
                Additional Media Files (Images, Video, Audio, JSON)
              </h3>
              <p className="adm-hint">Attach supplementary screenshots, call recordings, or flow JSON.</p>
            </div>
            <label className="cursor-pointer inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-adm-accent hover:bg-adm-accent-hover text-adm-accent-fg text-sm font-medium focus-within:ring-2 focus-within:ring-adm-accent transition-colors">
              <UploadCloud className="w-4 h-4 mr-2" />
              <span>{uploadingMedia ? 'Uploading...' : 'Add Files'}</span>
              <input
                type="file"
                className="sr-only"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/ogg,audio/mp4,application/json,.json"
                onChange={handleMediaUpload}
                disabled={uploadingMedia}
              />
            </label>
          </div>
          {mediaUploadError && <p className="adm-error">{mediaUploadError}</p>}

          <div className="space-y-3">
            {mediaFields.map((field, index) => {
              const currentMedia = watchedMediaFiles[index]
              const fileType = currentMedia?.type
              const fileUrl = currentMedia?.url || ''
              const safeImg =
                fileType === 'image' &&
                (isSafeHttpUrl(fileUrl) || (fileUrl.startsWith('/') && !fileUrl.startsWith('//')))
              return (
                <div
                  key={field.id}
                  className="flex flex-wrap sm:flex-nowrap gap-4 items-center p-3 border border-adm-border rounded-xl bg-adm-surface-2/50"
                >
                  <div className="flex-1 min-w-0 flex gap-3.5 items-center">
                    {safeImg ? (
                      <Image
                        src={fileUrl}
                        alt="Media preview"
                        width={48}
                        height={48}
                        unoptimized
                        className="w-12 h-12 object-cover rounded-lg border border-adm-border shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 shrink-0 flex items-center justify-center bg-adm-surface border border-adm-border rounded-lg text-xs font-bold text-adm-muted uppercase">
                        {fileType === 'video'
                          ? 'VID'
                          : fileType === 'audio'
                          ? 'AUD'
                          : fileType === 'json'
                          ? 'JSON'
                          : 'FILE'}
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <input
                        {...form.register(`media_files.${index}.name`)}
                        placeholder="File name or description"
                        className="adm-input"
                      />
                      <p className="text-xs text-adm-subtle truncate" title={fileUrl}>
                        {fileUrl}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 shrink-0 w-full sm:w-32">
                    <select
                      {...form.register(`media_files.${index}.type`)}
                      className="adm-input"
                    >
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                      <option value="audio">Audio</option>
                      <option value="json">JSON</option>
                    </select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeMedia(index)}
                      className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              )
            })}
            {mediaFields.length === 0 && (
              <p className="text-sm text-adm-muted text-center py-4">
                No additional media files added yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Case Study */}
      <Card>
        <CardContent className="p-6 space-y-3">
          <label className="adm-label">Case Study Body</label>
          <TipTapEditor
            content={caseStudyBodyVal}
            onChange={(content) => form.setValue('case_study_body', content, { shouldDirty: true })}
          />
        </CardContent>
      </Card>

      {/* Metrics & Integrations */}
      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="adm-label">Key Metrics</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => appendMetric({ label: '', value: '' })}
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Add Metric
              </Button>
            </div>
            {metricFields.map((field, index) => {
              const metricErr = form.formState.errors.metrics?.[index]
              return (
                <div key={field.id} className="space-y-1">
                  <div className="flex gap-2 items-start">
                    <input
                      {...form.register(`metrics.${index}.label`)}
                      placeholder="Label (e.g. Conversion Rate)"
                      aria-label={`Metric ${index + 1} label`}
                      className="adm-input flex-1 min-w-0"
                    />
                    <input
                      {...form.register(`metrics.${index}.value`)}
                      placeholder="Value (e.g. 34%)"
                      aria-label={`Metric ${index + 1} value`}
                      className="adm-input flex-1 min-w-0"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Remove metric"
                      onClick={() => removeMetric(index)}
                      className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  {(metricErr?.label?.message || metricErr?.value?.message) && (
                    <p className="adm-error">
                      {String(metricErr.label?.message || metricErr.value?.message || '')}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <div className="space-y-3 pt-4 border-t border-adm-border">
            <div className="flex items-center justify-between gap-2">
              <label className="adm-label">Integrations</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const current = form.getValues('integrations') || []
                  form.setValue('integrations', [...current, ''], { shouldDirty: true })
                }}
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Add Integration
              </Button>
            </div>
            {watchedIntegrations.map((integration: string, index: number) => (
              <div key={index} className="flex gap-2 items-start">
                <input
                  value={integration}
                  aria-label={`Integration ${index + 1}`}
                  onChange={(e) => {
                    const current = [...form.getValues('integrations')]
                    current[index] = e.target.value
                    form.setValue('integrations', current, { shouldDirty: true })
                  }}
                  placeholder="e.g. Follow Up Boss, HubSpot, Calendly"
                  className="adm-input flex-1 min-w-0"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Remove integration"
                  onClick={() => {
                    const current = [...form.getValues('integrations')]
                    current.splice(index, 1)
                    form.setValue('integrations', current, { shouldDirty: true })
                  }}
                  className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      </div>

      {/* Right Rail: Publishing, Cover Image & Live Card Preview */}
      <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-adm-border">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                Publishing
              </h3>
              {initialData?.id && statusVal === 'published' && slugVal && (
                <a
                  href={`/portfolio/${slugVal}`}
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
              <label htmlFor="pf-status" className="adm-label">
                Status
              </label>
              <select
                id="pf-status"
                {...form.register('status')}
                className="adm-input"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <label
              htmlFor="is_featured"
              className="flex items-center gap-2.5 rounded-xl border border-adm-border bg-adm-surface-2/60 p-3 cursor-pointer hover:border-adm-accent/40 transition-colors"
            >
              <input
                type="checkbox"
                id="is_featured"
                {...form.register('is_featured')}
                className="adm-checkbox"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-adm-text">Feature on Home Page</p>
                <p className="text-[11px] text-adm-muted">Highlight this project in the main grid</p>
              </div>
            </label>
          </CardContent>
        </Card>

        <Card
          className={
            form.formState.errors.cover_image_url ? 'border-adm-danger-border' : ''
          }
        >
          <CardContent className="p-5 space-y-4">
            {showImageAi && (
              <div className="p-3.5 bg-adm-accent-soft border border-adm-accent/30 rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-adm-text flex items-center gap-2">
                    <Bot className="w-4 h-4 text-adm-accent" />
                    Generate Cover Image
                  </h4>
                  <button
                    type="button"
                    disabled={isGeneratingImage}
                    onClick={() => {
                      const derived = buildCoverPromptFromPortfolio({
                        title: form.getValues('title'),
                        industryTag: form.getValues('industry_tag'),
                        description: form.getValues('short_description'),
                        style: imageAiStyle,
                      })
                      if (!derived) {
                        setAiCoverError('Add a project title or description first.')
                        return
                      }
                      setAiCoverError(null)
                      setImageAiPrompt(derived)
                      toast.success('Realistic photo prompt updated from project details')
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-adm-accent hover:underline disabled:opacity-50"
                  >
                    <Wand2 className="w-3 h-3" />
                    From Project
                  </button>
                </div>
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-adm-muted">
                    Realistic Photo Style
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
                            const derived = buildCoverPromptFromPortfolio({
                              title: form.getValues('title'),
                              industryTag: form.getValues('industry_tag'),
                              description: form.getValues('short_description'),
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
                  value={imageAiPrompt}
                  onChange={(e) => {
                    setImageAiPrompt(e.target.value)
                    if (aiCoverError) setAiCoverError(null)
                  }}
                  placeholder="Auto-filled as a photorealistic scene from your project, or describe a real-world photo..."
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
              label="Portfolio Cover Image"
              hint="Required. PNG, JPG, WebP, GIF, or AVIF up to 5 MB."
              required
              folder="covers"
              prefix="cover"
              aspect="video"
              value={coverImageUrlVal}
              onChange={(url) => {
                setAiCoverError(null)
                form.setValue('cover_image_url', url, { shouldValidate: true, shouldDirty: true })
              }}
              error={
                form.formState.errors.cover_image_url?.message
                  ? String(form.formState.errors.cover_image_url.message)
                  : !showImageAi
                  ? aiCoverError || undefined
                  : undefined
              }
              extraActions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const nextOpen = !showImageAi
                    setShowImageAi(nextOpen)
                    if (nextOpen && !imageAiPrompt.trim()) {
                      const derived = buildCoverPromptFromPortfolio({
                        title: form.getValues('title'),
                        industryTag: form.getValues('industry_tag'),
                        description: form.getValues('short_description'),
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
            <input type="hidden" {...form.register('cover_image_url')} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                Live Card Preview
              </span>
              <span className="text-[11px] font-mono text-adm-subtle capitalize">
                {projectType === 'webrtc' ? voicePlatform : projectType}
              </span>
            </div>

            <div className="rounded-xl border border-adm-border bg-adm-surface-2/60 overflow-hidden">
              <div className="relative aspect-video bg-adm-surface border-b border-adm-border flex items-center justify-center overflow-hidden">
                {hasSafeCover ? (
                  <Image
                    src={coverImageUrlVal}
                    alt={titleVal || 'Portfolio cover preview'}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <span className="text-[11px] text-adm-subtle">Cover image required</span>
                )}
                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                  {industryTagVal && (
                    <span className="rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-0.5">
                      {industryTagVal}
                    </span>
                  )}
                  {isFeaturedVal && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 text-black text-[10px] font-bold px-2 py-0.5">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      Featured
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3.5 space-y-2.5">
                <h4 className="text-sm font-semibold text-adm-text line-clamp-2 leading-snug">
                  {titleVal.trim() || 'Untitled Portfolio Project'}
                </h4>
                <p className="text-xs text-adm-muted line-clamp-2 leading-relaxed">
                  {shortDescVal.trim() ||
                    'Your project description preview will appear here as you type.'}
                </p>
                {watchedMetrics.filter((m) => m?.label || m?.value).length > 0 && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {watchedMetrics
                      .filter((m) => m?.label || m?.value)
                      .slice(0, 2)
                      .map((m, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-adm-border bg-adm-surface px-2.5 py-1.5"
                        >
                          <p className="text-xs font-bold text-adm-accent truncate adm-num">
                            {m.value || '—'}
                          </p>
                          <p className="text-[10px] text-adm-subtle truncate">
                            {m.label || 'Metric'}
                          </p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </aside>
      </div>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty}
        submitLabel={initialData?.id ? 'Update Project' : 'Create Project'}
        cancelHref="/admin/portfolio"
      />
    </form>
  )
}

const DEFAULT_CATEGORIES = [
  'Sales Automation',
  'IVR Systems',
  'Scheduling Engines',
  'CRM Integrations',
  'Healthcare AI',
  'Real Estate',
  'Solar & Energy',
  'Customer Support',
  'Home Services',
  'Consulting & Agencies',
  'Finance & Insurance',
  'Multi-Language',
  'AI Dashboards',
]

function CategorySelect({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (val: string) => void
}) {
  const [customCategories, setCustomCategories] = useState<string[]>([])
  const [showCustomInput, setShowCustomInput] = useState(false)
  const [customValue, setCustomValue] = useState('')

  const allCategories =
    value &&
    !DEFAULT_CATEGORIES.includes(value) &&
    value !== '__other__' &&
    !customCategories.includes(value)
      ? [...DEFAULT_CATEGORIES, ...customCategories, value]
      : [...DEFAULT_CATEGORIES, ...customCategories]

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value
    if (selected === '__other__') {
      setShowCustomInput(true)
      setCustomValue('')
    } else {
      setShowCustomInput(false)
      onChange(selected)
    }
  }

  const handleCustomSubmit = () => {
    const trimmed = customValue.trim()
    if (!trimmed) return

    if (!allCategories.includes(trimmed)) {
      setCustomCategories((prev) => [...prev, trimmed])
    }
    onChange(trimmed)
    setShowCustomInput(false)
    setCustomValue('')
  }

  const selectValue = showCustomInput
    ? '__other__'
    : allCategories.includes(value)
    ? value
    : value || ''

  return (
    <div className="space-y-2">
      <select
        id={id}
        value={selectValue}
        onChange={handleSelectChange}
        className="adm-input"
      >
        <option value="" disabled>
          Select a category...
        </option>
        {allCategories.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
        <option value="__other__">Other (Custom Category)</option>
      </select>

      {showCustomInput && (
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleCustomSubmit()
              }
            }}
            placeholder="Enter custom category name..."
            className="adm-input flex-1"
            autoFocus
          />
          <Button
            type="button"
            size="sm"
            onClick={handleCustomSubmit}
            disabled={!customValue.trim()}
          >
            Add
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowCustomInput(false)}
          >
            Cancel
          </Button>
        </div>
      )}

      {value && (
        <p className="adm-hint">
          Selected: <span className="font-medium text-adm-accent">{value}</span>
        </p>
      )}
    </div>
  )
}
