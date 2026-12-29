import { ImageResponse } from 'next/og'

export const alt = 'Abimbola.AI — AI Systems Architecture, RevOps & Workflow Engineering'
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#050816',
          backgroundImage:
            'radial-gradient(circle at 80% 15%, rgba(37, 99, 235, 0.38), transparent 45%), radial-gradient(circle at 15% 85%, rgba(99, 102, 241, 0.25), transparent 45%)',
          padding: '64px 72px',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
          color: '#ffffff',
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 800,
              }}
            >
              A
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                fontSize: '30px',
                fontWeight: 800,
                letterSpacing: '-0.03em',
              }}
            >
              <span>Abimbola</span>
              <span style={{ color: '#60a5fa' }}>.AI</span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 20px',
              borderRadius: '9999px',
              border: '1px solid rgba(96, 165, 250, 0.35)',
              backgroundColor: 'rgba(37, 99, 235, 0.16)',
              fontSize: '18px',
              fontWeight: 600,
              color: '#93c5fd',
            }}
          >
            Systems · RevOps · AI Agents
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
          <div
            style={{
              fontSize: '60px',
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            End-to-End Revenue, CRM &amp; AI Systems Built to Scale
          </div>
          <div style={{ fontSize: '26px', color: '#cbd5e1', lineHeight: 1.4 }}>
            CRM pipelines, self-hosted n8n stacks, ERP/accounting sync, custom Shopify apps, and omnichannel AI agents.
          </div>
        </div>

        {/* Bottom metrics bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: '28px',
          }}
        >
          <div style={{ display: 'flex', gap: '48px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '28px', fontWeight: 800, color: '#60a5fa' }}>CRM &amp; ERP</span>
              <span style={{ fontSize: '15px', color: '#94a3b8' }}>HubSpot · Salesforce · Xero</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '28px', fontWeight: 800, color: '#34d399' }}>Self-Hosted</span>
              <span style={{ fontSize: '15px', color: '#94a3b8' }}>Docker · n8n · Supabase</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '28px', fontWeight: 800, color: '#c084fc' }}>Omnichannel AI</span>
              <span style={{ fontSize: '15px', color: '#94a3b8' }}>Retell · ElevenLabs · Twilio</span>
            </div>
          </div>

          <div style={{ fontSize: '18px', fontWeight: 600, color: '#e2e8f0' }}>
            Abimbola Akinsanmi
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
