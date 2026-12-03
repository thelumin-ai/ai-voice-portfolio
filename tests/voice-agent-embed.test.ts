import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCanonicalVoiceEmbedUrl,
  parseVoiceAgentInput,
  sanitizeClientVoiceAgentConfig,
} from '../src/lib/voiceAgentUrl.ts'
import { playgroundAppSchema } from '../src/lib/validations/playground.ts'
import { resolvePlaygroundIconName } from '../src/lib/playgroundIcons.ts'

test('parseVoiceAgentInput detects ElevenLabs talk-to URLs, dashboard URLs, and widget snippets', () => {
  const fromTalkUrl = parseVoiceAgentInput(
    'https://elevenlabs.io/app/talk-to?agent_id=agent_7101k5zvyjhmfg983brhmhkd98n6'
  )
  assert.equal(fromTalkUrl.platform, 'elevenlabs')
  assert.equal(fromTalkUrl.agentId, 'agent_7101k5zvyjhmfg983brhmhkd98n6')

  const fromDashboard = parseVoiceAgentInput(
    'https://elevenlabs.io/app/conversational-ai/agents/agent_01jx9k8z2w3q4r5t6y7u8i9o0p'
  )
  assert.equal(fromDashboard.platform, 'elevenlabs')
  assert.equal(fromDashboard.agentId, 'agent_01jx9k8z2w3q4r5t6y7u8i9o0p')

  const fromSnippet = parseVoiceAgentInput(
    '<elevenlabs-convai agent-id="agent_7101k5zvyjhmfg983brhmhkd98n6" variant="expanded"></elevenlabs-convai>'
  )
  assert.equal(fromSnippet.platform, 'elevenlabs')
  assert.equal(fromSnippet.agentId, 'agent_7101k5zvyjhmfg983brhmhkd98n6')
})

test('parseVoiceAgentInput extracts Vapi shareKey, assistantId, dashboard URLs, and raw UUIDs', () => {
  const shareUrl = parseVoiceAgentInput(
    'https://vapi.ai?demo=true&shareKey=f34943b9-1b82-42e4-9d69-42bf4834b1f7&assistantId=087efbdc-3fcf-4329-a12e-819eb64d3882'
  )
  assert.equal(shareUrl.platform, 'vapi')
  assert.equal(shareUrl.agentId, '087efbdc-3fcf-4329-a12e-819eb64d3882')
  assert.equal(shareUrl.publicKey, 'f34943b9-1b82-42e4-9d69-42bf4834b1f7')
  assert.equal(shareUrl.isShareUrl, true)

  const dashUrl = parseVoiceAgentInput(
    'https://dashboard.vapi.ai/assistants/087efbdc-3fcf-4329-a12e-819eb64d3882'
  )
  assert.equal(dashUrl.platform, 'vapi')
  assert.equal(dashUrl.agentId, '087efbdc-3fcf-4329-a12e-819eb64d3882')

  const rawUuid = parseVoiceAgentInput('087efbdc-3fcf-4329-a12e-819eb64d3882')
  assert.equal(rawUuid.platform, 'vapi')
  assert.equal(rawUuid.agentId, '087efbdc-3fcf-4329-a12e-819eb64d3882')

  const canonical = buildCanonicalVoiceEmbedUrl(
    '087efbdc-3fcf-4329-a12e-819eb64d3882',
    'vapi',
    'pk_custom_123'
  )
  assert.ok(canonical.includes('shareKey=pk_custom_123'))
  assert.ok(canonical.includes('assistantId=087efbdc-3fcf-4329-a12e-819eb64d3882'))
})

test('parseVoiceAgentInput extracts Retell shared orb links intact, raw Retell agent IDs, and custom iframes', () => {
  const sharedOrbUrl =
    'https://agent.retellai.com/orb/agent_3eaac0e3a35852d8cdd2a11f45?token=9ba92ae1b10d95c7ba70a3d9c75b87e7'
  const retellOrb = parseVoiceAgentInput(sharedOrbUrl)
  assert.equal(retellOrb.platform, 'retell')
  assert.equal(retellOrb.isShareUrl, true)
  assert.equal(retellOrb.agentId, 'agent_3eaac0e3a35852d8cdd2a11f45')
  assert.equal(retellOrb.rawUrl, sharedOrbUrl)
  assert.equal(buildCanonicalVoiceEmbedUrl(sharedOrbUrl, 'auto'), sharedOrbUrl)
  assert.equal(buildCanonicalVoiceEmbedUrl(sharedOrbUrl, 'retell'), sharedOrbUrl)

  const retellUrl = parseVoiceAgentInput(
    'https://dashboard.retellai.com/agents/agent_a1b2c3d4e5f60718293a4b5c'
  )
  assert.equal(retellUrl.platform, 'retell')
  assert.equal(retellUrl.isShareUrl, false)
  assert.equal(retellUrl.agentId, 'agent_a1b2c3d4e5f60718293a4b5c')

  const retellRaw = parseVoiceAgentInput('agent_a1b2c3d4e5f60718293a4b5c', 'retell')
  assert.equal(retellRaw.platform, 'retell')
  assert.equal(retellRaw.agentId, 'agent_a1b2c3d4e5f60718293a4b5c')

  const iframeSnippet = parseVoiceAgentInput(
    '<iframe src="https://demo.example.com/widget" allow="microphone"></iframe>'
  )
  assert.equal(iframeSnippet.platform, 'iframe')
  assert.equal(iframeSnippet.rawUrl, 'https://demo.example.com/widget')
})

test('playgroundAppSchema accepts voice agent links/IDs/snippets while rejecting unsafe scripts', () => {
  const base = {
    title: 'Solar Agent',
    description: 'Live qualification demo',
    category: 'Solar',
    status: 'published' as const,
    display_order: 0,
  }

  assert.equal(
    playgroundAppSchema.safeParse({
      ...base,
      embed_url: 'https://elevenlabs.io/app/talk-to?agent_id=agent_7101k5zvyjhmfg983brhmhkd98n6',
    }).success,
    true
  )
  assert.equal(
    playgroundAppSchema.safeParse({
      ...base,
      embed_url: '087efbdc-3fcf-4329-a12e-819eb64d3882',
    }).success,
    true
  )
  assert.equal(
    playgroundAppSchema.safeParse({
      ...base,
      embed_url: '<elevenlabs-convai agent-id="agent_7101k5zvyjhmfg983brhmhkd98n6"></elevenlabs-convai>',
    }).success,
    true
  )
  assert.equal(
    playgroundAppSchema.safeParse({
      ...base,
      embed_url: 'javascript:alert(1)',
    }).success,
    false
  )
})

test('resolvePlaygroundIconName prefers explicit admin-chosen icon and falls back cleanly', () => {
  assert.equal(resolvePlaygroundIconName('Utensils', 'Real Estate', 'Broker'), 'Utensils')
  assert.equal(resolvePlaygroundIconName('InvalidIconName', 'Solar', 'Agent'), 'Sun')
  assert.equal(resolvePlaygroundIconName('', 'Real Estate', 'Agent'), 'Home')
  assert.equal(resolvePlaygroundIconName('', 'General', 'Custom'), 'Cpu')
})

test('sanitizeClientVoiceAgentConfig strips raw Vapi, ElevenLabs, and Retell API URLs from client payloads', () => {
  const vapiCfg = sanitizeClientVoiceAgentConfig(
    'https://vapi.ai?demo=true&shareKey=pk_123&assistantId=087efbdc-3fcf-4329-a12e-819eb64d3882'
  )
  assert.equal(vapiCfg.platform, 'vapi')
  assert.equal(vapiCfg.agentId, '087efbdc-3fcf-4329-a12e-819eb64d3882')
  assert.equal(vapiCfg.vapiPublicKey, 'pk_123')
  assert.equal(vapiCfg.iframeSrc, undefined)
  assert.equal(JSON.stringify(vapiCfg).includes('vapi.ai'), false)

  const elCfg = sanitizeClientVoiceAgentConfig(
    'https://elevenlabs.io/app/talk-to?agent_id=agent_7101k5zvyjhmfg983brhmhkd98n6'
  )
  assert.equal(elCfg.platform, 'elevenlabs')
  assert.equal(elCfg.agentId, 'agent_7101k5zvyjhmfg983brhmhkd98n6')
  assert.equal(elCfg.iframeSrc, undefined)
  assert.equal(JSON.stringify(elCfg).includes('elevenlabs.io'), false)

  const retellApiCfg = sanitizeClientVoiceAgentConfig(
    'https://dashboard.retellai.com/agents/agent_a1b2c3d4e5f60718293a4b5c'
  )
  assert.equal(retellApiCfg.platform, 'retell')
  assert.equal(retellApiCfg.agentId, 'agent_a1b2c3d4e5f60718293a4b5c')
  assert.equal(retellApiCfg.iframeSrc, undefined)
  assert.equal(JSON.stringify(retellApiCfg).includes('retellai.com'), false)

  const orbUrl =
    'https://agent.retellai.com/orb/agent_3eaac0e3a35852d8cdd2a11f45?token=9ba92ae1b10d95c7ba70a3d9c75b87e7'
  const retellOrbCfg = sanitizeClientVoiceAgentConfig(orbUrl)
  assert.equal(retellOrbCfg.platform, 'retell-orb')
  assert.equal(retellOrbCfg.iframeSrc, orbUrl)
})
