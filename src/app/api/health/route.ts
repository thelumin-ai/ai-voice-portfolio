import { NextResponse } from 'next/server'
import { createPublicClient } from '@/lib/supabase/public'

export const dynamic = 'force-dynamic'

export async function GET() {
  const startedAt = Date.now()
  const checks: Record<string, { ok: boolean; latencyMs?: number }> = {}

  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
  const serviceRoleConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  const upstashConfigured = Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  )

  // Lightweight DB connectivity probe
  const dbStart = Date.now()
  if (supabaseConfigured) {
    try {
      const supabase = createPublicClient()
      const { error } = await supabase
        .from('site_settings')
        .select('setting_key', { count: 'exact', head: true })
        .limit(1)
      checks.supabase = { ok: !error, latencyMs: Date.now() - dbStart }
    } catch {
      checks.supabase = { ok: false, latencyMs: Date.now() - dbStart }
    }
  } else {
    checks.supabase = { ok: false }
  }

  checks.serviceRole = { ok: serviceRoleConfigured }
  checks.rateLimitRedis = { ok: upstashConfigured }

  const healthy = checks.supabase.ok
  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      checks,
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  )
}
