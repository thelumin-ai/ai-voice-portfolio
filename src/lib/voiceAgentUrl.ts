export type DetectedVoicePlatform =
  | 'elevenlabs'
  | 'vapi'
  | 'retell'
  | 'iframe'
  | 'none'

export type VoicePlatformHint = 'auto' | 'elevenlabs' | 'vapi' | 'retell' | 'iframe'

export interface ParsedVoiceAgent {
  platform: DetectedVoicePlatform
  agentId: string
  publicKey?: string
  rawUrl?: string
  isShareUrl?: boolean
  label: string
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const UUID_FIND_REGEX =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

function sanitizeAgentIdentifier(raw: string): string {
  return raw.trim().replace(/^['"]+|['"]+$/g, '')
}

/**
 * Infers a platform hint from category/title/platform strings when explicit hint isn't set.
 */
export function inferPlatformHintFromText(text?: string | null): VoicePlatformHint {
  const lower = (text || '').toLowerCase()
  if (lower.includes('elevenlabs') || lower.includes('11labs') || lower.includes('eleven labs')) {
    return 'elevenlabs'
  }
  if (lower.includes('retell')) {
    return 'retell'
  }
  if (lower.includes('vapi')) {
    return 'vapi'
  }
  return 'auto'
}

/**
 * Parses any pasted voice agent URL, embed snippet (<elevenlabs-convai>, <iframe>),
 * or raw agent/assistant ID into a structured configuration.
 */
export function parseVoiceAgentInput(
  rawInput?: string | null,
  hint: VoicePlatformHint = 'auto'
): ParsedVoiceAgent {
  const trimmed = (rawInput || '').trim()
  if (!trimmed) {
    return { platform: 'none', agentId: '', label: 'Not configured' }
  }

  // 1. <elevenlabs-convai agent-id="..."> HTML snippet
  if (trimmed.toLowerCase().includes('elevenlabs-convai')) {
    const match = trimmed.match(/agent-id\s*=\s*["']([^"']+)["']/i)
    const agentId = match?.[1]?.trim() || ''
    if (agentId) {
      return {
        platform: 'elevenlabs',
        agentId,
        rawUrl: `https://elevenlabs.io/app/talk-to?agent_id=${encodeURIComponent(agentId)}`,
        label: 'ElevenLabs Conversational AI',
      }
    }
  }

  // 2. <iframe src="https://..."> HTML snippet
  if (trimmed.toLowerCase().startsWith('<iframe')) {
    const srcMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i)
    if (srcMatch?.[1]) {
      return parseVoiceAgentInput(srcMatch[1], hint)
    }
  }

  // 3. Explicit scheme prefixes (elevenlabs:..., retell:..., vapi:...)
  const prefixMatch = trimmed.match(/^(elevenlabs|11labs|retell|vapi)\s*:\s*(.+)$/i)
  if (prefixMatch) {
    const scheme = prefixMatch[1].toLowerCase()
    const idPart = sanitizeAgentIdentifier(prefixMatch[2])
    if (scheme === 'elevenlabs' || scheme === '11labs') {
      return {
        platform: 'elevenlabs',
        agentId: idPart,
        rawUrl: `https://elevenlabs.io/app/talk-to?agent_id=${encodeURIComponent(idPart)}`,
        label: 'ElevenLabs Conversational AI',
      }
    }
    if (scheme === 'retell') {
      return {
        platform: 'retell',
        agentId: idPart,
        rawUrl: `https://dashboard.retellai.com/agents/${encodeURIComponent(idPart)}`,
        label: 'Retell AI Voice Agent',
      }
    }
    if (scheme === 'vapi') {
      return {
        platform: 'vapi',
        agentId: idPart,
        label: 'Vapi.ai Voice Agent',
      }
    }
  }

  // 4. Full HTTP(S) URLs
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed)
      const host = url.hostname.toLowerCase()

      // 4a. ElevenLabs URLs (e.g. https://elevenlabs.io/app/talk-to?agent_id=agent_...)
      if (host === 'elevenlabs.io' || host.endsWith('.elevenlabs.io')) {
        const queryAgentId =
          url.searchParams.get('agent_id') ||
          url.searchParams.get('agentId') ||
          url.searchParams.get('id')
        const segments = url.pathname.split('/').filter(Boolean)
        const agentsIdx = segments.findIndex((s) => s === 'agents' || s === 'talk-to')
        const pathAgentId =
          agentsIdx >= 0 && segments[agentsIdx + 1]
            ? segments[agentsIdx + 1]
            : segments.find((s) => s.startsWith('agent_')) || ''

        const agentId = sanitizeAgentIdentifier(queryAgentId || pathAgentId)
        if (agentId) {
          return {
            platform: 'elevenlabs',
            agentId,
            rawUrl: trimmed,
            label: 'ElevenLabs Conversational AI',
          }
        }
      }

      // 4b. Vapi URLs (e.g. https://vapi.ai?demo=true&shareKey=...&assistantId=...)
      if (host === 'vapi.ai' || host.endsWith('.vapi.ai')) {
        const queryAssistantId =
          url.searchParams.get('assistantId') ||
          url.searchParams.get('assistant_id') ||
          url.searchParams.get('id')
        const pathUuid = url.pathname.match(UUID_FIND_REGEX)?.[0] || ''
        const segments = url.pathname.split('/').filter(Boolean)
        const fallbackSeg = segments.length > 0 ? segments[segments.length - 1] : ''
        const assistantId = sanitizeAgentIdentifier(
          queryAssistantId || pathUuid || (fallbackSeg !== 'assistants' ? fallbackSeg : '')
        )
        const publicKey =
          url.searchParams.get('shareKey') ||
          url.searchParams.get('publicKey') ||
          url.searchParams.get('public_key') ||
          ''
        const isShareUrl =
          Boolean(url.searchParams.get('shareKey')) || url.searchParams.get('demo') === 'true'

        if (assistantId) {
          return {
            platform: 'vapi',
            agentId: assistantId,
            publicKey: publicKey || undefined,
            rawUrl: trimmed,
            isShareUrl,
            label: 'Vapi.ai Voice Agent',
          }
        }
      }

      // 4c. Retell AI URLs
      // Public shareable Voice Orb links (https://agent.retellai.com/orb/agent_...?token=...)
      // work directly inline in an iframe with zero Retell API key required!
      if (host === 'retellai.com' || host.endsWith('.retellai.com')) {
        const queryAgentId =
          url.searchParams.get('agent_id') ||
          url.searchParams.get('agentId') ||
          url.searchParams.get('id')
        const segments = url.pathname.split('/').filter(Boolean)
        const agentSeg =
          segments.find((s) => s.startsWith('agent_')) ||
          (segments.length > 0 ? segments[segments.length - 1] : '')
        const agentId = sanitizeAgentIdentifier(queryAgentId || agentSeg)
        const isRetellShareOrb =
          host === 'agent.retellai.com' ||
          url.pathname.toLowerCase().includes('/orb/') ||
          Boolean(url.searchParams.get('token'))

        if (isRetellShareOrb) {
          return {
            platform: 'retell',
            agentId,
            rawUrl: trimmed,
            isShareUrl: true,
            label: 'Retell AI Shared Orb (No API Key Needed)',
          }
        }

        if (agentId) {
          return {
            platform: 'retell',
            agentId,
            rawUrl: trimmed,
            isShareUrl: false,
            label: 'Retell AI Voice Agent',
          }
        }
      }

      // 4d. Generic HTTPS web app / custom embed URL
      return {
        platform: 'iframe',
        agentId: '',
        rawUrl: trimmed,
        label: 'Embedded Web App (Iframe)',
      }
    } catch {
      // Fall through to raw ID check if URL parsing fails
    }
  }

  // 5. Raw Agent / Assistant IDs
  const cleanId = sanitizeAgentIdentifier(trimmed)
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(cleanId)) {
    return { platform: 'none', agentId: '', label: 'Invalid link or agent ID' }
  }

  if (hint === 'elevenlabs') {
    return {
      platform: 'elevenlabs',
      agentId: cleanId,
      rawUrl: `https://elevenlabs.io/app/talk-to?agent_id=${encodeURIComponent(cleanId)}`,
      label: 'ElevenLabs Conversational AI',
    }
  }

  if (hint === 'retell') {
    return {
      platform: 'retell',
      agentId: cleanId,
      rawUrl: `https://dashboard.retellai.com/agents/${encodeURIComponent(cleanId)}`,
      label: 'Retell AI Voice Agent',
    }
  }

  if (hint === 'vapi' || UUID_REGEX.test(cleanId)) {
    return {
      platform: 'vapi',
      agentId: cleanId,
      label: 'Vapi.ai Voice Agent',
    }
  }

  // Distinguish bare `agent_...` IDs when hint === 'auto':
  // ElevenLabs Conversational AI IDs use `agent_` + 26-28 lowercase alphanumeric ULID/id chars,
  // whereas Retell typically uses 24-26 hex/mixed-case chars.
  if (cleanId.startsWith('agent_')) {
    const suffix = cleanId.slice(6)
    const looksLikeElevenLabsUlid = suffix.length >= 26 && /^[a-z0-9]+$/.test(suffix) && !/^[0-9a-f]{24,26}$/.test(suffix)
    if (looksLikeElevenLabsUlid) {
      return {
        platform: 'elevenlabs',
        agentId: cleanId,
        rawUrl: `https://elevenlabs.io/app/talk-to?agent_id=${encodeURIComponent(cleanId)}`,
        label: 'ElevenLabs Conversational AI',
      }
    }
    return {
      platform: 'retell',
      agentId: cleanId,
      rawUrl: `https://dashboard.retellai.com/agents/${encodeURIComponent(cleanId)}`,
      label: 'Retell AI Voice Agent',
    }
  }

  return {
    platform: 'elevenlabs',
    agentId: cleanId,
    rawUrl: `https://elevenlabs.io/app/talk-to?agent_id=${encodeURIComponent(cleanId)}`,
    label: 'ElevenLabs Conversational AI',
  }
}

/**
 * Converts a parsed voice agent back into a canonical URL string suitable for storing in
 * `playground_apps.embed_url` without losing provider identity or optional Vapi publicKey.
 */
export function buildCanonicalVoiceEmbedUrl(
  rawInput: string,
  hint: VoicePlatformHint = 'auto',
  vapiPublicKeyOverride?: string
): string {
  const trimmed = rawInput.trim()
  if (!trimmed) return ''

  const parsed = parseVoiceAgentInput(trimmed, hint)
  if (parsed.platform === 'elevenlabs' && parsed.agentId) {
    return `https://elevenlabs.io/app/talk-to?agent_id=${encodeURIComponent(parsed.agentId)}`
  }
  if (parsed.platform === 'retell') {
    // Always preserve Retell's public shared orb URL (with its ?token=...) intact!
    if (parsed.isShareUrl && parsed.rawUrl) {
      return parsed.rawUrl
    }
    if (parsed.agentId) {
      return `https://dashboard.retellai.com/agents/${encodeURIComponent(parsed.agentId)}`
    }
  }
  if (parsed.platform === 'vapi' && parsed.agentId) {
    const pk = (vapiPublicKeyOverride || parsed.publicKey || '').trim()
    if (pk) {
      return `https://vapi.ai/?demo=true&shareKey=${encodeURIComponent(pk)}&assistantId=${encodeURIComponent(parsed.agentId)}`
    }
    if (parsed.rawUrl && /^https?:\/\//i.test(parsed.rawUrl)) {
      return parsed.rawUrl
    }
    return `https://vapi.ai/?assistantId=${encodeURIComponent(parsed.agentId)}`
  }
  if (parsed.platform === 'iframe' && parsed.rawUrl) {
    return parsed.rawUrl
  }
  return trimmed
}

export interface ClientVoiceAgentConfig {
  platform: 'elevenlabs' | 'vapi' | 'retell' | 'retell-orb' | 'iframe' | 'none'
  agentId?: string
  vapiPublicKey?: string
  iframeSrc?: string
  engineLabel: string
}

/**
 * Strips raw external provider share URLs before sending voice agent metadata
 * to public browser clients. Only keeps the minimal identifier needed to connect
 * natively (or `iframeSrc` strictly for iframe-based embeds like Retell Voice Orb).
 */
export function sanitizeClientVoiceAgentConfig(
  rawInput?: string | null,
  hint: VoicePlatformHint = 'auto'
): ClientVoiceAgentConfig {
  const parsed = parseVoiceAgentInput(rawInput, hint)

  if (parsed.platform === 'elevenlabs' && parsed.agentId) {
    return {
      platform: 'elevenlabs',
      agentId: parsed.agentId,
      engineLabel: 'ElevenLabs ConvAI',
    }
  }

  if (parsed.platform === 'vapi' && parsed.agentId) {
    return {
      platform: 'vapi',
      agentId: parsed.agentId,
      ...(parsed.publicKey ? { vapiPublicKey: parsed.publicKey } : {}),
      engineLabel: 'Vapi WebRTC',
    }
  }

  if (parsed.platform === 'retell') {
    if (parsed.isShareUrl && parsed.rawUrl) {
      return {
        platform: 'retell-orb',
        iframeSrc: parsed.rawUrl,
        engineLabel: 'Retell Voice Orb',
      }
    }
    if (parsed.agentId) {
      return {
        platform: 'retell',
        agentId: parsed.agentId,
        engineLabel: 'Retell WebRTC',
      }
    }
  }

  if (parsed.platform === 'iframe' && parsed.rawUrl) {
    return {
      platform: 'iframe',
      iframeSrc: parsed.rawUrl,
      engineLabel: 'Interactive Embed',
    }
  }

  return {
    platform: 'none',
    engineLabel: 'AI Voice Agent',
  }
}
