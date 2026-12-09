import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Abimbola.AI — AI Voice Automation Portfolio',
    short_name: 'Abimbola.AI',
    description:
      'High-converting AI voice agents, live WebRTC voice demos, and workflow automation architectures by Abimbola Akinsanmi.',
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
