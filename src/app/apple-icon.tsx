import { ImageResponse } from 'next/og'

export const size = {
  width: 180,
  height: 180,
}
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '38px',
          background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 60%, #4f46e5 100%)',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '86px',
          fontWeight: 900,
          letterSpacing: '-0.05em',
        }}
      >
        <span>A</span>
        <span style={{ color: '#93c5fd', fontSize: '42px', marginTop: '24px' }}>.AI</span>
      </div>
    ),
    { ...size }
  )
}
