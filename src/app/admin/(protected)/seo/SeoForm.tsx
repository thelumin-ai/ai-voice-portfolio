'use client'

import { useState } from 'react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Globe, Share2 } from 'lucide-react'
import { seoSchema, SeoFormValues } from '@/lib/validations/seo'
import { Card, CardContent } from '@/components/ui/card'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { getErrorMessage } from '@/lib/errors'
import { getSiteUrl } from '@/lib/seo/site'
import { isSafeHttpUrl } from '@/lib/url'
import { createSeoSetting, updateSeoSetting } from './actions'

const SEO_ROUTE_PRESETS = [
  '/',
  '/about',
  '/solutions',
  '/use-cases',
  '/use-cases/real-estate',
  '/portfolio',
  '/playground',
  '/blog',
  '/privacy',
  '/terms',
]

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

  const onInvalid = (errors: FieldErrors<SeoFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: SeoFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = initialData?.id
        ? await updateSeoSetting(initialData.id, values)
        : await createSeoSetting(values)

      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success(initialData?.id ? 'SEO route updated' : 'SEO route created')
        router.push('/admin/seo')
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

  return (
    <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6 pb-8">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-sm text-adm-danger-text"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: SEO Metadata Fields */}
        <div className="lg:col-span-7 space-y-6">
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
                  <span className={`text-xs font-medium adm-num ${getLengthTone(titleVal.length, 30, 60)}`}>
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
                  <span className={`text-xs font-medium adm-num ${getLengthTone(descVal.length, 110, 160)}`}>
                    {descVal.length} / 160 chars
                  </span>
                </div>
                <textarea
                  id="seo-description"
                  {...form.register('description')}
                  rows={4}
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
        </div>

        {/* Right Sticky Column: Live Google SERP & Social Card Previews */}
        <aside className="lg:col-span-5 lg:sticky lg:top-4 space-y-5">
          <Card>
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-adm-subtle">
                <Globe className="w-3.5 h-3.5 text-adm-accent" />
                Live Google Search Preview
              </div>
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-4 space-y-1">
                <div className="text-xs text-adm-muted truncate">
                  {previewDomain}
                  {pagePath.startsWith('/') ? pagePath : `/${pagePath}`}
                </div>
                <div className="text-base font-semibold text-adm-accent line-clamp-2 leading-snug">
                  {titleVal || 'Page Title Appears Here | Abimbola.AI'}
                </div>
                <p className="text-xs text-adm-muted line-clamp-3 leading-relaxed">
                  {descVal ||
                    'Add a clear 140–160 character description summarizing what visitors will find on this page.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-adm-subtle">
                <Share2 className="w-3.5 h-3.5 text-adm-accent" />
                Social / OpenGraph Card Preview
              </div>
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/50 overflow-hidden">
                <div className="aspect-[1200/630] bg-adm-surface-2 flex items-center justify-center overflow-hidden border-b border-adm-border">
                  {watchedOgImage &&
                  (isSafeHttpUrl(watchedOgImage.trim()) ||
                    (watchedOgImage.trim().startsWith('/') && !watchedOgImage.trim().startsWith('//'))) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={watchedOgImage.trim()}
                      alt="OpenGraph preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-adm-subtle px-4 text-center">
                      Default site OG image will be used
                    </span>
                  )}
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-adm-subtle truncate">
                    {previewDomain}
                  </div>
                  <div className="text-sm font-semibold text-adm-text line-clamp-1">
                    {titleVal || 'Page Title Appears Here'}
                  </div>
                  <p className="text-xs text-adm-muted line-clamp-2">
                    {descVal || 'Your meta description preview appears here when shared on LinkedIn, X, or Slack.'}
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
        submitLabel={initialData?.id ? 'Update SEO' : 'Create SEO Route'}
        cancelHref="/admin/seo"
      />
    </form>
  )
}
