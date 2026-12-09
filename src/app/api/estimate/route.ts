import { after, NextResponse } from 'next/server'
import { z } from 'zod'
import { fireWebhooks } from '@/lib/server/webhooks'
import { checkRateLimitBuckets, getClientIp } from '@/lib/server/rateLimit'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { verifyTurnstileToken } from '@/lib/server/turnstile'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { logEvent } from '@/lib/server/logger'

const estimateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(150),
  email: z.string().trim().email('Valid email address is required').max(254),
  business: z.string().trim().max(200).optional().default(''),
  useCase: z.string().trim().max(200).optional().default('Not specified'),
  features: z.array(z.string().trim().max(120)).max(25).optional().default([]),
  timeline: z.string().trim().max(120).optional().default('Standard'),
  totalEstimate: z.coerce.number().finite().min(0).max(10_000_000).optional().default(0),
  website: z.string().max(500).optional(),
  turnstileToken: z.string().max(4000).optional(),
})

export async function POST(request: Request) {
  try {
    const csrf = verifySameOriginRequest(request)
    if (!csrf.ok) {
      return NextResponse.json({ error: csrf.error }, { status: 403 })
    }

    const ip = getClientIp(request)
    const rl = await checkRateLimitBuckets([
      { key: `estimate:ip:${ip}`, limit: 10, windowMs: 60_000 },
      { key: `estimate:ip-day:${ip}`, limit: 35, windowMs: 24 * 60 * 60_000 },
    ])
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute and try again.' },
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

    const parsed = estimateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid estimate payload' },
        { status: 400 }
      )
    }

    const { name, email, business, useCase, features, timeline, totalEstimate } = parsed.data

    const featureList = features.length > 0 ? features.join(', ') : 'None selected'
    const detailedMessage = `Requested project estimate:
- Use Case: ${useCase}
- Selected Features: ${featureList}
- Timeline Option: ${timeline}
- Estimated Cost: $${totalEstimate.toLocaleString('en-US')}`

    const supabase = createServerSupabaseAdminClient()

    let { error } = await supabase.from('leads').insert([
      {
        name,
        email,
        company: business,
        message: detailedMessage,
        status: 'new',
        source: 'estimator',
        estimated_value: totalEstimate,
        metadata: {
          useCase,
          features,
          timeline,
          totalEstimate,
        },
      },
    ])

    // Graceful fallback if optional CRM columns haven't been migrated yet
    if (error && /column .* does not exist/i.test(error.message || '')) {
      const fallbackRes = await supabase.from('leads').insert([
        {
          name,
          email,
          company: business,
          message: detailedMessage,
          status: 'new',
        },
      ])
      error = fallbackRes.error
    }

    if (error) {
      logEvent('error', 'api.estimate.insert_failed', { error: error.message })
      return NextResponse.json({ error: 'Failed to save estimate' }, { status: 500 })
    }

    after(async () => {
      try {
        await fireWebhooks('estimate_requested', {
          name,
          email,
          company: business,
          use_case: useCase,
          selected_features: features,
          timeline,
          estimated_cost: totalEstimate,
          message: detailedMessage,
          source: 'estimator',
        })
      } catch (webhookErr) {
        logEvent('error', 'api.estimate.webhook_error', {
          error: webhookErr instanceof Error ? webhookErr.message : 'unknown',
        })
      }
    })

    return NextResponse.json({ success: true, message: 'Estimate request submitted successfully' })
  } catch (error) {
    logEvent('error', 'api.estimate.error', {
      error: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Invalid data format or missing required fields' }, { status: 400 })
  }
}
