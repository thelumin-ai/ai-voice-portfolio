import crypto from 'node:crypto'
import { decryptSecret } from './crypto.ts'

export function buildWebhookSignatureHeaders(
  body: string,
  webhookSecret?: string | null,
  deliveryId?: string
): Record<string, string> {
  const id = deliveryId || crypto.randomUUID()
  const timestamp = String(Math.floor(Date.now() / 1000))
  const headers: Record<string, string> = {
    'X-Webhook-Id': id,
    'X-Webhook-Timestamp': timestamp,
  }

  const secret =
    (webhookSecret ? decryptSecret(webhookSecret) : '') ||
    process.env.WEBHOOK_SIGNING_SECRET?.trim() ||
    ''

  if (secret) {
    // Sign timestamp + body to prevent replay attacks
    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${body}`)
      .digest('hex')
    headers['X-Webhook-Signature'] = `t=${timestamp},v1=${signature}`
  }

  return headers
}
