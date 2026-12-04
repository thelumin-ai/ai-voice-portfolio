import { NextResponse } from 'next/server'
import { checkRateLimitAsync, getClientIp } from '@/lib/server/rateLimit'
import { resolveServerElevenLabsCredentials } from '@/lib/server/secrets'

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req)
    const rl = await checkRateLimitAsync(`elevenlabs:${ip}`, 12, 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many voice call attempts. Please wait a minute and try again.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      )
    }

    const body = await req.json().catch(() => null)
    const projectId = typeof body?.projectId === 'string' ? body.projectId.trim() : undefined
    const playgroundAppId =
      typeof body?.playgroundAppId === 'string' ? body.playgroundAppId.trim() : undefined
    const agentId = typeof body?.agentId === 'string' ? body.agentId.trim() : undefined

    const resolved = await resolveServerElevenLabsCredentials({
      projectId,
      playgroundAppId,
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
      console.warn('ElevenLabs signed-url fallback:', response.status, data?.detail?.message || data?.message || 'unknown')
      // Allow public agents to fall back gracefully even if a stale key failed
      return NextResponse.json(
        {
          signedUrl: null,
          publicMode: true,
        },
        { status: 200 }
      )
    }

    return NextResponse.json({
      signedUrl: typeof data?.signed_url === 'string' ? data.signed_url : null,
    })
  } catch (error) {
    console.error('ElevenLabs signed-url error:', error)
    return NextResponse.json(
      { error: 'Failed to initialize voice session' },
      { status: 500 }
    )
  }
}
