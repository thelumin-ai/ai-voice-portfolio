'use client'

import { useState } from 'react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Calendar, Eye, EyeOff, Globe, KeyRound, Palette, RotateCcw } from 'lucide-react'
import { settingsSchema, SettingsFormValues } from '@/lib/validations/settings'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AdminImageUpload } from '@/components/admin/AdminImageUpload'
import { AdminStickyFormBar } from '@/components/admin/AdminStickyFormBar'
import { useAdminToast } from '@/components/admin/AdminToast'
import { focusFirstInvalidField } from '@/lib/admin/formErrors'
import { getErrorMessage } from '@/lib/errors'
import { updateSiteSettings, type ConfiguredSecretsMap, type SecretSettingKey } from './actions'

type SecretKeyField = SecretSettingKey

const SECTION_LINKS = [
  { id: 'admin-branding', label: 'Branding', icon: Palette },
  { id: 'site-social', label: 'Site & Social', icon: Globe },
  { id: 'consultation-booking', label: 'Consultation', icon: Calendar },
  { id: 'ai-voice-keys', label: 'AI & Voice Keys', icon: KeyRound },
]

function KeyStatusPill({ configured }: { configured: boolean }) {
  return configured ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-adm-success-border bg-adm-success-bg px-2 py-0.5 text-[11px] font-medium text-adm-success-text">
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      Configured
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full border border-adm-border bg-adm-surface-2 px-2 py-0.5 text-[11px] font-medium text-adm-subtle">
      Not set
    </span>
  )
}

export function SettingsForm({
  initialData,
  initialConfiguredSecrets,
}: {
  initialData: SettingsFormValues
  initialConfiguredSecrets?: Partial<ConfiguredSecretsMap>
}) {
  const router = useRouter()
  const toast = useAdminToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [revealedKeys, setRevealedKeys] = useState<Partial<Record<SecretKeyField, boolean>>>({})
  const [savedSecrets, setSavedSecrets] = useState<Partial<ConfiguredSecretsMap>>(
    initialConfiguredSecrets || {}
  )
  const [clearSecrets, setClearSecrets] = useState<Partial<Record<SecretKeyField, boolean>>>({})

  const toggleReveal = (key: SecretKeyField) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const hasPendingClear = Object.values(clearSecrets).some(Boolean)

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      contact_email: initialData.contact_email ?? '',
      footer_text: initialData.footer_text ?? '',
      admin_brand_name: initialData.admin_brand_name ?? '',
      admin_brand_subtitle: initialData.admin_brand_subtitle ?? '',
      admin_logo_url: initialData.admin_logo_url ?? '',
      social_links: {
        twitter: initialData.social_links?.twitter ?? '',
        linkedin: initialData.social_links?.linkedin ?? '',
        github: initialData.social_links?.github ?? '',
        tiktok: initialData.social_links?.tiktok ?? '',
        instagram: initialData.social_links?.instagram ?? '',
        youtube: initialData.social_links?.youtube ?? '',
      },
      profile_image_url: initialData.profile_image_url ?? '',
      consultation_provider: initialData.consultation_provider ?? 'internal',
      consultation_link_upwork: initialData.consultation_link_upwork ?? '',
      consultation_link_fiverr: initialData.consultation_link_fiverr ?? '',
      consultation_link_calendly: initialData.consultation_link_calendly ?? '',
      openai_api_key: '',
      anthropic_api_key: '',
      gemini_api_key: '',
      openrouter_api_key: '',
      vapi_public_key: initialData.vapi_public_key ?? '',
      retell_api_key: '',
      elevenlabs_api_key: '',
    },
  })

  const watchedValues = useWatch({ control: form.control })
  const activeProvider = watchedValues.consultation_provider || 'internal'

  const onInvalid = (errors: FieldErrors<SettingsFormValues>) => {
    const first = focusFirstInvalidField(errors)
    setError(first.message)
    toast.error(first.message)
  }

  const onSubmit = async (values: SettingsFormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const result = await updateSiteSettings(values, clearSecrets)
      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        const nextSaved: Partial<ConfiguredSecretsMap> = { ...savedSecrets }
        const secretFields: SecretKeyField[] = [
          'openai_api_key',
          'anthropic_api_key',
          'gemini_api_key',
          'openrouter_api_key',
          'retell_api_key',
          'elevenlabs_api_key',
        ]
        for (const field of secretFields) {
          if ((values[field] || '').trim()) {
            nextSaved[field] = true
          } else if (clearSecrets[field]) {
            nextSaved[field] = false
          }
        }
        setSavedSecrets(nextSaved)
        setClearSecrets({})
        setRevealedKeys({})
        form.reset({
          ...values,
          openai_api_key: '',
          anthropic_api_key: '',
          gemini_api_key: '',
          openrouter_api_key: '',
          retell_api_key: '',
          elevenlabs_api_key: '',
        })
        toast.success('Settings & admin branding saved')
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

  const renderSecretField = (
    field: SecretKeyField,
    id: string,
    label: string,
    placeholder: string,
    hint?: string
  ) => {
    const val = (watchedValues[field] || '').trim()
    const isMarkedClear = Boolean(clearSecrets[field])
    const isSaved = Boolean(savedSecrets[field]) && !isMarkedClear
    const isConfigured = isSaved || val.length > 0
    const isVisible = Boolean(revealedKeys[field])
    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={id} className="adm-label">
            {label}
          </label>
          <div className="flex items-center gap-2">
            {isMarkedClear ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-adm-warn-border bg-adm-warn-bg px-2 py-0.5 text-[11px] font-medium text-adm-warn-text">
                Will clear on save
              </span>
            ) : (
              <KeyStatusPill configured={isConfigured} />
            )}
            {savedSecrets[field] && !isMarkedClear && !val && (
              <button
                type="button"
                onClick={() => setClearSecrets((prev) => ({ ...prev, [field]: true }))}
                className="text-[11px] font-medium text-adm-danger-text hover:underline"
              >
                Clear
              </button>
            )}
            {isMarkedClear && (
              <button
                type="button"
                onClick={() => setClearSecrets((prev) => ({ ...prev, [field]: false }))}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-adm-muted hover:text-adm-text"
              >
                <RotateCcw className="w-3 h-3" />
                Keep
              </button>
            )}
          </div>
        </div>
        <div className="relative">
          <input
            id={id}
            {...form.register(field, {
              onChange: () => {
                if (clearSecrets[field]) {
                  setClearSecrets((prev) => ({ ...prev, [field]: false }))
                }
              },
            })}
            type={isVisible ? 'text' : 'password'}
            autoComplete="new-password"
            className="adm-input font-mono text-xs sm:text-sm pr-10"
            placeholder={
              isSaved
                ? 'Saved securely on server — paste a new key to rotate'
                : placeholder
            }
          />
          <button
            type="button"
            onClick={() => toggleReveal(field)}
            aria-label={isVisible ? `Hide ${label}` : `Show ${label}`}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-adm-muted hover:text-adm-text transition-colors"
          >
            {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {hint && <p className="adm-hint">{hint}</p>}
      </div>
    )
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6 pb-8">
      {/* Section Jump Nav */}
      <nav
        aria-label="Settings sections"
        className="adm-surface p-1.5 flex flex-wrap gap-1.5 sticky top-0 z-10 backdrop-blur-md bg-adm-surface/95"
      >
        {SECTION_LINKS.map((sec) => {
          const Icon = sec.icon
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-adm-muted hover:text-adm-text hover:bg-adm-surface-2 transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-adm-accent" />
              <span>{sec.label}</span>
            </a>
          )
        })}
      </nav>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-adm-danger-border bg-adm-danger-bg p-4 text-sm text-adm-danger-text"
        >
          {error}
        </div>
      )}

      {/* Site & Admin Branding */}
      <Card id="admin-branding" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Site &amp; Admin Branding</CardTitle>
          <CardDescription>
            Customize your brand name (used across the public Navbar, Footer, Legal pages, and Admin sidebar), console subtitle, and admin logo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="set-brand-name" className="adm-label">
                Site &amp; Admin Brand Name
              </label>
              <input
                id="set-brand-name"
                {...form.register('admin_brand_name')}
                className="adm-input"
                placeholder="Abimbola.AI"
              />
              <p className="adm-hint">
                Displayed in the public website Navbar, Footer logo, Privacy/Terms pages, and Admin header.
              </p>
              {form.formState.errors.admin_brand_name && (
                <p className="adm-error">{form.formState.errors.admin_brand_name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-brand-subtitle" className="adm-label">
                Console Subtitle
              </label>
              <input
                id="set-brand-subtitle"
                {...form.register('admin_brand_subtitle')}
                className="adm-input"
                placeholder="Dashboard Console"
              />
              {form.formState.errors.admin_brand_subtitle && (
                <p className="adm-error">{form.formState.errors.admin_brand_subtitle.message}</p>
              )}
            </div>
          </div>

          <AdminImageUpload
            label="Admin Logo (Optional)"
            hint="Square PNG, WebP, JPG, GIF, or AVIF logo displayed in the admin header and sign-in card."
            folder="branding"
            prefix="logo"
            aspect="square"
            allowManualUrl
            value={watchedValues.admin_logo_url || ''}
            onChange={(url) =>
              form.setValue('admin_logo_url', url, { shouldValidate: true, shouldDirty: true })
            }
            error={form.formState.errors.admin_logo_url?.message}
          />
        </CardContent>
      </Card>

      {/* Global Information */}
      <Card id="site-social" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Global Information</CardTitle>
          <CardDescription>Basic contact details and footer text shown across the public site.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5 max-w-md">
            <label htmlFor="set-email" className="adm-label">
              Contact Email
            </label>
            <input
              id="set-email"
              {...form.register('contact_email')}
              type="email"
              className="adm-input"
              placeholder="hello@agency.com"
            />
            {form.formState.errors.contact_email && (
              <p className="adm-error">{form.formState.errors.contact_email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-footer" className="adm-label">
              Footer Copyright Text
            </label>
            <input
              id="set-footer"
              {...form.register('footer_text')}
              className="adm-input"
              placeholder="© 2026 AI Voice Portfolio. All rights reserved."
            />
          </div>
        </CardContent>
      </Card>

      {/* Social Media Links */}
      <Card>
        <CardHeader>
          <CardTitle>Social Media Links</CardTitle>
          <CardDescription>URLs to your public profiles. Leave blank to hide an icon.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 max-w-2xl">
          <div className="space-y-1.5">
            <label htmlFor="set-twitter" className="adm-label">
              X (Twitter) URL
            </label>
            <input
              id="set-twitter"
              {...form.register('social_links.twitter')}
              className="adm-input"
              placeholder="https://x.com/yourhandle"
            />
            {form.formState.errors.social_links?.twitter && (
              <p className="adm-error">{form.formState.errors.social_links.twitter.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-linkedin" className="adm-label">
              LinkedIn URL
            </label>
            <input
              id="set-linkedin"
              {...form.register('social_links.linkedin')}
              className="adm-input"
              placeholder="https://linkedin.com/in/yourprofile"
            />
            {form.formState.errors.social_links?.linkedin && (
              <p className="adm-error">{form.formState.errors.social_links.linkedin.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-github" className="adm-label">
              GitHub URL
            </label>
            <input
              id="set-github"
              {...form.register('social_links.github')}
              className="adm-input"
              placeholder="https://github.com/yourusername"
            />
            {form.formState.errors.social_links?.github && (
              <p className="adm-error">{form.formState.errors.social_links.github.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-tiktok" className="adm-label">
              TikTok URL
            </label>
            <input
              id="set-tiktok"
              {...form.register('social_links.tiktok')}
              className="adm-input"
              placeholder="https://www.tiktok.com/@yourhandle"
            />
            {form.formState.errors.social_links?.tiktok && (
              <p className="adm-error">{form.formState.errors.social_links.tiktok.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-instagram" className="adm-label">
              Instagram URL
            </label>
            <input
              id="set-instagram"
              {...form.register('social_links.instagram')}
              className="adm-input"
              placeholder="https://instagram.com/yourhandle"
            />
            {form.formState.errors.social_links?.instagram && (
              <p className="adm-error">{form.formState.errors.social_links.instagram.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-youtube" className="adm-label">
              YouTube URL
            </label>
            <input
              id="set-youtube"
              {...form.register('social_links.youtube')}
              className="adm-input"
              placeholder="https://youtube.com/@yourchannel"
            />
            {form.formState.errors.social_links?.youtube && (
              <p className="adm-error">{form.formState.errors.social_links.youtube.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Profile Image */}
      <Card>
        <CardHeader>
          <CardTitle>Public Profile Photo</CardTitle>
          <CardDescription>Displayed in the homepage About section.</CardDescription>
        </CardHeader>
        <CardContent>
          <AdminImageUpload
            folder="profile_images"
            prefix="avatar"
            aspect="avatar"
            allowManualUrl
            value={watchedValues.profile_image_url || ''}
            onChange={(url) =>
              form.setValue('profile_image_url', url, { shouldValidate: true, shouldDirty: true })
            }
            error={form.formState.errors.profile_image_url?.message}
          />
        </CardContent>
      </Card>

      {/* Consultation & Booking */}
      <Card id="consultation-booking" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Consultation &amp; Booking</CardTitle>
          <CardDescription>
            Choose where visitors are routed when clicking &ldquo;Book Consultation&rdquo;.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 max-w-2xl">
          <div className="space-y-1.5 max-w-sm">
            <label htmlFor="set-provider" className="adm-label">
              Active Provider
            </label>
            <select
              id="set-provider"
              {...form.register('consultation_provider')}
              className="adm-input"
            >
              <option value="internal">On-Site Consultation Form (/#consultation)</option>
              <option value="calendly">Calendly</option>
              <option value="upwork">Upwork</option>
              <option value="fiverr">Fiverr</option>
            </select>
            {activeProvider === 'internal' && (
              <p className="adm-hint">
                Primary CTAs route visitors directly to your on-site consultation form; any external links below remain available as a secondary booking option.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <label htmlFor="set-upwork" className="adm-label">
                Upwork Service Link
              </label>
              {activeProvider === 'upwork' && (
                <span className="rounded-full border border-adm-success-border bg-adm-success-bg px-2 py-0.5 text-[11px] font-semibold text-adm-success-text">
                  Active CTA
                </span>
              )}
            </div>
            <input
              id="set-upwork"
              {...form.register('consultation_link_upwork')}
              className="adm-input"
              placeholder="https://www.upwork.com/..."
            />
            {form.formState.errors.consultation_link_upwork && (
              <p className="adm-error">
                {form.formState.errors.consultation_link_upwork.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <label htmlFor="set-fiverr" className="adm-label">
                Fiverr Gig Link
              </label>
              {activeProvider === 'fiverr' && (
                <span className="rounded-full border border-adm-success-border bg-adm-success-bg px-2 py-0.5 text-[11px] font-semibold text-adm-success-text">
                  Active CTA
                </span>
              )}
            </div>
            <input
              id="set-fiverr"
              {...form.register('consultation_link_fiverr')}
              className="adm-input"
              placeholder="https://www.fiverr.com/..."
            />
            {form.formState.errors.consultation_link_fiverr && (
              <p className="adm-error">
                {form.formState.errors.consultation_link_fiverr.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <label htmlFor="set-calendly" className="adm-label">
                Calendly Booking Link
              </label>
              {activeProvider === 'calendly' && (
                <span className="rounded-full border border-adm-success-border bg-adm-success-bg px-2 py-0.5 text-[11px] font-semibold text-adm-success-text">
                  Active CTA
                </span>
              )}
            </div>
            <input
              id="set-calendly"
              {...form.register('consultation_link_calendly')}
              className="adm-input"
              placeholder="https://calendly.com/..."
            />
            {form.formState.errors.consultation_link_calendly && (
              <p className="adm-error">
                {form.formState.errors.consultation_link_calendly.message}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* AI Keys */}
      <Card id="ai-voice-keys" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>AI Integration Keys</CardTitle>
          <CardDescription>
            Used by authenticated admin AI writers and image generators. For stronger production security, prefer configuring OPENAI_API_KEY, ANTHROPIC_API_KEY, and GEMINI_API_KEY as server environment variables.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 max-w-2xl">
          {renderSecretField('openai_api_key', 'set-openai', 'OpenAI API Key', 'sk-...')}
          {renderSecretField(
            'anthropic_api_key',
            'set-anthropic',
            'Anthropic API Key (Claude)',
            'sk-ant-...'
          )}
          {renderSecretField('gemini_api_key', 'set-gemini', 'Gemini API Key', 'AIzaSy...')}
          {renderSecretField(
            'openrouter_api_key',
            'set-openrouter',
            'OpenRouter API Key (Optional — Perplexity, DeepSeek, Grok, Llama)',
            'sk-or-v1-...'
          )}
        </CardContent>
      </Card>

      {/* Voice AI Platform Keys */}
      <Card id="voice-platform-keys" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Voice AI Platform Keys (Playground &amp; Portfolio)</CardTitle>
          <CardDescription>
            Connect your own Vapi, Retell AI, and ElevenLabs accounts so pasted agent links and IDs work natively inside your website.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 max-w-2xl">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="set-vapi-pk" className="adm-label">
                Vapi Public Key
              </label>
              <KeyStatusPill configured={(watchedValues.vapi_public_key || '').trim().length > 0} />
            </div>
            <input
              id="set-vapi-pk"
              {...form.register('vapi_public_key')}
              type="text"
              className="adm-input font-mono text-xs sm:text-sm"
              placeholder="e.g. f34943b9-1b82-42e4-9d69-..."
            />
            <p className="adm-hint">
              Your publishable Vapi Public Key from Vapi Dashboard → API Keys. Used when embedding your Vapi assistants.
            </p>
          </div>

          {renderSecretField(
            'retell_api_key',
            'set-retell-key',
            'Retell Secret API Key',
            'key_...',
            'Stays strictly on the server to mint temporary Retell WebRTC access tokens for your published Playground & Portfolio agents.'
          )}

          {renderSecretField(
            'elevenlabs_api_key',
            'set-elevenlabs-key',
            'ElevenLabs API Key (Optional — Required Only for Private Agents)',
            'sk_...',
            'Public ElevenLabs agents work without a key. Add your key only if your agents require signed URL authentication.'
          )}
        </CardContent>
      </Card>

      <AdminStickyFormBar
        isSubmitting={isSubmitting}
        isDirty={form.formState.isDirty || hasPendingClear}
        submitLabel="Save Settings"
        submittingLabel="Saving Changes..."
      />
    </form>
  )
}
