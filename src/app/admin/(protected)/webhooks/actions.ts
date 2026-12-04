'use server'

import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/admin'
import { assertSafePublicHttpsUrl, safeFetchPublicHttps } from '@/lib/server/safeFetch'

export interface Webhook {
  id: string
  name: string
  url: string
  event: 'all' | 'lead_created' | 'estimate_requested'
  is_active: boolean
  created_at: string
}

const webhookItemSchema = z.object({
  id: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1, 'Webhook name is required').max(120),
  url: z.string().trim().min(1, 'Webhook URL is required').max(2048),
  event: z.enum(['all', 'lead_created', 'estimate_requested']),
  is_active: z.boolean(),
  created_at: z.string().trim().max(64),
})

const webhooksListSchema = z
  .array(webhookItemSchema)
  .max(10, 'Maximum of 10 webhooks allowed')

export async function getAdminWebhooks(): Promise<{ data: Webhook[]; error?: string }> {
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

    return {
      data: Array.isArray(data?.setting_value) ? (data.setting_value as Webhook[]) : [],
    }
  } catch (error) {
    console.error('Error in getAdminWebhooks:', error)
    return {
      data: [],
      error: 'Failed to fetch webhooks',
    }
  }
}

export async function getWebhooks(): Promise<Webhook[]> {
  const { data } = await getAdminWebhooks()
  return data
}

export async function saveWebhooks(webhooks: Webhook[]) {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { error: 'Unauthorized' }
    }

    const parsed = webhooksListSchema.safeParse(webhooks)
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || 'Invalid webhooks list' }
    }

    const validatedWebhooks: Webhook[] = []
    for (const wh of parsed.data) {
      const check = await assertSafePublicHttpsUrl(wh.url)
      if (!check.ok) {
        return { error: `Invalid URL for "${wh.name}": ${check.error}` }
      }
      validatedWebhooks.push({ ...wh, url: check.url })
    }

    const { error } = await auth.supabase
      .from('site_settings')
      .upsert(
        {
          setting_key: 'webhooks',
          setting_value: validatedWebhooks,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'setting_key' }
      )

    if (error) {
      console.error('Error saving webhooks:', error)
      return { error: 'Failed to save webhooks' }
    }

    revalidatePath('/admin/webhooks')
    return { success: true }
  } catch (error) {
    console.error('Error in saveWebhooks:', error)
    return { error: 'An unexpected error occurred while saving webhooks' }
  }
}

export async function testWebhook(url: string, event: string) {
  try {
    const auth = await requireAdmin()
    if (auth.error) {
      return { success: false, error: 'Unauthorized' }
    }

    const body = JSON.stringify({
      event,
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

    const secret = process.env.WEBHOOK_SIGNING_SECRET?.trim()
    const signatureHeader: Record<string, string> = secret
      ? {
          'X-Webhook-Signature': `sha256=${crypto
            .createHmac('sha256', secret)
            .update(body)
            .digest('hex')}`,
        }
      : {}

    const { response } = await safeFetchPublicHttps(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'AI-Voice-Portfolio-Webhook-Manager',
        ...signatureHeader,
      },
      body,
      timeoutMs: 5000,
      maxBytes: 64_000,
      allowRedirects: false,
    })

    if (response.ok) {
      return { success: true, status: response.status, statusText: response.statusText }
    }
    return { success: false, status: response.status, statusText: response.statusText }
  } catch (error) {
    console.error('Webhook test error:', error)
    return {
      success: false,
      error:
        error instanceof Error &&
        (error.message.includes('https://') ||
          error.message.includes('private') ||
          error.message.includes('Local') ||
          error.message.includes('Redirects'))
          ? error.message
          : 'Connection failed or timed out',
    }
  }
}
