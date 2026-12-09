import crypto from 'node:crypto'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { safeFetchPublicHttps } from '@/lib/server/safeFetch'
import { logEvent } from '@/lib/server/logger'
import { buildWebhookSignatureHeaders } from '@/lib/server/webhookSignature'
import type { WebhookConfig } from '@/lib/types'

export { buildWebhookSignatureHeaders } from '@/lib/server/webhookSignature'

const MAX_ATTEMPTS = 3
const BASE_RETRY_DELAY_MS = 400

async function logDelivery(entry: {
  webhook_id: string
  webhook_name: string
  event: string
  target_url: string
  status_code: number | null
  ok: boolean
  attempts: number
  duration_ms: number
  error_message: string | null
}): Promise<void> {
  try {
    const supabase = createServerSupabaseAdminClient()
    await supabase.from('webhook_deliveries').insert([entry])
  } catch {
    // Table may not exist yet prior to running master migration
  }
}

export async function deliverWebhookOnceOrRetry(
  webhook: WebhookConfig,
  event: string,
  body: string,
  maxAttempts = MAX_ATTEMPTS
): Promise<{ ok: boolean; statusCode: number | null; attempts: number; durationMs: number; error?: string }> {
  const deliveryId = crypto.randomUUID()
  const startedAt = Date.now()
  let lastStatus: number | null = null
  let lastError: string | undefined

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const { response } = await safeFetchPublicHttps(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'AI-Voice-Portfolio-Webhook-Manager/2.0',
          ...buildWebhookSignatureHeaders(body, webhook.secret, deliveryId),
        },
        body,
        timeoutMs: 5000,
        maxBytes: 64_000,
        allowRedirects: false,
      })

      lastStatus = response.status
      if (response.ok) {
        const durationMs = Date.now() - startedAt
        await logDelivery({
          webhook_id: webhook.id,
          webhook_name: webhook.name,
          event,
          target_url: webhook.url,
          status_code: response.status,
          ok: true,
          attempts: attempt,
          duration_ms: durationMs,
          error_message: null,
        })
        return { ok: true, statusCode: response.status, attempts: attempt, durationMs }
      }

      lastError = `HTTP ${response.status} ${response.statusText}`
      // Do not retry 4xx client errors (except 408 / 429)
      if (response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429) {
        break
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Unknown delivery error'
    }

    if (attempt < maxAttempts) {
      const delay = BASE_RETRY_DELAY_MS * Math.pow(2, attempt - 1)
      await new Promise((r) => setTimeout(r, delay))
    }
  }

  const durationMs = Date.now() - startedAt
  logEvent('warn', 'webhook.delivery_failed', {
    webhookId: webhook.id,
    webhookName: webhook.name,
    event,
    statusCode: lastStatus,
    attempts: maxAttempts,
    error: lastError,
  })

  await logDelivery({
    webhook_id: webhook.id,
    webhook_name: webhook.name,
    event,
    target_url: webhook.url,
    status_code: lastStatus,
    ok: false,
    attempts: maxAttempts,
    duration_ms: durationMs,
    error_message: lastError || 'Delivery failed',
  })

  return { ok: false, statusCode: lastStatus, attempts: maxAttempts, durationMs, error: lastError }
}

/**
 * Server-only helper to dispatch outbound webhooks for lead/estimate events
 * with SSRF protection, timestamped HMAC signing, exponential retries, and delivery logs.
 */
export async function fireWebhooks(
  event: 'lead_created' | 'estimate_requested',
  payload: Record<string, unknown>
) {
  try {
    const supabase = createServerSupabaseAdminClient()
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', 'webhooks')
      .maybeSingle()

    if (error || !data?.setting_value || !Array.isArray(data.setting_value)) {
      return
    }

    const webhooks = data.setting_value as WebhookConfig[]
    const activeWebhooks = webhooks
      .filter((w) => w.is_active && (w.event === 'all' || w.event === event))
      .slice(0, 10)

    if (activeWebhooks.length === 0) return

    const body = JSON.stringify({
      event,
      timestamp: new Date().toISOString(),
      data: payload,
    })

    await Promise.allSettled(
      activeWebhooks.map((webhook) => deliverWebhookOnceOrRetry(webhook, event, body))
    )
  } catch (error) {
    logEvent('error', 'webhook.dispatch_error', {
      event,
      error: error instanceof Error ? error.message : 'unknown',
    })
  }
}
