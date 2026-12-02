export interface PlaygroundIconChoice {
  name: string
  label: string
  keywords: string[]
}

export const PLAYGROUND_ICON_CHOICES: PlaygroundIconChoice[] = [
  { name: 'Bot', label: 'AI Bot', keywords: ['ai', 'agent', 'bot', 'assistant'] },
  { name: 'Mic', label: 'Voice Mic', keywords: ['voice', 'mic', 'audio', 'speech'] },
  { name: 'PhoneCall', label: 'Inbound Call', keywords: ['phone', 'inbound', 'receptionist', 'call'] },
  { name: 'PhoneOutgoing', label: 'Outbound Sales', keywords: ['outbound', 'sales', 'cold', 'sdr'] },
  { name: 'Headphones', label: 'Customer Support', keywords: ['support', 'help', 'service', 'cx'] },
  { name: 'Home', label: 'Real Estate', keywords: ['real estate', 'home', 'property', 'house'] },
  { name: 'Sun', label: 'Solar & Energy', keywords: ['solar', 'energy', 'roof', 'clean'] },
  { name: 'Hammer', label: 'Home Services', keywords: ['hvac', 'plumbing', 'contractor', 'home services'] },
  { name: 'Wrench', label: 'Repair & Dispatch', keywords: ['repair', 'dispatch', 'maintenance', 'tech'] },
  { name: 'Building2', label: 'Commercial / B2B', keywords: ['office', 'b2b', 'enterprise', 'commercial'] },
  { name: 'Briefcase', label: 'Consulting', keywords: ['consulting', 'agency', 'business', 'intake'] },
  { name: 'DollarSign', label: 'Finance & Insurance', keywords: ['finance', 'insurance', 'loan', 'mortgage'] },
  { name: 'Stethoscope', label: 'Medical Clinic', keywords: ['medical', 'clinic', 'doctor', 'dental'] },
  { name: 'HeartPulse', label: 'Healthcare', keywords: ['health', 'nursing', 'patient', 'care'] },
  { name: 'Calendar', label: 'Scheduling', keywords: ['calendar', 'booking', 'appointment', 'schedule'] },
  { name: 'ShoppingCart', label: 'E-Commerce', keywords: ['ecommerce', 'shop', 'order', 'retail'] },
  { name: 'Utensils', label: 'Restaurant', keywords: ['restaurant', 'food', 'dining', 'reservation'] },
  { name: 'Car', label: 'Automotive', keywords: ['car', 'auto', 'dealership', 'fleet'] },
  { name: 'GraduationCap', label: 'Education', keywords: ['education', 'school', 'course', 'coaching'] },
  { name: 'Scale', label: 'Legal / Law', keywords: ['legal', 'law', 'attorney', 'compliance'] },
  { name: 'Globe', label: 'Multi-Language', keywords: ['language', 'global', 'spanish', 'multilingual'] },
  { name: 'Radio', label: 'Live Telephony', keywords: ['ivr', 'radio', 'stream', 'webrtc'] },
  { name: 'Sparkles', label: 'Concierge AI', keywords: ['concierge', 'vip', 'luxury', 'sparkles'] },
  { name: 'Cpu', label: 'General AI', keywords: ['cpu', 'general', 'automation', 'system'] },
]

export const ALLOWED_PLAYGROUND_ICON_NAMES = new Set(
  PLAYGROUND_ICON_CHOICES.map((item) => item.name)
)

/**
 * Resolves the icon name for a playground agent, preferring an explicit admin-chosen
 * icon_name and falling back to a smart match from category/title.
 */
export function resolvePlaygroundIconName(
  iconName?: string | null,
  category?: string | null,
  title?: string | null
): string {
  const cleanExplicit = (iconName || '').trim()
  if (cleanExplicit && ALLOWED_PLAYGROUND_ICON_NAMES.has(cleanExplicit)) {
    return cleanExplicit
  }

  const text = `${category || ''} ${title || ''}`.toLowerCase()
  if (text.includes('real') || text.includes('estate') || text.includes('property')) return 'Home'
  if (text.includes('solar') || text.includes('energy')) return 'Sun'
  if (text.includes('support') || text.includes('help') || text.includes('customer')) return 'Headphones'
  if (text.includes('sales') || text.includes('cold') || text.includes('outbound') || text.includes('sdr')) {
    return 'PhoneOutgoing'
  }
  if (text.includes('restaurant') || text.includes('food') || text.includes('dining')) return 'Utensils'
  if (text.includes('health') || text.includes('dental') || text.includes('clinic') || text.includes('medical')) {
    return 'Stethoscope'
  }
  if (text.includes('schedule') || text.includes('calendar') || text.includes('booking')) return 'Calendar'
  if (text.includes('finance') || text.includes('insurance') || text.includes('loan')) return 'DollarSign'
  if (text.includes('home service') || text.includes('hvac') || text.includes('plumb')) return 'Hammer'
  return 'Cpu'
}
