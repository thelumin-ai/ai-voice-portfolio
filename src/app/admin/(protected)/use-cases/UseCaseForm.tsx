'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useForm, useFieldArray, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  MessageSquare,
  Mic,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import { useCaseSchema, UseCaseFormValues } from '@/lib/validations/useCase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DynamicLucideIcon } from '@/components/DynamicLucideIcon'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminIconPicker } from '@/components/admin/AdminIconPicker'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { getErrorMessage } from '@/lib/errors'
import { isSafeHttpUrl } from '@/lib/url'
import { createUseCase, updateUseCase } from './actions'

const ACCENT_SWATCHES = [
  { id: 'blue', label: 'Blue', dot: 'bg-blue-500' },
  { id: 'amber', label: 'Amber', dot: 'bg-amber-500' },
  { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-500' },
  { id: 'violet', label: 'Violet', dot: 'bg-violet-500' },
  { id: 'cyan', label: 'Cyan', dot: 'bg-cyan-500' },
  { id: 'rose', label: 'Rose', dot: 'bg-rose-500' },
] as const

interface UseCaseFormProps {
  initialData?: Omit<Partial<UseCaseFormValues>, 'status'> & {
    id?: string
    status?: string
  }
}

function slugifyIndustry(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

export function UseCaseForm({ initialData }: UseCaseFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(initialData?.id))
  const [newIntegration, setNewIntegration] = useState('')

  const initialFeatures =
    Array.isArray(initialData?.features) && initialData.features.length > 0
      ? initialData.features
      : ['']

  const initialDeepDiveParagraphs =
    Array.isArray(initialData?.deep_dive_paragraphs) && initialData.deep_dive_paragraphs.length > 0
      ? initialData.deep_dive_paragraphs
      : []

  const normalizedStatus =
    initialData?.status === 'draft' || initialData?.status === 'archived'
      ? initialData.status
      : 'published'

  const form = useForm<UseCaseFormValues>({
    resolver: zodResolver(useCaseSchema),
    defaultValues: {
      industry_slug: initialData?.industry_slug ?? '',
      name: initialData?.name ?? '',
      headline: initialData?.headline ?? '',
      subhead: initialData?.subhead ?? '',
      problem: initialData?.problem ?? '',
      features: initialFeatures,
      flow:
        Array.isArray(initialData?.flow) && initialData.flow.length > 0
          ? initialData.flow
          : [{ step: '', desc: '' }],
      results:
        Array.isArray(initialData?.results) && initialData.results.length > 0
          ? initialData.results
          : [{ stat: '', label: '' }],
      cover_image_url: initialData?.cover_image_url ?? '',
      icon_name: initialData?.icon_name ?? 'Briefcase',
      voice_agent_url: initialData?.voice_agent_url ?? '',
      category_tag: initialData?.category_tag ?? '',
      accent: initialData?.accent ?? 'blue',
      deep_dive_title: initialData?.deep_dive_title ?? '',
      deep_dive_paragraphs: initialDeepDiveParagraphs,
      scenarios: Array.isArray(initialData?.scenarios) ? initialData.scenarios : [],
      sample_dialogue_agent: initialData?.sample_dialogue_agent ?? '',
      sample_dialogue_context: initialData?.sample_dialogue_context ?? '',
      sample_dialogue_turns: Array.isArray(initialData?.sample_dialogue_turns)
        ? initialData.sample_dialogue_turns
        : [],
      integrations: Array.isArray(initialData?.integrations) ? initialData.integrations : [],
      status: normalizedStatus,
      display_order: typeof initialData?.display_order === 'number' ? initialData.display_order : 0,
    },
  })

  const { fields: flowFields, append: appendFlow, remove: removeFlow } = useFieldArray({
    control: form.control,
    name: 'flow',
  })

  const { fields: resultFields, append: appendResult, remove: removeResult } = useFieldArray({
    control: form.control,
    name: 'results',
  })

  const {
    fields: scenarioFields,
    append: appendScenario,
    remove: removeScenario,
  } = useFieldArray({
    control: form.control,
    name: 'scenarios',
  })

  const {
    fields: dialogueFields,
    append: appendDialogueTurn,
    remove: removeDialogueTurn,
  } = useFieldArray({
    control: form.control,
    name: 'sample_dialogue_turns',
  })

  const currentName = useWatch({ control: form.control, name: 'name' }) || ''
  const currentSlug = useWatch({ control: form.control, name: 'industry_slug' }) || ''
  const currentHeadline = useWatch({ control: form.control, name: 'headline' }) || ''
  const currentSubhead = useWatch({ control: form.control, name: 'subhead' }) || ''
  const currentProblem = useWatch({ control: form.control, name: 'problem' }) || ''
  const currentStatus = useWatch({ control: form.control, name: 'status' }) || 'published'
  const currentVoiceUrl = useWatch({ control: form.control, name: 'voice_agent_url' }) || ''
  const currentAccent = useWatch({ control: form.control, name: 'accent' }) || 'blue'
  const watchedFeatures = useWatch({ control: form.control, name: 'features' })
  const features = Array.isArray(watchedFeatures) ? watchedFeatures : ['']
  const watchedDeepDiveParagraphs = useWatch({
    control: form.control,
    name: 'deep_dive_paragraphs',
  })
  const deepDiveParagraphs = Array.isArray(watchedDeepDiveParagraphs)
    ? watchedDeepDiveParagraphs
    : []
  const watchedIntegrations = useWatch({ control: form.control, name: 'integrations' })
  const integrations = Array.isArray(watchedIntegrations) ? watchedIntegrations : []
  const watchedFlow = useWatch({ control: form.control, name: 'flow' }) || []
  const watchedResults = useWatch({ control: form.control, name: 'results' }) || []
  const watchedScenarios = useWatch({ control: form.control, name: 'scenarios' }) || []
  const watchedDialogue = useWatch({ control: form.control, name: 'sample_dialogue_turns' }) || []
  const currentIconName = useWatch({ control: form.control, name: 'icon_name' }) || 'Briefcase'
  const currentCoverUrl = useWatch({ control: form.control, name: 'cover_image_url' }) || ''

  const hasSafeCover =
    Boolean(currentCoverUrl.trim()) &&
    (isSafeHttpUrl(currentCoverUrl.trim()) ||
      (currentCoverUrl.trim().startsWith('/') && !currentCoverUrl.trim().startsWith('//')))

  const readinessItems = [
    { label: 'Name, Headline & Subhead', done: Boolean(currentName.trim() && currentHeadline.trim() && currentSubhead.trim()) },
    { label: 'Problem Statement', done: Boolean(currentProblem.trim()) },
    { label: 'Key Capabilities', done: features.some((f) => f.trim().length > 0) },
    { label: 'Conversation Flow Steps', done: watchedFlow.some((s) => s?.step?.trim()) },
    { label: 'Expected ROI Outcomes', done: watchedResults.some((r) => r?.stat?.trim() && r?.label?.trim()) },
    { label: 'Workflow Scenarios', done: watchedScenarios.some((s) => s?.title?.trim()) },
    { label: 'Sample Call Transcript', done: watchedDialogue.some((d) => d?.text?.trim()) },
    { label: 'Live Voice Agent (Optional)', done: Boolean(currentVoiceUrl.trim()) },
  ]
  const completedCount = readinessItems.filter((r) => r.done).length

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    form.setValue('name', val, { shouldValidate: true, shouldDirty: true })
    if (!slugManuallyEdited) {
      form.setValue('industry_slug', slugifyIndustry(val), {
        shouldValidate: true,
        shouldDirty: true,
      })
    }
  }

  const onInvalid = (errors: FieldErrors<UseCaseFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: UseCaseFormValues) => {
    setIsSubmitting(true)
    setError(null)

    const payload: UseCaseFormValues = {
      ...values,
      features: (values.features || []).map((f) => f.trim()).filter(Boolean),
      deep_dive_paragraphs: (values.deep_dive_paragraphs || [])
        .map((p) => p.trim())
        .filter(Boolean),
      integrations: (values.integrations || []).map((i) => i.trim()).filter(Boolean),
    }

    try {
      const result = initialData?.id
        ? await updateUseCase(initialData.id, payload)
        : await createUseCase(payload)

      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success(initialData?.id ? 'Use case updated' : 'Use case created')
        router.push('/admin/use-cases')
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
        {/* Main Editorial Studio Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Industry Identity & Hero Story */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <CardTitle className="text-base flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                  01
                </span>
                Industry Identity &amp; Hero Copy
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="uc-name" className="adm-label">
                    Industry Name <span className="text-adm-danger-text">*</span>
                  </label>
                  <input
                    id="uc-name"
                    {...form.register('name')}
                    onChange={handleNameChange}
                    className="adm-input"
                    placeholder="e.g. Real Estate"
                  />
                  {form.formState.errors.name && (
                    <p className="adm-error">{form.formState.errors.name.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="uc-slug" className="adm-label">
                    Industry Slug (URL) <span className="text-adm-danger-text">*</span>
                  </label>
                  <input
                    id="uc-slug"
                    {...form.register('industry_slug', {
                      onChange: () => setSlugManuallyEdited(true),
                    })}
                    className="adm-input font-mono text-xs sm:text-sm"
                    placeholder="e.g. real-estate"
                  />
                  <p className="adm-hint font-mono">
                    Live URL: /use-cases/{currentSlug || 'your-industry'}
                  </p>
                  {form.formState.errors.industry_slug && (
                    <p className="adm-error">{form.formState.errors.industry_slug.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="uc-headline" className="adm-label">
                  Headline <span className="text-adm-danger-text">*</span>
                </label>
                <input
                  id="uc-headline"
                  {...form.register('headline')}
                  className="adm-input"
                  placeholder="e.g. Convert Property Leads in Under 5 Seconds"
                />
                {form.formState.errors.headline && (
                  <p className="adm-error">{form.formState.errors.headline.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="uc-subhead" className="adm-label">
                  Subhead <span className="text-adm-danger-text">*</span>
                </label>
                <input
                  id="uc-subhead"
                  {...form.register('subhead')}
                  className="adm-input"
                  placeholder="Short pitch displayed beneath the page headline..."
                />
                {form.formState.errors.subhead && (
                  <p className="adm-error">{form.formState.errors.subhead.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="uc-problem" className="adm-label">
                  The Problem <span className="text-adm-danger-text">*</span>
                </label>
                <textarea
                  id="uc-problem"
                  {...form.register('problem')}
                  rows={3}
                  className="adm-input"
                  placeholder="Describe the core bottleneck this industry faces before AI automation..."
                />
                {form.formState.errors.problem && (
                  <p className="adm-error">{form.formState.errors.problem.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="uc-category-tag" className="adm-label">
                    Category Badge Tag
                  </label>
                  <input
                    id="uc-category-tag"
                    {...form.register('category_tag')}
                    className="adm-input"
                    placeholder="e.g. Industry Vertical or Enterprise Capability"
                  />
                  <p className="adm-hint">Shown in the top pill above the headline.</p>
                </div>
                <div className="space-y-1.5">
                  <span className="adm-label">Page Accent Theme</span>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const active = currentAccent === swatch.id
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() =>
                            form.setValue('accent', swatch.id, {
                              shouldValidate: true,
                              shouldDirty: true,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'border-adm-accent bg-adm-accent-soft text-adm-text ring-1 ring-adm-accent/30'
                              : 'border-adm-border bg-adm-surface-2/60 text-adm-muted hover:text-adm-text'
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${swatch.dot}`} />
                          {swatch.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <AdminIconPicker
                label="Industry Icon"
                value={currentIconName}
                onChange={(name) =>
                  form.setValue('icon_name', name, { shouldValidate: true, shouldDirty: true })
                }
              />
              <input type="hidden" {...form.register('icon_name')} />

              <div className="space-y-1.5 pt-2 border-t border-adm-border">
                <label htmlFor="uc-voice-agent" className="adm-label flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-adm-accent" />
                  Interactive Live Voice Agent (Optional)
                </label>
                <input
                  id="uc-voice-agent"
                  {...form.register('voice_agent_url')}
                  className="adm-input"
                  placeholder="Paste ElevenLabs, Retell AI, or Vapi link / Agent ID..."
                />
                <p className="adm-hint">
                  Attach any ElevenLabs, Retell, or Vapi voice agent to embed a live interactive test console directly on this industry page.
                </p>
                {form.formState.errors.voice_agent_url && (
                  <p className="adm-error">{form.formState.errors.voice_agent_url.message}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 2. Key Capabilities & Features */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                    02
                  </span>
                  Key Capabilities &amp; Features
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    form.setValue('features', [...features, ''], {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }}
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Feature
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-3">
              {features.map((feature, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <span className="w-6 text-center text-xs font-semibold text-adm-subtle adm-num shrink-0">
                    {index + 1}.
                  </span>
                  <input
                    value={feature}
                    onChange={(e) => {
                      const next = [...features]
                      next[index] = e.target.value
                      form.setValue('features', next, { shouldValidate: true, shouldDirty: true })
                    }}
                    placeholder="e.g. Instant callback in under 5 seconds"
                    className="adm-input flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Remove feature"
                    onClick={() => {
                      form.setValue(
                        'features',
                        features.filter((_, i) => i !== index),
                        { shouldValidate: true, shouldDirty: true }
                      )
                    }}
                    className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {form.formState.errors.features && (
                <p className="adm-error">
                  {form.formState.errors.features.message ||
                    form.formState.errors.features.root?.message ||
                    'Please check your feature entries (max 300 characters each).'}
                </p>
              )}
            </CardContent>
          </Card>

          {/* 3. Conversation Flow Steps */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                    03
                  </span>
                  Conversation Flow Steps
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendFlow({ step: '', desc: '' })}
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Step
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-3.5">
              {flowFields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex gap-3 items-start border border-adm-border bg-adm-surface-2/40 p-4 rounded-xl"
                >
                  <span className="w-7 h-7 rounded-full bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center shrink-0 mt-1 adm-num">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="flex-1 space-y-2.5">
                    <input
                      {...form.register(`flow.${index}.step`)}
                      placeholder="Step Title (e.g. Lead Captured)"
                      className="adm-input"
                    />
                    {form.formState.errors.flow?.[index]?.step && (
                      <p className="adm-error">{form.formState.errors.flow[index]?.step?.message}</p>
                    )}
                    <input
                      {...form.register(`flow.${index}.desc`)}
                      placeholder="Step Description"
                      className="adm-input"
                    />
                    {form.formState.errors.flow?.[index]?.desc && (
                      <p className="adm-error">{form.formState.errors.flow[index]?.desc?.message}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Remove step"
                    onClick={() => removeFlow(index)}
                    className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {(form.formState.errors.flow?.message || form.formState.errors.flow?.root?.message) && (
                <p className="adm-error">
                  {form.formState.errors.flow?.message || form.formState.errors.flow?.root?.message}
                </p>
              )}
            </CardContent>
          </Card>

          {/* 4. Expected Outcomes */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                    04
                  </span>
                  Expected ROI Outcomes
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendResult({ stat: '', label: '' })}
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Outcome
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-3">
              {resultFields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-start"
                >
                  <div className="space-y-1">
                    <input
                      {...form.register(`results.${index}.stat`)}
                      placeholder="Stat (e.g. 300%)"
                      className="adm-input font-semibold"
                    />
                    {form.formState.errors.results?.[index]?.stat && (
                      <p className="adm-error">{form.formState.errors.results[index]?.stat?.message}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <input
                      {...form.register(`results.${index}.label`)}
                      placeholder="Label (e.g. Connect Rate)"
                      className="adm-input"
                    />
                    {form.formState.errors.results?.[index]?.label && (
                      <p className="adm-error">{form.formState.errors.results[index]?.label?.message}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Remove result"
                    onClick={() => removeResult(index)}
                    className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {(form.formState.errors.results?.message ||
                form.formState.errors.results?.root?.message) && (
                <p className="adm-error">
                  {form.formState.errors.results?.message ||
                    form.formState.errors.results?.root?.message}
                </p>
              )}
            </CardContent>
          </Card>

          {/* 5. Industry Deep-Dive Narrative */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                    05
                  </span>
                  Architecture Deep-Dive
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    form.setValue('deep_dive_paragraphs', [...deepDiveParagraphs, ''], {
                      shouldDirty: true,
                    })
                  }
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Paragraph
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="uc-deep-title" className="adm-label">
                  Deep-Dive Section Heading
                </label>
                <input
                  id="uc-deep-title"
                  {...form.register('deep_dive_title')}
                  className="adm-input"
                  placeholder="e.g. Why Speed-to-Lead Wins Every Listing"
                />
              </div>
              <div className="space-y-3">
                {deepDiveParagraphs.map((para, idx) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <textarea
                      value={para}
                      rows={3}
                      onChange={(e) => {
                        const next = [...deepDiveParagraphs]
                        next[idx] = e.target.value
                        form.setValue('deep_dive_paragraphs', next, { shouldDirty: true })
                      }}
                      placeholder={`Deep-dive paragraph ${idx + 1}...`}
                      className="adm-input flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Remove paragraph ${idx + 1}`}
                      onClick={() =>
                        form.setValue(
                          'deep_dive_paragraphs',
                          deepDiveParagraphs.filter((_, i) => i !== idx),
                          { shouldDirty: true }
                        )
                      }
                      className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {deepDiveParagraphs.length === 0 && (
                  <p className="adm-hint">
                    Add 1–3 detailed engineering paragraphs explaining why voice AI excels for this vertical.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 6. Real-World Workflow Scenarios */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                    06
                  </span>
                  Real-World Workflow Scenarios
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    appendScenario({ title: '', trigger: '', action: '', outcome: '' })
                  }
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Scenario
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              {scenarioFields.map((field, index) => (
                <div
                  key={field.id}
                  className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                      Scenario #{index + 1}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeScenario(index)}
                      className="h-7 px-2 text-xs text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      Remove
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <input
                      {...form.register(`scenarios.${index}.title`)}
                      placeholder="Scenario Title (e.g. Zillow / Portal Speed-to-Lead)"
                      className="adm-input font-medium"
                    />
                    {form.formState.errors.scenarios?.[index]?.title && (
                      <p className="adm-error">
                        {form.formState.errors.scenarios[index]?.title?.message}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <textarea
                      {...form.register(`scenarios.${index}.trigger`)}
                      rows={2}
                      placeholder="Trigger: What initiates the call?"
                      className="adm-input text-xs"
                    />
                    <textarea
                      {...form.register(`scenarios.${index}.action`)}
                      rows={2}
                      placeholder="AI Action: What does the voice agent say/do?"
                      className="adm-input text-xs"
                    />
                    <textarea
                      {...form.register(`scenarios.${index}.outcome`)}
                      rows={2}
                      placeholder="Outcome: Final booked result / CRM update"
                      className="adm-input text-xs"
                    />
                  </div>
                </div>
              ))}
              {scenarioFields.length === 0 && (
                <p className="adm-hint">
                  Show concrete Trigger → AI Action → Outcome cards on the public use-case page.
                </p>
              )}
            </CardContent>
          </Card>

          {/* 7. Sample Conversation Transcript */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                    07
                  </span>
                  <MessageSquare className="w-4 h-4 text-adm-accent" />
                  Sample Conversation Transcript
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    appendDialogueTurn({
                      speaker: dialogueFields.length % 2 === 0 ? 'AI' : 'Caller',
                      text: '',
                    })
                  }
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Turn
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="uc-dialogue-agent" className="adm-label">
                    Agent Persona Name
                  </label>
                  <input
                    id="uc-dialogue-agent"
                    {...form.register('sample_dialogue_agent')}
                    className="adm-input"
                    placeholder="e.g. Maya — Real Estate Inside Sales AI"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="uc-dialogue-ctx" className="adm-label">
                    Call Context Banner
                  </label>
                  <input
                    id="uc-dialogue-ctx"
                    {...form.register('sample_dialogue_context')}
                    className="adm-input"
                    placeholder="e.g. Outbound call 4 seconds after property inquiry"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {dialogueFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex flex-col sm:flex-row gap-2 items-start rounded-xl border border-adm-border bg-adm-surface-2/40 p-3"
                  >
                    <select
                      {...form.register(`sample_dialogue_turns.${index}.speaker`)}
                      aria-label={`Turn ${index + 1} speaker`}
                      className="adm-input sm:w-28 shrink-0 font-semibold text-xs"
                    >
                      <option value="AI">AI Agent</option>
                      <option value="Caller">Caller</option>
                    </select>
                    <textarea
                      {...form.register(`sample_dialogue_turns.${index}.text`)}
                      rows={2}
                      placeholder="Spoken dialogue line..."
                      className="adm-input flex-1 text-xs sm:text-sm"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Remove dialogue turn ${index + 1}`}
                      onClick={() => removeDialogueTurn(index)}
                      className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {dialogueFields.length === 0 && (
                  <p className="adm-hint">
                    Add AI &amp; Caller turns to render an interactive call transcript preview on this page.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 8. Integrations Stack */}
          <Card>
            <CardHeader className="pb-3 border-b border-adm-border">
              <CardTitle className="text-base flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-adm-accent-soft text-adm-accent text-xs font-bold flex items-center justify-center adm-num">
                  08
                </span>
                Supported CRM &amp; Stack Integrations
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-3">
              <div className="flex flex-wrap gap-2">
                {integrations.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-adm-border bg-adm-surface-2 px-3 py-1 text-xs font-medium text-adm-text"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${item}`}
                      onClick={() =>
                        form.setValue(
                          'integrations',
                          integrations.filter((_, i) => i !== idx),
                          { shouldDirty: true }
                        )
                      }
                      className="text-adm-muted hover:text-adm-danger-text"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newIntegration}
                  onChange={(e) => setNewIntegration(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newIntegration.trim()) {
                      e.preventDefault()
                      form.setValue('integrations', [...integrations, newIntegration.trim()], {
                        shouldDirty: true,
                      })
                      setNewIntegration('')
                    }
                  }}
                  placeholder="e.g. HubSpot, Follow Up Boss, Twilio, Cal.com (press Enter)"
                  className="adm-input flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (newIntegration.trim()) {
                      form.setValue('integrations', [...integrations, newIntegration.trim()], {
                        shouldDirty: true,
                      })
                      setNewIntegration('')
                    }
                  }}
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sticky Right Rail: Publishing, Cover Image, Live Card Preview & Readiness */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-adm-border">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                  Publishing
                </h3>
                {initialData?.id && currentStatus === 'published' && currentSlug && (
                  <a
                    href={`/use-cases/${currentSlug}`}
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
                <label htmlFor="uc-status" className="adm-label">
                  Status
                </label>
                <select id="uc-status" {...form.register('status')} className="adm-input">
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <AdminImageUpload
                label="Cover Image (Optional)"
                hint="Upload a banner image or paste an https:// URL."
                folder="use-cases"
                prefix="cover"
                aspect="video"
                allowManualUrl
                value={currentCoverUrl}
                onChange={(url) =>
                  form.setValue('cover_image_url', url, { shouldValidate: true, shouldDirty: true })
                }
                error={form.formState.errors.cover_image_url?.message}
              />
            </CardContent>
          </Card>

          {/* Live Use Case Card Preview */}
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-adm-subtle">
                  Live Card Preview
                </span>
                <span className="text-[11px] font-mono text-adm-subtle">/use-cases</span>
              </div>

              <div className="rounded-xl border border-adm-border bg-adm-surface-2/60 overflow-hidden">
                <div className="relative aspect-video bg-adm-surface border-b border-adm-border flex items-center justify-center overflow-hidden">
                  {hasSafeCover ? (
                    <Image
                      src={currentCoverUrl.trim()}
                      alt={currentName || 'Cover preview'}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-adm-accent-soft text-adm-accent flex items-center justify-center">
                      <DynamicLucideIcon name={currentIconName} fallback="Layers" className="w-5 h-5" />
                    </div>
                  )}
                  {currentVoiceUrl.trim() && (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 text-black px-2 py-0.5 text-[10px] font-bold">
                      <Mic className="w-2.5 h-2.5" />
                      Live Voice Demo
                    </span>
                  )}
                </div>

                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-adm-accent">
                    <Sparkles className="w-3 h-3" />
                    <span className="truncate">{currentName.trim() || 'Industry Name'}</span>
                  </div>
                  <h4 className="text-sm font-bold text-adm-text line-clamp-2 leading-snug">
                    {currentHeadline.trim() || 'Your industry headline appears here'}
                  </h4>
                  <p className="text-xs text-adm-muted line-clamp-2">
                    {currentSubhead.trim() || 'Short pitch displayed beneath the headline.'}
                  </p>
                  {watchedResults.filter((r) => r?.stat || r?.label).length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {watchedResults
                        .filter((r) => r?.stat || r?.label)
                        .slice(0, 2)
                        .map((r, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-adm-border bg-adm-surface px-2.5 py-1.5"
                          >
                            <p className="text-xs font-bold text-adm-accent truncate adm-num">
                              {r.stat || '—'}
                            </p>
                            <p className="text-[10px] text-adm-subtle truncate">
                              {r.label || 'Outcome'}
                            </p>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Page Completeness Checklist */}
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-adm-subtle flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-adm-accent" />
                  Page Readiness
                </span>
                <span className="text-xs font-bold text-adm-text adm-num">
                  {completedCount}/{readinessItems.length}
                </span>
              </div>
              <ul className="space-y-1.5">
                {readinessItems.map((item) => (
                  <li key={item.label} className="flex items-center gap-2 text-xs">
                    {item.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-adm-subtle shrink-0" />
                    )}
                    <span className={item.done ? 'text-adm-text' : 'text-adm-muted'}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty}
        submitLabel={initialData?.id ? 'Update Use Case' : 'Create Use Case'}
        cancelHref="/admin/use-cases"
      />
    </form>
  )
}
