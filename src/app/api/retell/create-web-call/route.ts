import { NextResponse } from 'next/server'
import { checkRateLimitBuckets, getClientIp } from '@/lib/server/rateLimit'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { verifyTurnstileToken } from '@/lib/server/turnstile'
import { resolveServerRetellCredentials } from '@/lib/server/secrets'
import { logEvent } from '@/lib/server/logger'

export async function POST(req: Request) {
  try {
    const csrf = verifySameOriginRequest(req)
    if (!csrf.ok) {
      return NextResponse.json({ error: csrf.error }, { status: 403 })
    }

    const ip = getClientIp(req)
    const rl = await checkRateLimitBuckets([
      { key: `retell:ip:${ip}`, limit: 8, windowMs: 60_000 },
      { key: `retell:ip-day:${ip}`, limit: 40, windowMs: 24 * 60 * 60_000 },
      { key: `retell:global-day`, limit: 500, windowMs: 24 * 60 * 60_000 },
    ])
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many voice call attempts. Please wait a minute and try again.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      )
    }

    const body = await req.json().catch(() => null)
    const turnstile = await verifyTurnstileToken(body?.turnstileToken, ip)
    if (!turnstile.ok) {
      return NextResponse.json({ error: turnstile.error }, { status: 400 })
    }

    const projectId = typeof body?.projectId === 'string' ? body.projectId.trim() : undefined
    const playgroundAppId =
      typeof body?.playgroundAppId === 'string' ? body.playgroundAppId.trim() : undefined
    const useCaseId = typeof body?.useCaseId === 'string' ? body.useCaseId.trim() : undefined
    const agentId = typeof body?.agentId === 'string' ? body.agentId.trim() : undefined

    const resolved = await resolveServerRetellCredentials({
      projectId,
      playgroundAppId,
      useCaseId,
      agentId,
    })
    if ('error' in resolved) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status })
    }

    const response = await fetch('https://api.retellai.com/v2/create-web-call', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resolved.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        agent_id: resolved.agentId,
      }),
      signal: AbortSignal.timeout(15_000),
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      logEvent('error', 'api.retell.upstream_failed', {
        status: response.status,
      })
      return NextResponse.json(
        { error: 'Unable to initialize Retell voice session. Please try again.' },
        { status: response.status >= 400 && response.status < 500 ? 400 : 502 }
      )
    }

    if (typeof data?.access_token !== 'string' || !data.access_token) {
      return NextResponse.json(
        { error: 'Voice provider did not return an access token' },
        { status: 502 }
      )
    }

    return NextResponse.json({
      access_token: data.access_token,
      ...(typeof data.call_id === 'string' ? { call_id: data.call_id } : {}),
    })
  } catch (error) {
    logEvent('error', 'api.retell.error', {
      error: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json(
      { error: 'Failed to initialize voice session' },
      { status: 500 }
    )
  }
}
