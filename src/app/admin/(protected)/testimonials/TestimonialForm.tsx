'use client'

import { useState } from 'react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Eye, Star } from 'lucide-react'
import { testimonialSchema, TestimonialFormValues } from '@/lib/validations/testimonial'
import { Card, CardContent } from '@/components/ui/card'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminStatusBadge } from '@/components/admin/AdminStates'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { getErrorMessage } from '@/lib/errors'
import { isSafeHttpUrl } from '@/lib/url'
import { createTestimonial, updateTestimonial } from './actions'

interface TestimonialFormProps {
  initialData?: Partial<TestimonialFormValues> & { id?: string }
}

export function TestimonialForm({ initialData }: TestimonialFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const normalizedStatus =
    initialData?.status === 'draft' || initialData?.status === 'archived'
      ? initialData.status
      : 'published'

  const form = useForm<TestimonialFormValues>({
    resolver: zodResolver(testimonialSchema),
    defaultValues: {
      id: initialData?.id,
      client_name: initialData?.client_name ?? '',
      company: initialData?.company ?? '',
      content: initialData?.content ?? '',
      image_url: initialData?.image_url ?? '',
      video_url: initialData?.video_url ?? '',
      rating: typeof initialData?.rating === 'number' ? initialData.rating : 5,
      status: normalizedStatus,
      display_order: typeof initialData?.display_order === 'number' ? initialData.display_order : 0,
    },
  })

  const currentRating = useWatch({ control: form.control, name: 'rating' }) ?? 5
  const watchedImageUrl = useWatch({ control: form.control, name: 'image_url' }) || ''
  const watchedName = useWatch({ control: form.control, name: 'client_name' }) || ''
  const watchedCompany = useWatch({ control: form.control, name: 'company' }) || ''
  const watchedContent = useWatch({ control: form.control, name: 'content' }) || ''
  const watchedStatus = useWatch({ control: form.control, name: 'status' }) || 'published'
  const hasSafeAvatar =
    Boolean(watchedImageUrl.trim()) &&
    (isSafeHttpUrl(watchedImageUrl.trim()) ||
      (watchedImageUrl.trim().startsWith('/') && !watchedImageUrl.trim().startsWith('//')))

  const onInvalid = (errors: FieldErrors<TestimonialFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: TestimonialFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = initialData?.id
        ? await updateTestimonial(initialData.id, values)
        : await createTestimonial(values)

      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success(initialData?.id ? 'Testimonial updated' : 'Testimonial created')
        router.push('/admin/testimonials')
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
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="testimonial-client" className="adm-label">
                    Client Name <span className="text-adm-danger-text">*</span>
                  </label>
                  <input
                    id="testimonial-client"
                    {...form.register('client_name')}
                    className="adm-input"
                    placeholder="e.g. Sarah Jenkins"
                  />
                  {form.formState.errors.client_name && (
                    <p className="adm-error">{form.formState.errors.client_name.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="testimonial-company" className="adm-label">
                    Company / Role (Optional)
                  </label>
                  <input
                    id="testimonial-company"
                    {...form.register('company')}
                    className="adm-input"
                    placeholder="e.g. Elevation Real Estate"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="testimonial-content" className="adm-label">
                  Testimonial Quote <span className="text-adm-danger-text">*</span>
                </label>
                <textarea
                  id="testimonial-content"
                  {...form.register('content')}
                  rows={5}
                  className="adm-input"
                  placeholder="What measurable impact did your AI voice system deliver?"
                />
                {form.formState.errors.content && (
                  <p className="adm-error">{form.formState.errors.content.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="adm-label">Rating</span>
                  <div
                    className="flex items-center gap-1 h-10 px-3 rounded-lg border border-adm-border bg-adm-surface-2"
                    role="radiogroup"
                    aria-label="Star rating"
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= currentRating
                      return (
                        <button
                          key={star}
                          type="button"
                          role="radio"
                          aria-checked={currentRating === star}
                          onClick={() =>
                            form.setValue('rating', star, { shouldValidate: true, shouldDirty: true })
                          }
                          aria-label={`${star} star${star > 1 ? 's' : ''}`}
                          className="p-1 rounded hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              active
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-adm-subtle hover:text-amber-300'
                            }`}
                          />
                        </button>
                      )
                    })}
                    <span className="ml-auto text-xs font-medium text-adm-muted adm-num">
                      {currentRating}/5
                    </span>
                  </div>
                  {form.formState.errors.rating && (
                    <p className="adm-error">{form.formState.errors.rating.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="testimonial-video" className="adm-label">
                    Video URL (Optional)
                  </label>
                  <input
                    id="testimonial-video"
                    {...form.register('video_url')}
                    className="adm-input"
                    placeholder="https://youtube.com/..."
                  />
                  {form.formState.errors.video_url && (
                    <p className="adm-error">{form.formState.errors.video_url.message}</p>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-adm-border">
                <AdminImageUpload
                  label="Client Avatar (Optional)"
                  hint="Upload an avatar photo or paste a safe http(s) URL."
                  folder="testimonials"
                  prefix="avatar"
                  aspect="avatar"
                  allowManualUrl
                  placeholderUrl="https://images.unsplash.com/..."
                  value={watchedImageUrl}
                  onChange={(url) =>
                    form.setValue('image_url', url, { shouldValidate: true, shouldDirty: true })
                  }
                  error={form.formState.errors.image_url?.message}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-4 space-y-5">
          <Card>
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-adm-subtle">
                  Publishing
                </span>
                <AdminStatusBadge status={watchedStatus} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="testimonial-status" className="adm-label">
                  Visibility Status
                </label>
                <select
                  id="testimonial-status"
                  {...form.register('status')}
                  className="adm-input"
                >
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-adm-subtle">
                <Eye className="w-3.5 h-3.5 text-adm-accent" />
                Live Review Card Preview
              </div>
              <div className="rounded-2xl border border-adm-border bg-adm-surface-2/50 p-5 space-y-3.5">
                <div className="flex items-center gap-3">
                  {hasSafeAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={watchedImageUrl.trim()}
                      alt={watchedName || 'Client'}
                      className="w-11 h-11 rounded-full object-cover border border-adm-border shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-adm-accent-soft text-adm-accent font-bold text-sm flex items-center justify-center shrink-0">
                      {(watchedName || 'C').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-adm-text truncate">
                      {watchedName || 'Client Name'}
                    </div>
                    <div className="text-xs text-adm-accent font-medium truncate">
                      {watchedCompany || 'Company / Role'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: Math.min(5, Math.max(1, currentRating)) }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-adm-muted leading-relaxed line-clamp-5">
                  &ldquo;{watchedContent || 'Client testimonial quote will preview here as you type.'}&rdquo;
                </p>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty}
        submitLabel={initialData?.id ? 'Update Testimonial' : 'Create Testimonial'}
        cancelHref="/admin/testimonials"
      />
    </form>
  )
}
