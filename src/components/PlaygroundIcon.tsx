'use client'

import {
  Bot,
  Briefcase,
  Building2,
  Calendar,
  Car,
  Cpu,
  DollarSign,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  HeartPulse,
  Home,
  Mic,
  PhoneCall,
  PhoneOutgoing,
  Radio,
  Scale,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Sun,
  Utensils,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { resolvePlaygroundIconName } from '@/lib/playgroundIcons'

const PLAYGROUND_ICON_COMPONENTS: Record<string, LucideIcon> = {
  Bot,
  Briefcase,
  Building2,
  Calendar,
  Car,
  Cpu,
  DollarSign,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  HeartPulse,
  Home,
  Mic,
  PhoneCall,
  PhoneOutgoing,
  Radio,
  Scale,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Sun,
  Utensils,
  Wrench,
}

interface PlaygroundIconProps {
  name?: string | null
  category?: string | null
  title?: string | null
  className?: string
}

export function PlaygroundIcon({
  name,
  category,
  title,
  className = 'w-5 h-5',
}: PlaygroundIconProps) {
  const resolvedName = resolvePlaygroundIconName(name, category, title)
  const IconComp = PLAYGROUND_ICON_COMPONENTS[resolvedName] || Cpu
  return <IconComp className={className} aria-hidden="true" />
}
