export interface IconChoice {
  name: string
  label: string
  category: 'voice' | 'industry' | 'workflow'
  keywords: string[]
}

export type CuratedIconChoice = IconChoice

export const CURATED_ICON_CHOICES: IconChoice[] = [
  // Voice & Telephony
  { name: 'Bot', label: 'AI Bot', category: 'voice', keywords: ['ai', 'agent', 'bot', 'assistant'] },
  { name: 'Mic', label: 'Voice Mic', category: 'voice', keywords: ['voice', 'mic', 'audio', 'speech'] },
  { name: 'PhoneCall', label: 'Inbound Call', category: 'voice', keywords: ['phone', 'inbound', 'receptionist', 'call'] },
  { name: 'PhoneOutgoing', label: 'Outbound Sales', category: 'voice', keywords: ['outbound', 'sales', 'cold', 'sdr'] },
  { name: 'Headphones', label: 'Support', category: 'voice', keywords: ['support', 'help', 'service', 'cx'] },
  { name: 'MessageSquare', label: 'Chat / IVR', category: 'voice', keywords: ['chat', 'ivr', 'message', 'conversation'] },
  { name: 'Radio', label: 'Live Stream', category: 'voice', keywords: ['ivr', 'radio', 'stream', 'webrtc'] },
  { name: 'Globe', label: 'Multi-Language', category: 'voice', keywords: ['language', 'global', 'spanish', 'multilingual'] },

  // Industries
  { name: 'Home', label: 'Real Estate', category: 'industry', keywords: ['real estate', 'home', 'property', 'house'] },
  { name: 'Sun', label: 'Solar & Energy', category: 'industry', keywords: ['solar', 'energy', 'roof', 'clean'] },
  { name: 'Hammer', label: 'Home Services', category: 'industry', keywords: ['hvac', 'plumbing', 'contractor', 'home services'] },
  { name: 'Wrench', label: 'Repair & Tech', category: 'industry', keywords: ['repair', 'dispatch', 'maintenance', 'tools'] },
  { name: 'Building2', label: 'Enterprise / B2B', category: 'industry', keywords: ['office', 'b2b', 'enterprise', 'commercial'] },
  { name: 'Briefcase', label: 'Consulting', category: 'industry', keywords: ['consulting', 'agency', 'business', 'intake'] },
  { name: 'DollarSign', label: 'Finance', category: 'industry', keywords: ['finance', 'insurance', 'loan', 'mortgage'] },
  { name: 'Stethoscope', label: 'Medical Clinic', category: 'industry', keywords: ['medical', 'clinic', 'doctor', 'dental'] },
  { name: 'HeartPulse', label: 'Healthcare', category: 'industry', keywords: ['health', 'nursing', 'patient', 'care'] },
  { name: 'ShoppingCart', label: 'E-Commerce', category: 'industry', keywords: ['ecommerce', 'shop', 'order', 'retail'] },
  { name: 'Utensils', label: 'Restaurant', category: 'industry', keywords: ['restaurant', 'food', 'dining', 'reservation'] },
  { name: 'Car', label: 'Automotive', category: 'industry', keywords: ['car', 'auto', 'dealership', 'fleet'] },
  { name: 'GraduationCap', label: 'Education', category: 'industry', keywords: ['education', 'school', 'course', 'coaching'] },
  { name: 'Scale', label: 'Legal / Law', category: 'industry', keywords: ['legal', 'law', 'attorney', 'compliance'] },

  // Workflow, CRM & Analytics
  { name: 'Calendar', label: 'Scheduling', category: 'workflow', keywords: ['calendar', 'booking', 'appointment', 'schedule'] },
  { name: 'CalendarCheck', label: 'Booked Calendar', category: 'workflow', keywords: ['booked', 'confirmed', 'calendar', 'appointment'] },
  { name: 'Clock', label: 'Latency / Speed', category: 'workflow', keywords: ['clock', 'time', 'latency', 'fast', '24/7'] },
  { name: 'GitBranch', label: 'Workflow Branch', category: 'workflow', keywords: ['git', 'branch', 'flow', 'automation', 'pipeline'] },
  { name: 'Database', label: 'CRM & ERP', category: 'workflow', keywords: ['crm', 'erp', 'database', 'sync'] },
  { name: 'BarChart', label: 'Analytics', category: 'workflow', keywords: ['dashboard', 'analytics', 'chart', 'metrics'] },
  { name: 'Workflow', label: 'Automation', category: 'workflow', keywords: ['workflow', 'pipeline', 'n8n', 'make'] },
  { name: 'Cpu', label: 'AI Engine', category: 'workflow', keywords: ['cpu', 'general', 'automation', 'system'] },
  { name: 'Zap', label: 'Fast Trigger', category: 'workflow', keywords: ['fast', 'speed', 'trigger', 'zap'] },
  { name: 'Rocket', label: 'Deployment', category: 'workflow', keywords: ['launch', 'deploy', 'rocket', 'scale'] },
  { name: 'Sparkles', label: 'Concierge AI', category: 'workflow', keywords: ['concierge', 'vip', 'sparkles', 'magic'] },
  { name: 'ShieldCheck', label: 'Compliance', category: 'workflow', keywords: ['security', 'hipaa', 'shield', 'verified'] },
  { name: 'Users', label: 'Leads & Teams', category: 'workflow', keywords: ['leads', 'users', 'team', 'clients'] },
  { name: 'Layers', label: 'Integrations', category: 'workflow', keywords: ['layers', 'stack', 'integrations'] },
  { name: 'Activity', label: 'Live Telemetry', category: 'workflow', keywords: ['telemetry', 'status', 'activity', 'monitor'] },
  { name: 'Code2', label: 'API / Dev', category: 'workflow', keywords: ['code', 'api', 'webhook', 'developer'] },
  { name: 'Mail', label: 'Follow-Up', category: 'workflow', keywords: ['email', 'mail', 'follow up', 'inbox'] },
]

const NORMALIZED_NAME_LOOKUP = new Map<string, string>()
for (const choice of CURATED_ICON_CHOICES) {
  NORMALIZED_NAME_LOOKUP.set(choice.name.toLowerCase(), choice.name)
  // Also index kebab-case (e.g. phone-call -> PhoneCall, bar-chart -> BarChart)
  const kebab = choice.name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
  NORMALIZED_NAME_LOOKUP.set(kebab, choice.name)
}
// Helpful common aliases
NORMALIZED_NAME_LOOKUP.set('barchart3', 'BarChart')
NORMALIZED_NAME_LOOKUP.set('bar-chart-3', 'BarChart')
NORMALIZED_NAME_LOOKUP.set('phone', 'PhoneCall')
NORMALIZED_NAME_LOOKUP.set('phoneincoming', 'PhoneCall')
NORMALIZED_NAME_LOOKUP.set('phone-incoming', 'PhoneCall')
NORMALIZED_NAME_LOOKUP.set('shield', 'ShieldCheck')
NORMALIZED_NAME_LOOKUP.set('building', 'Building2')
NORMALIZED_NAME_LOOKUP.set('heart', 'HeartPulse')
NORMALIZED_NAME_LOOKUP.set('usercheck', 'Users')
NORMALIZED_NAME_LOOKUP.set('user-check', 'Users')
NORMALIZED_NAME_LOOKUP.set('plane', 'Globe')
NORMALIZED_NAME_LOOKUP.set('code', 'Code2')

export function normalizeLucideIconName(raw?: string | null, fallback = 'Cpu'): string {
  const clean = (raw || '').trim()
  if (!clean) return fallback
  const direct = NORMALIZED_NAME_LOOKUP.get(clean.toLowerCase())
  if (direct) return direct
  const stripped = clean.toLowerCase().replace(/[^a-z0-9]/g, '')
  for (const [key, canonical] of NORMALIZED_NAME_LOOKUP.entries()) {
    if (key.replace(/[^a-z0-9]/g, '') === stripped) {
      return canonical
    }
  }
  return fallback
}
