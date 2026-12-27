'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/admin'
import { assertSafePublicHttpsUrl } from '@/lib/server/safeFetch'
import { encryptSecret } from '@/lib/server/crypto'
import { deliverWebhookOnceOrRetry } from '@/lib/server/webhooks'
import { checkRateLimitAsync } from '@/lib/server/rateLimit'
import { recordAdminAuditLog } from '@/lib/server/logger'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  isMissingColumnError,
} from '@/lib/server/adminMutations'
import type { WebhookConfig, WebhookDeliveryRecord } from '@/lib/types'

export type Webhook = WebhookConfig

const webhookItemSchema = z.object({
  id: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1, 'Webhook name is required').max(120),
  url: z.string().trim().min(1, 'Webhook URL is required').max(2048),
  event: z.enum(['all', 'lead_created', 'estimate_requested']),
  is_active: z.boolean(),
  secret: z.string().trim().max(256).optional(),
  has_secret: z.boolean().optional(),
  created_at: z.string().trim().max(64),
})

const webhooksListSchema = z
  .array(webhookItemSchema)
  .max(10, 'Maximum of 10 webhooks allowed')

function redactWebhookForClient(wh: WebhookConfig): WebhookConfig {
  const hasSecret = Boolean((wh.secret || '').trim())
  return {
    id: wh.id,
    name: wh.name,
    url: wh.url,
    event: wh.event,
    is_active: wh.is_active,
    secret: '',
    has_secret: hasSecret,
    created_at: wh.created_at,
  }
}

export async function getAdminWebhooks(): Promise<{ data: WebhookConfig[]; error?: string }> {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { data: [], error: 'Unauthorized' }
    }

    const { data, error } = await auth.supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', 'webhooks')
      .maybeSingle()

    if (error) {
      console.error('Error fetching webhooks:', error)
      return { data: [], error: 'Failed to fetch webhooks' }
    }

    const raw = Array.isArray(data?.setting_value) ? (data.setting_value as WebhookConfig[]) : []
    return { data: raw.map(redactWebhookForClient) }
  } catch (error) {
    console.error('Error in getAdminWebhooks:', error)
    return { data: [], error: 'Failed to fetch webhooks' }
  }
}

export async function getWebhookDeliveries(
  limit = 30
): Promise<{ data: WebhookDeliveryRecord[]; error?: string }> {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { data: [], error: 'Unauthorized' }
    }

    const { data, error } = await auth.supabase
      .from('webhook_deliveries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(Math.min(Math.max(limit, 1), 100))

    if (error) {
      // Gracefully return empty if table hasn't been migrated yet
      if (/relation .* does not exist/i.test(error.message || '')) {
        return { data: [] }
      }
      return { data: [], error: 'Failed to fetch webhook delivery logs' }
    }

    return { data: (data || []) as WebhookDeliveryRecord[] }
  } catch {
    return { data: [] }
  }
}

export async function saveWebhooks(webhooks: WebhookConfig[]) {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { error: 'Unauthorized' }
    }

    const parsed = webhooksListSchema.safeParse(webhooks)
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || 'Invalid webhooks list' }
    }

    // Preserve existing encrypted per-webhook secrets when not rotated
    const { data: existingRow } = await auth.supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', 'webhooks')
      .maybeSingle()

    const existingMap = new Map<string, WebhookConfig>()
    if (Array.isArray(existingRow?.setting_value)) {
      for (const item of existingRow.setting_value as WebhookConfig[]) {
        if (item?.id) existingMap.set(item.id, item)
      }
    }

    const validatedWebhooks: WebhookConfig[] = []
    for (const wh of parsed.data) {
      const check = await assertSafePublicHttpsUrl(wh.url)
      if (!check.ok) {
        return { error: `Invalid URL for "${wh.name}": ${check.error}` }
      }

      const prevSecret = existingMap.get(wh.id)?.secret || ''
      const nextRawSecret = (wh.secret || '').trim()
      const storedSecret = nextRawSecret
        ? encryptSecret(nextRawSecret)
        : wh.has_secret === false
          ? ''
          : prevSecret

      validatedWebhooks.push({
        id: wh.id,
        name: wh.name,
        url: check.url,
        event: wh.event,
        is_active: wh.is_active,
        ...(storedSecret ? { secret: storedSecret } : {}),
        created_at: wh.created_at,
      })
    }

    let upsertRes = await auth.supabase
      .from('site_settings')
      .upsert(
        {
          setting_key: 'webhooks',
          setting_value: validatedWebhooks,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'setting_key' }
      )
      .select('setting_key')

    if (upsertRes.error && isMissingColumnError(upsertRes.error.message, 'updated_at')) {
      upsertRes = await auth.supabase
        .from('site_settings')
        .upsert(
          {
            setting_key: 'webhooks',
            setting_value: validatedWebhooks,
          },
          { onConflict: 'setting_key' }
        )
        .select('setting_key')
    }

    if (upsertRes.error) {
      console.error('Error saving webhooks:', upsertRes.error)
      return { error: formatMutationError('Failed to save webhooks', upsertRes.error) }
    }

    if (!upsertRes.data || upsertRes.data.length === 0) {
      return { error: buildNoRowsAffectedError('Saving webhooks') }
    }

    await recordAdminAuditLog({
      actorId: auth.user?.id,
      actorEmail: auth.user?.email,
      action: 'webhooks.save',
      resourceType: 'site_settings',
      resourceId: 'webhooks',
      metadata: { count: validatedWebhooks.length },
    })

    revalidatePath('/admin/webhooks')
    return { success: true }
  } catch (error) {
    console.error('Error in saveWebhooks:', error)
    return { error: 'An unexpected error occurred while saving webhooks' }
  }
}

const testWebhookSchema = z.object({
  url: z.string().trim().min(1).max(2048),
  event: z.enum(['all', 'lead_created', 'estimate_requested']),
  webhookId: z.string().trim().max(120).optional(),
  name: z.string().trim().max(120).optional(),
})

export async function testWebhook(
  url: string,
  event: string,
  webhookId?: string,
  name?: string
) {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { success: false, error: 'Unauthorized' }
    }

    const rl = await checkRateLimitAsync(`webhook-test:${auth.user?.id || 'admin'}`, 10, 60_000)
    if (!rl.allowed) {
      return { success: false, error: 'Too many test deliveries. Please wait a minute.' }
    }

    const parsed = testWebhookSchema.safeParse({ url, event, webhookId, name })
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Invalid test parameters' }
    }

    let webhookSecret: string | undefined
    if (parsed.data.webhookId) {
      const { data: row } = await auth.supabase
        .from('site_settings')
        .select('setting_value')
        .eq('setting_key', 'webhooks')
        .maybeSingle()
      if (Array.isArray(row?.setting_value)) {
        const match = (row.setting_value as WebhookConfig[]).find(
          (w) => w.id === parsed.data.webhookId
        )
        webhookSecret = match?.secret
      }
    }

    const body = JSON.stringify({
      event: parsed.data.event,
      timestamp: new Date().toISOString(),
      test: true,
      message: 'This is a test event from your AI Voice & Automation Portfolio Webhook Manager.',
      data: {
        name: 'John Doe',
        email: 'test@example.com',
        phone: '+1234567890',
        company: 'AI Automations Inc',
        message: 'I want to automate my leads flow using Retell/Vapi and n8n.',
        source: 'Webhook Test Button',
      },
    })

    const result = await deliverWebhookOnceOrRetry(
      {
        id: parsed.data.webhookId || 'manual-test',
        name: parsed.data.name || 'Test Webhook',
        url: parsed.data.url,
        event: parsed.data.event,
        is_active: true,
        secret: webhookSecret,
        created_at: new Date().toISOString(),
      },
      parsed.data.event,
      body,
      1 // single attempt for interactive test button
    )

    revalidatePath('/admin/webhooks')

    if (result.ok) {
      return { success: true, status: result.statusCode || 200, statusText: 'OK' }
    }
    return {
      success: false,
      status: result.statusCode || undefined,
      error: result.error || 'Connection failed or timed out',
    }
  } catch (error) {
    console.error('Webhook test error:', error)
    return { success: false, error: 'Connection failed or timed out' }
  }
}
