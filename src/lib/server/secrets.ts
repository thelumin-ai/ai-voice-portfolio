import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createPublicClient } from '@/lib/supabase/public'
import { parseVoiceAgentInput } from '@/lib/voiceAgentUrl'
import { decryptSecret } from '@/lib/server/crypto'

let warnedMissingServiceRole = false

const KEYS_CACHE_TTL_MS = 30_000
let cachedKeys: { value: ServerApiKeys; expiresAt: number } | null = null

export function invalidateServerApiKeysCache(): void {
  cachedKeys = null
}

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
      '[security] SUPABASE_SERVICE_ROLE_KEY is not set in production. Falling back to anon Supabase client; secret site_settings, leads inserts, and server-side voice credentials require SUPABASE_SERVICE_ROLE_KEY once RLS hardening is applied.'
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
 * Server-only loader for AI & Voice platform API keys.
 * Checks environment variables first, caches merged DB fallbacks for 30s,
 * and transparently decrypts AES-256-GCM stored secrets.
 */
export async function getServerApiKeys(): Promise<ServerApiKeys> {
  const envKeys: ServerApiKeys = {
    openai_api_key: (process.env.OPENAI_API_KEY || '').trim(),
    anthropic_api_key: (process.env.ANTHROPIC_API_KEY || '').trim(),
    gemini_api_key: (process.env.GEMINI_API_KEY || '').trim(),
    openrouter_api_key: (process.env.OPENROUTER_API_KEY || '').trim(),
    vapi_public_key: (process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY || '').trim(),
    retell_api_key: (process.env.RETELL_API_KEY || '').trim(),
    elevenlabs_api_key: (process.env.ELEVENLABS_API_KEY || '').trim(),
  }

  // Skip Supabase round-trip entirely when all keys are already provided via env
  const missingKeys = (Object.keys(envKeys) as Array<keyof ServerApiKeys>).filter(
    (k) => !envKeys[k]
  )
  if (missingKeys.length === 0) {
    return envKeys
  }

  const now = Date.now()
  if (cachedKeys && cachedKeys.expiresAt > now) {
    return { ...cachedKeys.value }
  }

  const keys: ServerApiKeys = { ...envKeys }

  try {
    const supabase = createServerSupabaseAdminClient()
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value')
      .in('setting_key', missingKeys)

    if (!error && data) {
      for (const row of data) {
        const rawVal = row.setting_value ? String(row.setting_value).trim() : ''
        if (!rawVal) continue
        const keyName = row.setting_key as keyof ServerApiKeys
        const val = keyName === 'vapi_public_key' ? rawVal : decryptSecret(rawVal)
        if (!val) continue
        if (keyName in keys && !keys[keyName]) {
          keys[keyName] = val
        }
      }
      cachedKeys = { value: { ...keys }, expiresAt: now + KEYS_CACHE_TTL_MS }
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
 * published playground app, published use case, or configured env allowlist.
 */
export async function resolveServerRetellCredentials(params: {
  projectId?: string
  playgroundAppId?: string
  useCaseId?: string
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
    const resolvedKey = decryptSecret(project.api_key) || fallbackRetellKey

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

  // 2b. Lookup by published useCaseId
  if (params.useCaseId) {
    const { data: uc, error } = await supabase
      .from('use_cases')
      .select('voice_agent_url, status')
      .eq('id', params.useCaseId)
      .eq('status', 'published')
      .maybeSingle()

    if (error || !uc) {
      return { error: 'Published use case voice agent not found', status: 404 }
    }

    const resolvedAgentId = extractRetellAgentId(uc.voice_agent_url || '')
    if (!resolvedAgentId) {
      return { error: 'Use case has no configured Retell agent ID', status: 400 }
    }
    if (!fallbackRetellKey) {
      return {
        error: 'Retell API key is not configured. Add it in Admin → Settings → Voice AI Platform Keys.',
        status: 500,
      }
    }

    return { agentId: resolvedAgentId, apiKey: fallbackRetellKey }
  }

  // 3. Fallback: verify agentId matches env allowlist, published portfolio project, playground app, or use case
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

  const [{ data: projects }, { data: apps }, { data: useCases }] = await Promise.all([
    supabase
      .from('portfolio_projects')
      .select('media_url, api_key, voice_platform')
      .eq('status', 'published'),
    supabase
      .from('playground_apps')
      .select('embed_url')
      .eq('status', 'published'),
    supabase
      .from('use_cases')
      .select('voice_agent_url')
      .eq('status', 'published')
      .then((res) => (res.error ? { data: [] as Array<{ voice_agent_url?: string | null }> } : res)),
  ])

  const matchedProject = projects?.find(
    (p) => extractRetellAgentId(p.media_url || '') === requestedAgentId
  )
  if (matchedProject) {
    const resolvedKey = decryptSecret(matchedProject.api_key) || fallbackRetellKey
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
  const matchedUseCase = useCases?.find(
    (u) => extractRetellAgentId(u.voice_agent_url || '') === requestedAgentId
  )
  if (matchedApp || matchedUseCase) {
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
 */
export async function resolveServerElevenLabsCredentials(params: {
  projectId?: string
  playgroundAppId?: string
  useCaseId?: string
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
    projectKey = decryptSecret(project.api_key)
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
  } else if (params.useCaseId) {
    const { data: uc } = await supabase
      .from('use_cases')
      .select('voice_agent_url, status')
      .eq('id', params.useCaseId)
      .eq('status', 'published')
      .maybeSingle()

    if (!uc) {
      return { error: 'Published use case voice agent not found', status: 404 }
    }
    resolvedAgentId = extractElevenLabsAgentId(uc.voice_agent_url || '')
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
      const [{ data: projects }, { data: apps }, { data: useCases }] = await Promise.all([
        supabase
          .from('portfolio_projects')
          .select('media_url, api_key')
          .eq('status', 'published'),
        supabase
          .from('playground_apps')
          .select('embed_url')
          .eq('status', 'published'),
        supabase
          .from('use_cases')
          .select('voice_agent_url')
          .eq('status', 'published')
          .then((res) => (res.error ? { data: [] as Array<{ voice_agent_url?: string | null }> } : res)),
      ])
      const matchedProject = projects?.find(
        (p) => extractElevenLabsAgentId(p.media_url || '') === candidate
      )
      const matchedApp = apps?.find(
        (a) => extractElevenLabsAgentId(a.embed_url || '') === candidate
      )
      const matchedUseCase = useCases?.find(
        (u) => extractElevenLabsAgentId(u.voice_agent_url || '') === candidate
      )
      if (!matchedProject && !matchedApp && !matchedUseCase) {
        return { error: 'Unauthorized or unknown ElevenLabs agent ID', status: 403 }
      }
      resolvedAgentId = candidate
      projectKey = decryptSecret(matchedProject?.api_key)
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
