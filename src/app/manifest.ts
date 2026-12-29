import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Abimbola.AI — AI Systems Architecture & RevOps',
    short_name: 'Abimbola.AI',
    description:
      'AI Systems Architect & Automation Engineer building CRM pipelines, self-hosted stacks, ERP sync, Shopify apps, and omnichannel AI agents.',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#2563eb',
    icons: [
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}
