'use client'

import { useState } from 'react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Eye, Info, Radio, Search } from 'lucide-react'
import { playgroundAppSchema, PlaygroundAppFormValues } from '@/lib/validations/playground'
import {
  buildCanonicalVoiceEmbedUrl,
  parseVoiceAgentInput,
  type VoicePlatformHint,
} from '@/lib/voiceAgentUrl'
import {
  PLAYGROUND_ICON_CHOICES,
  resolvePlaygroundIconName,
} from '@/lib/playgroundIcons'
import { PlaygroundIcon } from '@/components/PlaygroundIcon'
import { Card, CardContent } from '@/components/ui/card'
import { AdminStatusBadge } from '@/components/admin/AdminStates'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { getErrorMessage } from '@/lib/errors'
import { createPlaygroundApp, updatePlaygroundApp } from './actions'

interface PlaygroundFormProps {
  initialData?: Partial<PlaygroundAppFormValues> & { id?: string }
}

export function PlaygroundForm({ initialData }: PlaygroundFormProps) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [iconQuery, setIconQuery] = useState('')

  const initialParsed = parseVoiceAgentInput(initialData?.embed_url || '')
  const initialPlatformHint: VoicePlatformHint =
    initialParsed.platform === 'elevenlabs' ||
    initialParsed.platform === 'vapi' ||
    initialParsed.platform === 'retell' ||
    initialParsed.platform === 'iframe'
      ? initialParsed.platform
      : 'auto'
  const initialVapiKeyOverride =
    initialParsed.platform === 'vapi' ? initialParsed.publicKey || '' : ''
  const [platformHint, setPlatformHint] = useState<VoicePlatformHint>(initialPlatformHint)
  const [vapiPublicKeyOverride, setVapiPublicKeyOverride] = useState(initialVapiKeyOverride)
  const extraDirty =
    platformHint !== initialPlatformHint || vapiPublicKeyOverride !== initialVapiKeyOverride

  const normalizedStatus =
    initialData?.status === 'draft' || initialData?.status === 'archived'
      ? initialData.status
      : 'published'

  const initialIcon = initialData?.icon_name
    ? resolvePlaygroundIconName(initialData.icon_name, initialData.category, initialData.title)
    : initialData?.id
    ? resolvePlaygroundIconName('', initialData.category, initialData.title)
    : 'Bot'

  const form = useForm<PlaygroundAppFormValues>({
    resolver: zodResolver(playgroundAppSchema),
    defaultValues: {
      id: initialData?.id,
      title: initialData?.title ?? '',
      description: initialData?.description ?? '',
      category: initialData?.category ?? '',
      icon_name: initialIcon,
      embed_url: initialData?.embed_url ?? '',
      status: normalizedStatus,
      display_order: typeof initialData?.display_order === 'number' ? initialData.display_order : 0,
    },
  })

  const watchedEmbed = useWatch({ control: form.control, name: 'embed_url' })
  const watchedIcon = useWatch({ control: form.control, name: 'icon_name' })
  const watchedTitle = useWatch({ control: form.control, name: 'title' }) || ''
  const watchedDesc = useWatch({ control: form.control, name: 'description' }) || ''
  const watchedCategory = useWatch({ control: form.control, name: 'category' }) || ''
  const watchedStatus = useWatch({ control: form.control, name: 'status' }) || 'published'
  const rawEmbedValue = watchedEmbed || ''
  const selectedIconName = watchedIcon || 'Bot'
  const detected = parseVoiceAgentInput(rawEmbedValue, platformHint)

  const normalizedIconSearch = iconQuery.trim().toLowerCase()
  const visibleIcons = normalizedIconSearch
    ? PLAYGROUND_ICON_CHOICES.filter(
        (choice) =>
          choice.label.toLowerCase().includes(normalizedIconSearch) ||
          choice.name.toLowerCase().includes(normalizedIconSearch) ||
          choice.keywords.some((kw) => kw.includes(normalizedIconSearch))
      )
    : PLAYGROUND_ICON_CHOICES

  const onInvalid = (errors: FieldErrors<PlaygroundAppFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: PlaygroundAppFormValues) => {
    const rawEmbed = (values.embed_url || '').trim()
    if (rawEmbed) {
      const parsed = parseVoiceAgentInput(rawEmbed, platformHint)
      if (parsed.platform === 'none') {
        const msg =
          'Enter a valid ElevenLabs, Vapi, or Retell share link / Agent ID, or a safe https:// embed URL (or switch Voice Platform above).'
        form.setError('embed_url', { type: 'manual', message: msg })
        setError(msg)
        toast.error(msg)
        return
      }
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const canonicalEmbedUrl = rawEmbed
        ? buildCanonicalVoiceEmbedUrl(rawEmbed, platformHint, vapiPublicKeyOverride)
        : ''

      const payload: PlaygroundAppFormValues = {
        ...values,
        icon_name: values.icon_name || 'Bot',
        embed_url: canonicalEmbedUrl,
      }

      const result = initialData?.id
        ? await updatePlaygroundApp(initialData.id, payload)
        : await createPlaygroundApp(payload)

      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success(initialData?.id ? 'Playground app updated' : 'Playground app created')
        router.push('/admin/playground')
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="pg-title" className="adm-label">
                    App Title <span className="text-adm-danger-text">*</span>
                  </label>
                  <input
                    id="pg-title"
                    {...form.register('title')}
                    className="adm-input"
                    placeholder="e.g. Real Estate Speed-to-Lead Agent"
                  />
                  {form.formState.errors.title && (
                    <p className="adm-error">{form.formState.errors.title.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pg-category" className="adm-label">
                    Category <span className="text-adm-danger-text">*</span>
                  </label>
                  <input
                    id="pg-category"
                    {...form.register('category')}
                    className="adm-input"
                    placeholder="e.g. Real Estate, Solar, Customer Support"
                  />
                  {form.formState.errors.category && (
                    <p className="adm-error">{form.formState.errors.category.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pg-description" className="adm-label">
                  Description <span className="text-adm-danger-text">*</span>
                </label>
                <textarea
                  id="pg-description"
                  {...form.register('description')}
                  rows={3}
                  className="adm-input"
                  placeholder="Explain what visitors can try in this live voice demo..."
                />
                {form.formState.errors.description && (
                  <p className="adm-error">{form.formState.errors.description.message}</p>
                )}
              </div>

              {/* Universal Voice Agent Link / Embed Config */}
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-adm-text">
                    <Radio className="w-4 h-4 text-adm-accent" />
                    <span>Voice Agent Connection (ElevenLabs, Vapi, Retell, or Iframe)</span>
                  </div>
                  <select
                    aria-label="Voice Platform"
                    value={platformHint}
                    onChange={(e) => setPlatformHint(e.target.value as VoicePlatformHint)}
                    className="adm-input w-auto text-xs py-1.5"
                  >
                    <option value="auto">Auto-Detect from Link / Snippet</option>
                    <option value="elevenlabs">ElevenLabs Conversational AI</option>
                    <option value="vapi">Vapi.ai Assistant</option>
                    <option value="retell">Retell AI Agent</option>
                    <option value="iframe">Custom HTTPS Demo (Iframe)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pg-embed-url" className="adm-label">
                    Agent Demo Link, Embed Snippet, or Agent ID
                  </label>
                  <input
                    id="pg-embed-url"
                    {...form.register('embed_url')}
                    className="adm-input font-mono text-xs sm:text-sm"
                    placeholder="Paste ElevenLabs talk-to URL, Retell orb link, Vapi share link / UUID, or agent_..."
                  />
                  <p className="adm-hint">
                    Examples: <code>https://agent.retellai.com/orb/agent_...?token=...</code> •{' '}
                    <code>https://elevenlabs.io/app/talk-to?agent_id=agent_...</code> •{' '}
                    <code>https://vapi.ai?demo=true&amp;shareKey=...&amp;assistantId=...</code>
                  </p>
                  {form.formState.errors.embed_url && (
                    <p className="adm-error">{form.formState.errors.embed_url.message}</p>
                  )}
                </div>

                {/* Live Detected Platform Feedback */}
                {rawEmbedValue.trim() && (
                  <div
                    className={`rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
                      detected.platform !== 'none'
                        ? 'border-adm-success-border bg-adm-success-bg text-adm-success-text'
                        : 'border-adm-danger-border bg-adm-danger-bg text-adm-danger-text'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {detected.platform !== 'none' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 shrink-0" />
                      )}
                      <span className="font-semibold">{detected.label}</span>
                      {detected.agentId && (
                        <code className="px-1.5 py-0.5 rounded bg-adm-surface/70 border border-adm-border/60 truncate max-w-[260px]">
                          {detected.agentId}
                        </code>
                      )}
                    </div>
                    {detected.platform === 'retell' && (
                      <span className="opacity-85">
                        {detected.isShareUrl
                          ? 'Embeds directly inline — no Retell API key needed'
                          : 'Uses your Retell Secret Key from Admin → Settings'}
                      </span>
                    )}
                    {detected.platform === 'elevenlabs' && (
                      <span className="opacity-85">
                        Renders inline via @elevenlabs/client WebRTC
                      </span>
                    )}
                  </div>
                )}

                {(detected.platform === 'vapi' || platformHint === 'vapi') && (
                  <div className="space-y-1.5 pt-1">
                    <label htmlFor="pg-vapi-pk" className="adm-label">
                      Vapi Public Key Override (Optional)
                    </label>
                    <input
                      id="pg-vapi-pk"
                      type="text"
                      value={vapiPublicKeyOverride}
                      onChange={(e) => setVapiPublicKeyOverride(e.target.value)}
                      className="adm-input font-mono text-xs sm:text-sm"
                      placeholder="Leave blank to use the key from your Vapi Share URL or Admin → Settings"
                    />
                  </div>
                )}
              </div>

              {/* Visual Agent Icon Picker */}
              <div className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-lg bg-adm-accent-soft border border-adm-accent/30 text-adm-accent flex items-center justify-center shrink-0">
                      <PlaygroundIcon name={selectedIconName} className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="block text-sm font-semibold text-adm-text">
                        Agent Icon
                      </span>
                      <span className="text-xs text-adm-muted">
                        Selected:{' '}
                        <strong className="text-adm-text">
                          {PLAYGROUND_ICON_CHOICES.find((c) => c.name === selectedIconName)?.label ||
                            selectedIconName}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="relative w-full sm:w-52">
                    <Search className="w-3.5 h-3.5 text-adm-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={iconQuery}
                      onChange={(e) => setIconQuery(e.target.value)}
                      placeholder="Filter icons..."
                      aria-label="Filter icons"
                      className="adm-input pl-8 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[210px] overflow-y-auto custom-scrollbar pr-1">
                  {visibleIcons.map((choice) => {
                    const isSelected = selectedIconName === choice.name
                    return (
                      <button
                        key={choice.name}
                        type="button"
                        onClick={() =>
                          form.setValue('icon_name', choice.name, {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        aria-pressed={isSelected}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition-all ${
                          isSelected
                            ? 'border-adm-accent bg-adm-accent-soft text-adm-accent shadow-sm'
                            : 'border-adm-border bg-adm-surface text-adm-muted hover:text-adm-text hover:border-adm-accent/40'
                        }`}
                      >
                        <PlaygroundIcon name={choice.name} className="w-4 h-4 shrink-0" />
                        <span className="text-[11px] font-medium leading-tight truncate w-full">
                          {choice.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <input type="hidden" {...form.register('icon_name')} />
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
                <label htmlFor="pg-status" className="adm-label">
                  Visibility Status
                </label>
                <select id="pg-status" {...form.register('status')} className="adm-input">
                  <option value="published">Published (Live in Playground)</option>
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
                Live Selector Preview
              </div>
              <div className="rounded-xl border border-adm-accent/40 bg-adm-accent-soft/40 p-3.5 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-adm-accent-soft text-adm-accent flex items-center justify-center shrink-0">
                  <PlaygroundIcon name={selectedIconName} className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-adm-text truncate">
                    {watchedTitle || 'Agent Name'}
                  </div>
                  <div className="text-xs text-adm-muted truncate mt-0.5">
                    {watchedDesc || 'Short voice demo brief appears here.'}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-adm-subtle pt-1">
                <span>{watchedCategory || 'Uncategorized'}</span>
                <span className="font-mono text-adm-accent">
                  {detected.platform !== 'none' ? detected.label : 'Platform pending'}
                </span>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty || extraDirty}
        submitLabel={initialData?.id ? 'Update App' : 'Create App'}
        cancelHref="/admin/playground"
      />
    </form>
  )
}
