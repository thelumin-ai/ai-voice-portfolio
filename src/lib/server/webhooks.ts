import crypto from 'node:crypto'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { safeFetchPublicHttps } from '@/lib/server/safeFetch'
import type { Webhook } from '@/app/admin/(protected)/webhooks/actions'

function signWebhookPayload(body: string): Record<string, string> {
  const secret = process.env.WEBHOOK_SIGNING_SECRET?.trim()
  if (!secret) return {}
  const signature = crypto.createHmac('sha256', secret).update(body).digest('hex')
  return { 'X-Webhook-Signature': `sha256=${signature}` }
}

/**
 * Server-only helper to dispatch outbound webhooks for lead/estimate events.
 * Enforces HTTPS + public DNS validation, blocks redirects, and applies a strict
 * 5-second timeout per webhook so slow endpoints never stall public API responses.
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

    const webhooks = data.setting_value as Webhook[]
    const activeWebhooks = webhooks
      .filter((w) => w.is_active && (w.event === 'all' || w.event === event))
      .slice(0, 10)

    if (activeWebhooks.length === 0) return

    const body = JSON.stringify({
      event,
      timestamp: new Date().toISOString(),
      data: payload,
    })

    const promises = activeWebhooks.map(async (webhook) => {
      try {
        const { response } = await safeFetchPublicHttps(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'AI-Voice-Portfolio-Webhook-Manager',
            ...signWebhookPayload(body),
          },
          body,
          timeoutMs: 5000,
          maxBytes: 64_000,
          allowRedirects: false,
        })
        if (!response.ok) {
          console.warn(`Webhook ${webhook.name} returned status ${response.status}`)
        }
      } catch (err) {
        console.error(
          `Failed to fire webhook ${webhook.name}:`,
          err instanceof Error ? err.message : 'Unknown error'
        )
      }
    })

    await Promise.allSettled(promises)
  } catch (error) {
    console.error('Error in fireWebhooks:', error)
  }
}
