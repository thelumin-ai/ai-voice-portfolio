import { after, NextResponse } from 'next/server'
import { leadSchema } from '@/lib/validations/lead'
import { fireWebhooks } from '@/lib/server/webhooks'
import { checkRateLimitBuckets, getClientIp } from '@/lib/server/rateLimit'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { verifyTurnstileToken } from '@/lib/server/turnstile'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { logEvent } from '@/lib/server/logger'

export async function POST(request: Request) {
  try {
    const csrf = verifySameOriginRequest(request)
    if (!csrf.ok) {
      return NextResponse.json({ error: csrf.error }, { status: 403 })
    }

    const ip = getClientIp(request)
    const rl = await checkRateLimitBuckets([
      { key: `leads:ip:${ip}`, limit: 10, windowMs: 60_000 },
      { key: `leads:ip-day:${ip}`, limit: 40, windowMs: 24 * 60 * 60_000 },
    ])
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait a minute and try again.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      )
    }

    const body = await request.json().catch(() => null)
    if (typeof body?.website === 'string' && body.website.trim() !== '') {
      return NextResponse.json({ success: true, message: 'Submitted successfully' })
    }

    const turnstile = await verifyTurnstileToken(body?.turnstileToken, ip)
    if (!turnstile.ok) {
      return NextResponse.json({ error: turnstile.error }, { status: 400 })
    }

    const parsed = leadSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid data format or missing required fields' },
        { status: 400 }
      )
    }

    const validatedData = parsed.data
    const source =
      typeof body?.source === 'string' && ['consultation', 'chatbot', 'roi_calculator'].includes(body.source)
        ? body.source
        : 'consultation'
    const estimatedValue =
      typeof body?.estimatedValue === 'number' && Number.isFinite(body.estimatedValue) && body.estimatedValue >= 0
        ? Math.min(body.estimatedValue, 10_000_000)
        : null

    const supabase = createServerSupabaseAdminClient()

    const extendedPayload: Record<string, unknown> = {
      name: validatedData.name,
      email: validatedData.email,
      phone: validatedData.phone || '',
      company: validatedData.company || '',
      message: validatedData.message || '',
      status: 'new',
      source,
      ...(estimatedValue !== null ? { estimated_value: estimatedValue } : {}),
    }

    let { error } = await supabase.from('leads').insert([extendedPayload])

    // Graceful fallback if optional CRM columns (source / estimated_value) haven't been migrated yet
    if (error && /column .* does not exist/i.test(error.message || '')) {
      const fallbackRes = await supabase.from('leads').insert([
        {
          name: validatedData.name,
          email: validatedData.email,
          phone: validatedData.phone || '',
          company: validatedData.company || '',
          message: validatedData.message || '',
          status: 'new',
        },
      ])
      error = fallbackRes.error
    }

    if (error) {
      logEvent('error', 'api.leads.insert_failed', { error: error.message })
      return NextResponse.json({ error: 'Failed to save lead' }, { status: 500 })
    }

    after(async () => {
      try {
        await fireWebhooks('lead_created', {
          name: validatedData.name,
          email: validatedData.email,
          phone: validatedData.phone || '',
          company: validatedData.company || '',
          message: validatedData.message || '',
          source,
          ...(estimatedValue !== null ? { estimated_value: estimatedValue } : {}),
        })
      } catch (webhookErr) {
        logEvent('error', 'api.leads.webhook_error', {
          error: webhookErr instanceof Error ? webhookErr.message : 'unknown',
        })
      }
    })

    return NextResponse.json({ success: true, message: 'Lead submitted successfully' })
  } catch (error) {
    logEvent('error', 'api.leads.error', {
      error: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Invalid data format or missing required fields' }, { status: 400 })
  }
}
