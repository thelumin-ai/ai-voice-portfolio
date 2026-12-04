import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createPublicClient } from '@/lib/supabase/public'
import { parseVoiceAgentInput } from '@/lib/voiceAgentUrl'

let warnedMissingServiceRole = false

/**
 * Server-only Supabase client that uses SUPABASE_SERVICE_ROLE_KEY when available
 * and falls back to the public client. Never import this file in client components.
 */
export function createServerSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (url && serviceKey) {
    return createSupabaseClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }

  if (process.env.NODE_ENV === 'production' && !warnedMissingServiceRole) {
    warnedMissingServiceRole = true
    console.warn(
      '[security] SUPABASE_SERVICE_ROLE_KEY is not set in production. Falling back to anon Supabase client; secret site_settings, leads inserts, and server-side voice credentials require SUPABASE_SERVICE_ROLE_KEY once RLS hardening v2 is applied.'
    )
  }

  return createPublicClient()
}

export interface ServerApiKeys {
  openai_api_key: string
  anthropic_api_key: string
  gemini_api_key: string
  openrouter_api_key: string
  vapi_public_key: string
  retell_api_key: string
  elevenlabs_api_key: string
}

/**
 * Server-only loader for AI & Voice platform API keys. Checks environment variables first
 * and falls back to site_settings rows stored in Supabase.
 */
export async function getServerApiKeys(): Promise<ServerApiKeys> {
  const keys: ServerApiKeys = {
    openai_api_key: process.env.OPENAI_API_KEY || '',
    anthropic_api_key: process.env.ANTHROPIC_API_KEY || '',
    gemini_api_key: process.env.GEMINI_API_KEY || '',
    openrouter_api_key: process.env.OPENROUTER_API_KEY || '',
    vapi_public_key: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY || '',
    retell_api_key: process.env.RETELL_API_KEY || '',
    elevenlabs_api_key: process.env.ELEVENLABS_API_KEY || '',
  }

  try {
    const supabase = createServerSupabaseAdminClient()
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', [
        'openai_api_key',
        'anthropic_api_key',
        'gemini_api_key',
        'openrouter_api_key',
        'vapi_public_key',
        'retell_api_key',
        'elevenlabs_api_key',
      ])

    if (!error && data) {
      for (const row of data) {
        const val = row.setting_value ? String(row.setting_value).trim() : ''
        if (!val) continue
        if (row.setting_key === 'openai_api_key' && !keys.openai_api_key) {
          keys.openai_api_key = val
        }
        if (row.setting_key === 'anthropic_api_key' && !keys.anthropic_api_key) {
          keys.anthropic_api_key = val
        }
        if (row.setting_key === 'gemini_api_key' && !keys.gemini_api_key) {
          keys.gemini_api_key = val
        }
        if (row.setting_key === 'openrouter_api_key' && !keys.openrouter_api_key) {
          keys.openrouter_api_key = val
        }
        if (row.setting_key === 'vapi_public_key' && !keys.vapi_public_key) {
          keys.vapi_public_key = val
        }
        if (row.setting_key === 'retell_api_key' && !keys.retell_api_key) {
          keys.retell_api_key = val
        }
        if (row.setting_key === 'elevenlabs_api_key' && !keys.elevenlabs_api_key) {
          keys.elevenlabs_api_key = val
        }
      }
    }
  } catch (err) {
    console.error('Error reading server API keys:', err)
  }

  return keys
}

export function extractRetellAgentId(input: string): string {
  const trimmed = (input || '').trim()
  if (!trimmed) return ''
  const parsed = parseVoiceAgentInput(trimmed, 'retell')
  return parsed.agentId || ''
}

export function extractElevenLabsAgentId(input: string): string {
  const trimmed = (input || '').trim()
  if (!trimmed) return ''
  const parsed = parseVoiceAgentInput(trimmed, 'elevenlabs')
  return parsed.agentId || ''
}

/**
 * Server-only lookup for Retell web call creation.
 * Resolves the secret Retell API key (from project, env RETELL_API_KEY, or site_settings)
 * and verifies the requested agentId belongs to a published portfolio project,
 * published playground app, or configured env allowlist.
 */
export async function resolveServerRetellCredentials(params: {
  projectId?: string
  playgroundAppId?: string
  agentId?: string
}): Promise<{ agentId: string; apiKey: string } | { error: string; status: number }> {
  const serverKeys = await getServerApiKeys()
  const fallbackRetellKey = serverKeys.retell_api_key
  const supabase = createServerSupabaseAdminClient()

  // 1. Lookup by published portfolio projectId
  if (params.projectId) {
    const { data: project, error } = await supabase
      .from('portfolio_projects')
      .select('media_url, api_key, voice_platform, status')
      .eq('id', params.projectId)
      .eq('status', 'published')
      .maybeSingle()

    if (error || !project) {
      return { error: 'Published voice project not found', status: 404 }
    }

    const resolvedAgentId = extractRetellAgentId(project.media_url || '')
    const resolvedKey = (project.api_key || '').trim() || fallbackRetellKey

    if (!resolvedAgentId) {
      return { error: 'Project has no configured Retell agent ID', status: 400 }
    }
    if (!resolvedKey) {
      return {
        error: 'Retell API key is not configured. Add it in Admin → Settings → Voice AI Platform Keys.',
        status: 500,
      }
    }

    return { agentId: resolvedAgentId, apiKey: resolvedKey }
  }

  // 2. Lookup by published playgroundAppId
  if (params.playgroundAppId) {
    const { data: app, error } = await supabase
      .from('playground_apps')
      .select('embed_url, status')
      .eq('id', params.playgroundAppId)
      .eq('status', 'published')
      .maybeSingle()

    if (error || !app) {
      return { error: 'Published playground voice agent not found', status: 404 }
    }

    const resolvedAgentId = extractRetellAgentId(app.embed_url || '')
    if (!resolvedAgentId) {
      return { error: 'Playground app has no configured Retell agent ID', status: 400 }
    }
    if (!fallbackRetellKey) {
      return {
        error: 'Retell API key is not configured. Add it in Admin → Settings → Voice AI Platform Keys.',
        status: 500,
      }
    }

    return { agentId: resolvedAgentId, apiKey: fallbackRetellKey }
  }

  // 3. Fallback: verify agentId matches env allowlist, published portfolio project, or published playground app
  if (!params.agentId || typeof params.agentId !== 'string') {
    return { error: 'Missing projectId, playgroundAppId, or agentId', status: 400 }
  }

  const requestedAgentId = extractRetellAgentId(params.agentId)
  if (!requestedAgentId) {
    return { error: 'Invalid Retell agent ID', status: 400 }
  }

  const allowedEnvAgents = (process.env.RETELL_ALLOWED_AGENT_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  if (allowedEnvAgents.includes(requestedAgentId)) {
    if (!fallbackRetellKey) {
      return {
        error: 'Retell API key is not configured. Add it in Admin → Settings → Voice AI Platform Keys.',
        status: 500,
      }
    }
    return { agentId: requestedAgentId, apiKey: fallbackRetellKey }
  }

  const [{ data: projects }, { data: apps }] = await Promise.all([
    supabase
      .from('portfolio_projects')
      .select('media_url, api_key, voice_platform')
      .eq('status', 'published'),
    supabase
      .from('playground_apps')
      .select('embed_url')
      .eq('status', 'published'),
  ])

  const matchedProject = projects?.find(
    (p) => extractRetellAgentId(p.media_url || '') === requestedAgentId
  )
  if (matchedProject) {
    const resolvedKey = (matchedProject.api_key || '').trim() || fallbackRetellKey
    if (!resolvedKey) {
      return {
        error: 'Retell API key is not configured. Add it in Admin → Settings → Voice AI Platform Keys.',
        status: 500,
      }
    }
    return { agentId: requestedAgentId, apiKey: resolvedKey }
  }

  const matchedApp = apps?.find(
    (a) => extractRetellAgentId(a.embed_url || '') === requestedAgentId
  )
  if (matchedApp) {
    if (!fallbackRetellKey) {
      return {
        error: 'Retell API key is not configured. Add it in Admin → Settings → Voice AI Platform Keys.',
        status: 500,
      }
    }
    return { agentId: requestedAgentId, apiKey: fallbackRetellKey }
  }

  return { error: 'Unauthorized or unknown Retell agent ID', status: 403 }
}

/**
 * Server-only verification for ElevenLabs signed URL generation.
 * Ensures the ElevenLabs API key can only mint signed URLs for published
 * playground apps, portfolio projects, or env-allowlisted agents.
 */
export async function resolveServerElevenLabsCredentials(params: {
  projectId?: string
  playgroundAppId?: string
  agentId?: string
}): Promise<
  | { agentId: string; apiKey: string }
  | { agentId: string; publicOnly: true }
  | { error: string; status: number }
> {
  const serverKeys = await getServerApiKeys()
  const fallbackKey = serverKeys.elevenlabs_api_key
  const supabase = createServerSupabaseAdminClient()

  let resolvedAgentId = ''
  let projectKey = ''

  if (params.projectId) {
    const { data: project } = await supabase
      .from('portfolio_projects')
      .select('media_url, api_key, status')
      .eq('id', params.projectId)
      .eq('status', 'published')
      .maybeSingle()

    if (!project) {
      return { error: 'Published voice project not found', status: 404 }
    }
    resolvedAgentId = extractElevenLabsAgentId(project.media_url || '')
    projectKey = (project.api_key || '').trim()
  } else if (params.playgroundAppId) {
    const { data: app } = await supabase
      .from('playground_apps')
      .select('embed_url, status')
      .eq('id', params.playgroundAppId)
      .eq('status', 'published')
      .maybeSingle()

    if (!app) {
      return { error: 'Published playground app not found', status: 404 }
    }
    resolvedAgentId = extractElevenLabsAgentId(app.embed_url || '')
  } else if (params.agentId) {
    const candidate = extractElevenLabsAgentId(params.agentId)
    if (!candidate) {
      return { error: 'Invalid ElevenLabs agent ID', status: 400 }
    }

    const allowlist = (process.env.ELEVENLABS_ALLOWED_AGENT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (allowlist.includes(candidate)) {
      resolvedAgentId = candidate
    } else {
      const [{ data: projects }, { data: apps }] = await Promise.all([
        supabase
          .from('portfolio_projects')
          .select('media_url, api_key')
          .eq('status', 'published'),
        supabase
          .from('playground_apps')
          .select('embed_url')
          .eq('status', 'published'),
      ])
      const matchedProject = projects?.find(
        (p) => extractElevenLabsAgentId(p.media_url || '') === candidate
      )
      const matchedApp = apps?.find(
        (a) => extractElevenLabsAgentId(a.embed_url || '') === candidate
      )
      if (!matchedProject && !matchedApp) {
        return { error: 'Unauthorized or unknown ElevenLabs agent ID', status: 403 }
      }
      resolvedAgentId = candidate
      projectKey = (matchedProject?.api_key || '').trim()
    }
  } else {
    return { error: 'Missing agentId', status: 400 }
  }

  if (!resolvedAgentId) {
    return { error: 'No ElevenLabs agent ID configured', status: 400 }
  }

  const finalKey = projectKey || fallbackKey
  if (!finalKey) {
    return { agentId: resolvedAgentId, publicOnly: true }
  }

  return { agentId: resolvedAgentId, apiKey: finalKey }
}
