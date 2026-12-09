/**
 * Optional Cloudflare Turnstile bot verification.
 * Automatically enforces verification when TURNSTILE_SECRET_KEY is configured;
 * skips cleanly when unset so deployments without Turnstile keep working.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string
): Promise<{ ok: true; skipped?: boolean } | { ok: false; error: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!secret) {
    return { ok: true, skipped: true }
  }

  const trimmed = typeof token === 'string' ? token.trim() : ''
  if (!trimmed) {
    return { ok: false, error: 'Bot verification is required. Please complete the challenge and retry.' }
  }

  try {
    const formData = new URLSearchParams()
    formData.set('secret', secret)
    formData.set('response', trimmed)
    if (remoteIp && remoteIp !== 'unknown') {
      formData.set('remoteip', remoteIp)
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
      signal: AbortSignal.timeout(5000),
    })

    if (!res.ok) {
      return { ok: false, error: 'Unable to verify anti-bot challenge. Please try again.' }
    }

    const data = (await res.json().catch(() => null)) as { success?: boolean } | null
    if (!data?.success) {
      return { ok: false, error: 'Bot verification failed. Please refresh and try again.' }
    }

    return { ok: true }
  } catch {
    return { ok: false, error: 'Bot verification timed out. Please try again.' }
  }
}
