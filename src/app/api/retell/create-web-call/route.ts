import { NextResponse } from 'next/server'
import { checkRateLimitAsync, getClientIp } from '@/lib/server/rateLimit'
import { resolveServerRetellCredentials } from '@/lib/server/secrets'

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req)
    const rl = await checkRateLimitAsync(`retell:${ip}`, 10, 60_000)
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

    const resolved = await resolveServerRetellCredentials({
      projectId,
      playgroundAppId,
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
      console.error('Retell create-web-call failed:', response.status, data?.message || 'unknown')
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
    console.error('Retell create-web-call error:', error)
    return NextResponse.json(
      { error: 'Failed to initialize voice session' },
      { status: 500 }
    )
  }
}
