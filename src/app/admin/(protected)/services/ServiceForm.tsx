'use client'

import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { serviceSchema, ServiceFormValues } from '@/lib/validations/service'
import { Card, CardContent } from '@/components/ui/card'
import { AdminIconPicker } from '@/components/admin/AdminIconPicker'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { getErrorMessage } from '@/lib/errors'
import { createService, updateService } from './actions'

const ROUTE_PRESETS = [
  { label: 'Customer Support', path: '/use-cases/customer-support' },
  { label: 'Outbound Sales', path: '/use-cases/sales' },
  { label: 'IVR 2.0', path: '/use-cases/ivr' },
  { label: 'Scheduling', path: '/use-cases/scheduling' },
  { label: 'CRM & ERP', path: '/use-cases/crm-integration' },
  { label: 'Multi-Language', path: '/use-cases/multi-language' },
  { label: 'Dashboards', path: '/use-cases/custom-dashboards' },
]

interface ServiceFormProps {
  initialData?: Partial<ServiceFormValues> & { id?: string }
}

export function ServiceForm({ initialData }: ServiceFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const normalizedStatus =
    initialData?.status === 'draft' || initialData?.status === 'archived'
      ? initialData.status
      : 'published'

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      title: initialData?.title ?? '',
      description: initialData?.description ?? '',
      icon_name: initialData?.icon_name ?? 'PhoneIncoming',
      link: initialData?.link ?? '',
      status: normalizedStatus,
      display_order: typeof initialData?.display_order === 'number' ? initialData.display_order : 0,
    },
  })

  const currentLink = useWatch({ control: form.control, name: 'link' }) || ''
  const currentIconName = useWatch({ control: form.control, name: 'icon_name' }) || 'PhoneIncoming'

  const onSubmit = async (values: ServiceFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = initialData?.id
        ? await updateService(initialData.id, values)
        : await createService(values)

      if (result.error) {
        setError(result.error)
      } else {
        toast.success(initialData?.id ? 'Service updated' : 'Service added')
        router.push('/admin/services')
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

      <Card>
        <CardContent className="pt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="service-title" className="adm-label">
                Service Title <span className="text-adm-danger-text">*</span>
              </label>
              <input
                id="service-title"
                {...form.register('title')}
                className="adm-input"
                placeholder="e.g. Inbound Customer Support AI"
              />
              {form.formState.errors.title && (
                <p className="adm-error">{form.formState.errors.title.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="service-status" className="adm-label">
                Status
              </label>
              <select id="service-status" {...form.register('status')} className="adm-input">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="service-description" className="adm-label">
              Description <span className="text-adm-danger-text">*</span>
            </label>
            <textarea
              id="service-description"
              {...form.register('description')}
              rows={3}
              className="adm-input"
              placeholder="Describe what this service delivers..."
            />
            {form.formState.errors.description && (
              <p className="adm-error">{form.formState.errors.description.message}</p>
            )}
          </div>

          <AdminIconPicker
            label="Service Card Icon"
            value={currentIconName}
            onChange={(name) =>
              form.setValue('icon_name', name, { shouldValidate: true, shouldDirty: true })
            }
          />
          <input type="hidden" {...form.register('icon_name')} />
          {form.formState.errors.icon_name && (
            <p className="adm-error">{form.formState.errors.icon_name.message}</p>
          )}

          <div className="space-y-2">
            <label htmlFor="service-link" className="adm-label">
              Target Use Case Route (Optional)
            </label>
            <input
              id="service-link"
              {...form.register('link')}
              className="adm-input font-mono text-xs sm:text-sm"
              placeholder="/use-cases/customer-support"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-adm-subtle mr-1">Quick pick:</span>
              {ROUTE_PRESETS.map((preset) => (
                <button
                  key={preset.path}
                  type="button"
                  onClick={() =>
                    form.setValue('link', preset.path, { shouldValidate: true, shouldDirty: true })
                  }
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                    currentLink === preset.path
                      ? 'border-adm-accent bg-adm-accent-soft text-adm-accent'
                      : 'border-adm-border bg-adm-surface-2/60 text-adm-muted hover:text-adm-text'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="adm-hint">Dedicated page opened when visitors click &ldquo;Learn more&rdquo;.</p>
            {form.formState.errors.link && (
              <p className="adm-error">{form.formState.errors.link.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty}
        submitLabel={initialData?.id ? 'Update Service' : 'Add Service'}
        cancelHref="/admin/services"
      />
    </form>
  )
}
