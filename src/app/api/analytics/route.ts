import { NextResponse } from 'next/server'
import { z } from 'zod'
import { checkRateLimitAsync, getClientIp } from '@/lib/server/rateLimit'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'

const ALLOWED_EVENTS = [
  'playground_call_started',
  'playground_call_ended',
  'estimator_completed',
  'roi_calculated',
  'chatbot_opened',
  'chatbot_lead_captured',
  'consultation_submitted',
  'cta_clicked',
  'case_study_viewed',
] as const

const analyticsSchema = z.object({
  event: z.enum(ALLOWED_EVENTS),
  path: z.string().trim().max(200).optional().default('/'),
  label: z.string().trim().max(120).optional().default(''),
})

export async function POST(request: Request) {
  try {
    const csrf = verifySameOriginRequest(request)
    if (!csrf.ok) {
      return NextResponse.json({ ok: false }, { status: 403 })
    }

    const ip = getClientIp(request)
    const rl = await checkRateLimitAsync(`analytics:${ip}`, 60, 60_000)
    if (!rl.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 })
    }

    const body = await request.json().catch(() => null)
    const parsed = analyticsSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }

    const supabase = createServerSupabaseAdminClient()
    // Best-effort insert — silently no-ops if analytics_events table hasn't been created yet
    await supabase.from('analytics_events').insert([
      {
        event_name: parsed.data.event,
        page_path: parsed.data.path,
        label: parsed.data.label || null,
      },
    ])

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: true })
  }
}
