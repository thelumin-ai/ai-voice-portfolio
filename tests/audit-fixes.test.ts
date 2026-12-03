import test from 'node:test'
import assert from 'node:assert/strict'
import { CURATED_ICON_CHOICES, normalizeLucideIconName } from '../src/lib/icons.ts'

test('CURATED_ICON_CHOICES has unique canonical names across all categories', () => {
  const names = CURATED_ICON_CHOICES.map((c) => c.name)
  const unique = new Set(names)
  assert.equal(unique.size, names.length)
  assert.ok(names.length >= 30, 'expected at least 30 curated icons')
})

test('normalizeLucideIconName resolves PascalCase, kebab-case, and legacy aliases', () => {
  assert.equal(normalizeLucideIconName('Headphones'), 'Headphones')
  assert.equal(normalizeLucideIconName('phone-call'), 'PhoneCall')
  assert.equal(normalizeLucideIconName('bar-chart-3'), 'BarChart')
  assert.equal(normalizeLucideIconName('PhoneIncoming'), 'PhoneCall')
  assert.equal(normalizeLucideIconName('Building'), 'Building2')
  assert.equal(normalizeLucideIconName('Heart'), 'HeartPulse')
  assert.equal(normalizeLucideIconName('unknown-icon-xyz', 'Sparkles'), 'Sparkles')
  assert.equal(normalizeLucideIconName('', 'Cpu'), 'Cpu')
})
