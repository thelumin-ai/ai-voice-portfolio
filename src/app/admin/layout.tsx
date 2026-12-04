import type { Metadata } from 'next'
import './admin.css'

export const metadata: Metadata = {
  title: {
    default: 'Admin Console | Abimbola.AI',
    template: '%s | Admin — Abimbola.AI',
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children
}
