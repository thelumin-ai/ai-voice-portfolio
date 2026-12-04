interface RateLimitEntry {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitEntry>()

const ATOMIC_INCR_SCRIPT = `
local current = redis.call('INCR', KEYS[1])
local pttl = redis.call('PTTL', KEYS[1])
if current == 1 or pttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  pttl = tonumber(ARGV[1])
end
return {current, pttl}
`

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

export function getClientIp(request: Request): string {
  // Prefer Vercel's trusted non-spoofable header in production
  const vercelForwarded = request.headers.get('x-vercel-forwarded-for')
  if (vercelForwarded) {
    return vercelForwarded.split(',')[0].trim()
  }
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown'
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()

  // Periodically prune expired entries to prevent unbounded memory growth
  if (store.size > 2000) {
    for (const [k, v] of store.entries()) {
      if (v.resetAt <= now) store.delete(k)
    }
  }

  const existing = store.get(key)
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: Math.ceil(windowMs / 1000) }
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }

  existing.count += 1
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
  }
}

export async function checkRateLimitAsync(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim()
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim()

  if (!redisUrl || !redisToken) {
    return checkRateLimit(key, limit, windowMs)
  }

  try {
    const baseUrl = redisUrl.replace(/\/+$/, '')
    const namespacedKey = `rl:${key}`
    // Atomic single-roundtrip EVAL guarantees INCR + PEXPIRE never leave orphan keys without TTL
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['EVAL', ATOMIC_INCR_SCRIPT, '1', namespacedKey, String(windowMs)]),
      signal: AbortSignal.timeout(2000),
    })

    if (!response.ok) {
      return checkRateLimit(key, limit, windowMs)
    }

    const payload = (await response.json()) as { result?: unknown }
    const tuple = Array.isArray(payload?.result) ? payload.result : []
    const count = Number(tuple[0])
    const pttl = Number(tuple[1])

    if (!Number.isFinite(count)) {
      return checkRateLimit(key, limit, windowMs)
    }

    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((Number.isFinite(pttl) && pttl > 0 ? pttl : windowMs) / 1000)
    )
    if (count > limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds,
    }
  } catch {
    return checkRateLimit(key, limit, windowMs)
  }
}
