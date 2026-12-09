import { NextResponse } from 'next/server'
import { checkRateLimitBuckets, getClientIp } from '@/lib/server/rateLimit'
import { verifySameOriginRequest } from '@/lib/server/csrf'
import { verifyTurnstileToken } from '@/lib/server/turnstile'
import { resolveServerElevenLabsCredentials } from '@/lib/server/secrets'
import { logEvent } from '@/lib/server/logger'

export async function POST(req: Request) {
  try {
    const csrf = verifySameOriginRequest(req)
    if (!csrf.ok) {
      return NextResponse.json({ error: csrf.error }, { status: 403 })
    }

    const ip = getClientIp(req)
    const rl = await checkRateLimitBuckets([
      { key: `elevenlabs:ip:${ip}`, limit: 10, windowMs: 60_000 },
      { key: `elevenlabs:ip-day:${ip}`, limit: 50, windowMs: 24 * 60 * 60_000 },
      { key: `elevenlabs:global-day`, limit: 600, windowMs: 24 * 60 * 60_000 },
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

    const resolved = await resolveServerElevenLabsCredentials({
      projectId,
      playgroundAppId,
      useCaseId,
      agentId,
    })

    if ('error' in resolved) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status })
    }

    if ('publicOnly' in resolved) {
      return NextResponse.json({ signedUrl: null, publicMode: true })
    }

    const response = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(
        resolved.agentId
      )}`,
      {
        method: 'GET',
        headers: {
          'xi-api-key': resolved.apiKey,
        },
        signal: AbortSignal.timeout(15_000),
      }
    )

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      logEvent('warn', 'api.elevenlabs.upstream_error', {
        status: response.status,
      })
      if (response.status >= 500) {
        return NextResponse.json(
          { error: 'ElevenLabs voice service is temporarily unavailable. Please try again.' },
          { status: 502 }
        )
      }
      // For 401/403/404, allow public agents to fall back gracefully while flagging authFallback
      return NextResponse.json(
        {
          signedUrl: null,
          publicMode: true,
          authFallback: true,
        },
        { status: 200 }
      )
    }

    return NextResponse.json({
      signedUrl: typeof data?.signed_url === 'string' ? data.signed_url : null,
    })
  } catch (error) {
    logEvent('error', 'api.elevenlabs.error', {
      error: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json(
      { error: 'Failed to initialize voice session' },
      { status: 500 }
    )
  }
}
