import crypto from 'node:crypto'

export type LogLevel = 'info' | 'warn' | 'error'

export function createRequestId(): string {
  return crypto.randomUUID()
}

/**
 * Structured JSON logger for server routes, actions, and background jobs.
 * Never logs raw secrets or tokens.
 */
export function logEvent(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    ...meta,
  }
  const line = JSON.stringify(payload)
  if (level === 'error') {
    console.error(line)
  } else if (level === 'warn') {
    console.warn(line)
  } else {
    console.info(line)
  }
}

/**
 * Best-effort audit log writer into `admin_audit_logs`.
 * Fails silently if the optional migration table hasn't been created yet.
 */
export async function recordAdminAuditLog(params: {
  actorEmail?: string | null
  actorId?: string | null
  action: string
  resourceType: string
  resourceId?: string | null
  metadata?: Record<string, unknown>
}): Promise<void> {
  try {
    const { createServerSupabaseAdminClient } = await import('@/lib/server/secrets')
    const supabase = createServerSupabaseAdminClient()
    await supabase.from('admin_audit_logs').insert([
      {
        actor_id: params.actorId || null,
        actor_email: params.actorEmail || null,
        action: params.action,
        resource_type: params.resourceType,
        resource_id: params.resourceId || null,
        metadata: params.metadata || {},
      },
    ])
  } catch {
    // Non-blocking: table may not be provisioned yet
  }
}
