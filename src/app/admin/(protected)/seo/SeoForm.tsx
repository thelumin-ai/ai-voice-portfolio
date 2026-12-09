'use client'

import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Globe } from 'lucide-react'
import { seoSchema, SeoFormValues } from '@/lib/validations/seo'
import { Card, CardContent } from '@/components/ui/card'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { getErrorMessage } from '@/lib/errors'
import { getSiteUrl } from '@/lib/seo/site'
import { createSeoSetting, updateSeoSetting } from './actions'

const SEO_ROUTE_PRESETS = ['/', '/portfolio', '/playground', '/use-cases', '/blog', '/privacy', '/terms']

interface SeoFormProps {
  initialData?: Partial<SeoFormValues> & { id?: string }
}

function getLengthTone(len: number, min: number, max: number): string {
  if (len === 0) return 'text-adm-subtle'
  if (len < min) return 'text-adm-warn-text'
  if (len <= max) return 'text-adm-success-text'
  return 'text-adm-danger-text'
}

export function SeoForm({ initialData }: SeoFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<SeoFormValues>({
    resolver: zodResolver(seoSchema),
    defaultValues: {
      id: initialData?.id,
      page_path: initialData?.page_path ?? '/',
      title: initialData?.title ?? '',
      description: initialData?.description ?? '',
      keywords: initialData?.keywords ?? '',
      og_image_url: initialData?.og_image_url ?? '',
    },
  })

  const watchedPagePath = useWatch({ control: form.control, name: 'page_path' })
  const watchedTitle = useWatch({ control: form.control, name: 'title' })
  const watchedDesc = useWatch({ control: form.control, name: 'description' })
  const watchedOgImage = useWatch({ control: form.control, name: 'og_image_url' })
  const pagePath = watchedPagePath || '/'
  const titleVal = watchedTitle || ''
  const descVal = watchedDesc || ''
  const previewDomain = getSiteUrl().replace(/^https?:\/\//, '')

  const onSubmit = async (values: SeoFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = initialData?.id
        ? await updateSeoSetting(initialData.id, values)
        : await createSeoSetting(values)

      if (result.error) {
        setError(result.error)
      } else {
        toast.success(initialData?.id ? 'SEO route updated' : 'SEO route created')
        router.push('/admin/seo')
        router.refresh()
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pb-8">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-sm text-adm-danger-text"
        >
          {error}
        </div>
      )}

      {/* Live Google SERP Preview */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-adm-subtle mb-3">
            <Globe className="w-3.5 h-3.5 text-adm-accent" />
            Live Google Search Preview
          </div>
          <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-4 space-y-1 max-w-2xl">
            <div className="text-xs text-adm-muted truncate">
              {previewDomain}{pagePath.startsWith('/') ? pagePath : `/${pagePath}`}
            </div>
            <div className="text-base sm:text-lg font-semibold text-adm-accent truncate">
              {titleVal || 'Page Title Appears Here | Abimbola.AI'}
            </div>
            <p className="text-xs sm:text-sm text-adm-muted line-clamp-2 leading-relaxed">
              {descVal ||
                'Add a clear 140–160 character description summarizing what visitors will find on this page.'}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-5">
          <div className="space-y-2">
            <label htmlFor="seo-path" className="adm-label">
              Page Path (Route) <span className="text-adm-danger-text">*</span>
            </label>
            <input
              id="seo-path"
              {...form.register('page_path')}
              className="adm-input font-mono text-xs sm:text-sm"
              placeholder="e.g. /, /playground, /blog"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-adm-subtle mr-1">Common routes:</span>
              {SEO_ROUTE_PRESETS.map((route) => (
                <button
                  key={route}
                  type="button"
                  onClick={() =>
                    form.setValue('page_path', route, { shouldValidate: true, shouldDirty: true })
                  }
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono border transition-colors ${
                    pagePath === route
                      ? 'border-adm-accent bg-adm-accent-soft text-adm-accent'
                      : 'border-adm-border bg-adm-surface-2/60 text-adm-muted hover:text-adm-text'
                  }`}
                >
                  {route}
                </button>
              ))}
            </div>
            {form.formState.errors.page_path && (
              <p className="adm-error">{form.formState.errors.page_path.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="seo-title" className="adm-label">
                Meta Title <span className="text-adm-danger-text">*</span>
              </label>
              <span className={`text-xs font-medium ${getLengthTone(titleVal.length, 30, 60)}`}>
                {titleVal.length} / 60 chars
              </span>
            </div>
            <input
              id="seo-title"
              {...form.register('title')}
              className="adm-input"
              placeholder="e.g. Abimbola | AI Voice Agent & Automation Architect"
            />
            {form.formState.errors.title && (
              <p className="adm-error">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="seo-description" className="adm-label">
                Meta Description <span className="text-adm-danger-text">*</span>
              </label>
              <span className={`text-xs font-medium ${getLengthTone(descVal.length, 110, 160)}`}>
                {descVal.length} / 160 chars
              </span>
            </div>
            <textarea
              id="seo-description"
              {...form.register('description')}
              rows={3}
              className="adm-input"
              placeholder="Concise search engine snippet (140–160 characters recommended)."
            />
            {form.formState.errors.description && (
              <p className="adm-error">{form.formState.errors.description.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="seo-keywords" className="adm-label">
              Keywords (comma separated)
            </label>
            <input
              id="seo-keywords"
              {...form.register('keywords')}
              className="adm-input"
              placeholder="e.g. AI voice agents, Vapi, Retell AI, automation"
            />
          </div>

          <div className="pt-2 border-t border-adm-border">
            <AdminImageUpload
              label="OpenGraph Preview Image (Optional)"
              hint="Recommended 1200x630 JPG/PNG/WebP for social link previews."
              folder="seo"
              prefix="og"
              aspect="video"
              allowManualUrl
              value={watchedOgImage || ''}
              onChange={(url) =>
                form.setValue('og_image_url', url, { shouldValidate: true, shouldDirty: true })
              }
              error={form.formState.errors.og_image_url?.message}
            />
          </div>
        </CardContent>
      </Card>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty}
        submitLabel={initialData?.id ? 'Update SEO' : 'Create SEO Route'}
        cancelHref="/admin/seo"
      />
    </form>
  )
}
