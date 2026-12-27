'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { techStackSchema, TechStackFormValues } from '@/lib/validations/techStack'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { getErrorMessage } from '@/lib/errors'
import { isSafeHttpUrl } from '@/lib/url'
import { createTechItem, updateTechItem } from './actions'

const PRESET_CATEGORIES = [
  { name: 'Voice & Chat Infrastructure', color: '#3b82f6' },
  { name: 'Automation Engines', color: '#8b5cf6' },
  { name: 'Voice & Text Generation', color: '#06b6d4' },
  { name: 'Core Intelligence', color: '#10b981' },
  { name: 'CRM & Integrations', color: '#f59e0b' },
]

interface TechStackFormProps {
  initialData?: Partial<TechStackFormValues> & { id?: string }
}

export function TechStackForm({ initialData }: TechStackFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const initialCategory = initialData?.category ?? PRESET_CATEGORIES[0].name
  const initialCategoryIsPreset = PRESET_CATEGORIES.some((c) => c.name === initialCategory)
  const [isOtherCategory, setIsOtherCategory] = useState(!initialCategoryIsPreset)

  const normalizedStatus =
    initialData?.status === 'draft' || initialData?.status === 'archived'
      ? initialData.status
      : 'published'

  const form = useForm<TechStackFormValues>({
    resolver: zodResolver(techStackSchema),
    defaultValues: {
      id: initialData?.id,
      name: initialData?.name ?? '',
      category: initialCategory,
      icon_url: initialData?.icon_url ?? '',
      status: normalizedStatus,
      display_order: typeof initialData?.display_order === 'number' ? initialData.display_order : 0,
    },
  })

  const watchedName = useWatch({ control: form.control, name: 'name' }) || ''
  const watchedCategory = useWatch({ control: form.control, name: 'category' }) || ''
  const watchedIconUrl = useWatch({ control: form.control, name: 'icon_url' }) || ''
  const hasSafeIcon =
    Boolean(watchedIconUrl.trim()) &&
    (isSafeHttpUrl(watchedIconUrl.trim()) ||
      (watchedIconUrl.trim().startsWith('/') && !watchedIconUrl.trim().startsWith('//')))
  const categoryColor =
    PRESET_CATEGORIES.find((c) => c.name === watchedCategory)?.color || '#3b82f6'

  const onInvalid = (errors: FieldErrors<TechStackFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: TechStackFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = initialData?.id
        ? await updateTechItem(initialData.id, values)
        : await createTechItem(values)

      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success(initialData?.id ? 'Tool updated' : 'Tool added')
        router.push('/admin/tech-stack')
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
              <div className="space-y-1.5">
                <label htmlFor="tech-name" className="adm-label">
                  Tool Name <span className="text-adm-danger-text">*</span>
                </label>
                <input
                  id="tech-name"
                  {...form.register('name')}
                  className="adm-input"
                  placeholder="e.g. Vapi.ai, n8n, Retell AI, HubSpot"
                />
                {form.formState.errors.name && (
                  <p className="adm-error">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="tech-category" className="adm-label">
                    Category <span className="text-adm-danger-text">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextOther = !isOtherCategory
                      setIsOtherCategory(nextOther)
                      form.setValue('category', nextOther ? '' : PRESET_CATEGORIES[0].name, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }}
                    className="text-xs font-medium text-adm-accent hover:underline"
                  >
                    {isOtherCategory ? 'Pick from presets' : '+ Create custom category'}
                  </button>
                </div>

                {!isOtherCategory ? (
                  <div className="flex flex-wrap gap-2">
                    {PRESET_CATEGORIES.map((cat) => {
                      const selected = watchedCategory === cat.name
                      return (
                        <button
                          key={cat.name}
                          type="button"
                          onClick={() =>
                            form.setValue('category', cat.name, {
                              shouldValidate: true,
                              shouldDirty: true,
                            })
                          }
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                            selected
                              ? 'border-adm-accent bg-adm-accent-soft text-adm-text ring-1 ring-adm-accent/30'
                              : 'border-adm-border bg-adm-surface-2/50 text-adm-muted hover:text-adm-text'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span>{cat.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-adm-accent" />}
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      id="tech-category"
                      {...form.register('category')}
                      className="adm-input flex-1"
                      placeholder="Type custom category name..."
                      autoFocus
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsOtherCategory(false)
                        form.setValue('category', PRESET_CATEGORIES[0].name, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }}
                    >
                      Presets
                    </Button>
                  </div>
                )}
                {form.formState.errors.category && (
                  <p className="adm-error">{form.formState.errors.category.message}</p>
                )}
              </div>

              <div className="pt-3 border-t border-adm-border">
                <AdminImageUpload
                  label="Tool Logo / Icon (Optional)"
                  hint="Upload a PNG/WebP icon (max 5 MB) or paste an image URL."
                  folder="icons"
                  prefix="icon"
                  aspect="square"
                  allowManualUrl
                  value={watchedIconUrl}
                  onChange={(url) =>
                    form.setValue('icon_url', url, { shouldValidate: true, shouldDirty: true })
                  }
                  error={form.formState.errors.icon_url?.message}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <Card>
            <CardContent className="p-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle pb-2 border-b border-adm-border">
                Publishing
              </h3>
              <div className="space-y-1.5">
                <label htmlFor="tech-status" className="adm-label">
                  Status
                </label>
                <select id="tech-status" {...form.register('status')} className="adm-input">
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                  Live Homepage Preview
                </span>
                <span className="text-[11px] font-mono text-adm-subtle">/#tech-stack</span>
              </div>
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/60 p-4 space-y-3">
                <div className="pb-2.5 border-b border-adm-border flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: categoryColor }}
                  />
                  <h4 className="text-sm font-bold text-adm-text truncate">
                    {watchedCategory.trim() || 'Category Name'}
                  </h4>
                </div>
                <div className="flex items-center gap-3 py-1">
                  {hasSafeIcon ? (
                    <Image
                      src={watchedIconUrl.trim()}
                      alt={watchedName || 'Tool icon'}
                      width={20}
                      height={20}
                      unoptimized
                      className="w-5 h-5 object-contain shrink-0"
                    />
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: categoryColor }}
                    />
                  )}
                  <span className="text-sm font-medium text-adm-text truncate">
                    {watchedName.trim() || 'Tool Name'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty}
        submitLabel={initialData?.id ? 'Update Tool' : 'Add Tool'}
        cancelHref="/admin/tech-stack"
      />
    </form>
  )
}
