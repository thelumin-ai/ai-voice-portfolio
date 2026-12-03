import {
  Activity,
  BarChart,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  Car,
  Code2,
  Cpu,
  Database,
  DollarSign,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  HeartPulse,
  Home,
  Layers,
  Mail,
  MessageSquare,
  Mic,
  PhoneCall,
  PhoneOutgoing,
  Radio,
  Rocket,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Sun,
  Users,
  Utensils,
  Workflow,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { normalizeLucideIconName } from '@/lib/icons'

const ICON_COMPONENTS: Record<string, LucideIcon> = {
  Activity,
  BarChart,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  Car,
  Code2,
  Cpu,
  Database,
  DollarSign,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  HeartPulse,
  Home,
  Layers,
  Mail,
  MessageSquare,
  Mic,
  PhoneCall,
  PhoneOutgoing,
  Radio,
  Rocket,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Sun,
  Users,
  Utensils,
  Workflow,
  Wrench,
  Zap,
}

interface DynamicLucideIconProps {
  name?: string | null
  fallback?: string
  className?: string
}

export function DynamicLucideIcon({
  name,
  fallback = 'Cpu',
  className = 'w-5 h-5',
}: DynamicLucideIconProps) {
  const canonical = normalizeLucideIconName(name, fallback)
  const IconComp = ICON_COMPONENTS[canonical] || Cpu
  return <IconComp className={className} aria-hidden="true" />
}
