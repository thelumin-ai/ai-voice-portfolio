'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Info, Radio } from 'lucide-react'
import { playgroundAppSchema, PlaygroundAppFormValues } from '@/lib/validations/playground'
import {
  buildCanonicalVoiceEmbedUrl,
  parseVoiceAgentInput,
  type VoicePlatformHint,
} from '@/lib/voiceAgentUrl'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAdminToast } from '@/components/admin/AdminToast'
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

  const initialParsed = parseVoiceAgentInput(initialData?.embed_url || '')
  const [platformHint, setPlatformHint] = useState<VoicePlatformHint>(
    initialParsed.platform === 'elevenlabs' ||
      initialParsed.platform === 'vapi' ||
      initialParsed.platform === 'retell' ||
      initialParsed.platform === 'iframe'
      ? initialParsed.platform
      : 'auto'
  )
  const [vapiPublicKeyOverride, setVapiPublicKeyOverride] = useState(
    initialParsed.platform === 'vapi' ? initialParsed.publicKey || '' : ''
  )

  const normalizedStatus =
    initialData?.status === 'draft' || initialData?.status === 'archived'
      ? initialData.status
      : 'published'

  const form = useForm<PlaygroundAppFormValues>({
    resolver: zodResolver(playgroundAppSchema),
    defaultValues: {
      id: initialData?.id,
      title: initialData?.title ?? '',
      description: initialData?.description ?? '',
      category: initialData?.category ?? '',
      embed_url: initialData?.embed_url ?? '',
      status: normalizedStatus,
      display_order: typeof initialData?.display_order === 'number' ? initialData.display_order : 0,
    },
  })

  const rawEmbedValue = form.watch('embed_url') || ''
  const detected = parseVoiceAgentInput(rawEmbedValue, platformHint)

  const onSubmit = async (values: PlaygroundAppFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const canonicalEmbedUrl = values.embed_url
        ? buildCanonicalVoiceEmbedUrl(values.embed_url, platformHint, vapiPublicKeyOverride)
        : ''

      const payload: PlaygroundAppFormValues = {
        ...values,
        embed_url: canonicalEmbedUrl,
      }

      const result = initialData?.id
        ? await updatePlaygroundApp(initialData.id, payload)
        : await createPlaygroundApp(payload)

      if (result.error) {
        setError(result.error)
      } else {
        toast.success(initialData?.id ? 'Playground app updated' : 'Playground app created')
        router.push('/admin/playground')
        router.refresh()
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pb-16">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-sm text-adm-danger-text"
        >
          {error}
        </div>
      )}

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
                placeholder="Paste ElevenLabs talk-to URL / <elevenlabs-convai>, Vapi share link / UUID, or Retell agent_..."
              />
              <p className="adm-hint">
                Examples: <code>https://elevenlabs.io/app/talk-to?agent_id=agent_...</code> •{' '}
                <code>https://vapi.ai?demo=true&amp;shareKey=...&amp;assistantId=...</code> •{' '}
                <code>agent_...</code>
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
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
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
                    <code className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 truncate max-w-[260px]">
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

          <div className="max-w-xs space-y-1.5">
            <label htmlFor="pg-status" className="adm-label">
              Status
            </label>
            <select id="pg-status" {...form.register('status')} className="adm-input">
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : initialData?.id ? 'Update App' : 'Create App'}
        </Button>
      </div>
    </form>
  )
}
