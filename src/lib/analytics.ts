export type FunnelEventName =
  | 'playground_call_started'
  | 'playground_call_ended'
  | 'estimator_completed'
  | 'roi_calculated'
  | 'chatbot_opened'
  | 'chatbot_lead_captured'
  | 'consultation_submitted'
  | 'cta_clicked'
  | 'case_study_viewed'

declare global {
  interface Window {
    plausible?: (event: string, opts?: { props?: Record<string, string> }) => void
    posthog?: { capture: (event: string, props?: Record<string, string>) => void }
    va?: (action: string, opts?: { name: string; data?: Record<string, string> }) => void
    dataLayer?: Array<Record<string, unknown>>
  }
}

/**
 * Privacy-friendly client-side funnel analytics dispatcher.
 * Forwards events to any installed third-party provider (Vercel Analytics, Plausible,
 * PostHog, GTM dataLayer) AND records anonymous funnel counts via `/api/analytics`
 * so the Admin Dashboard displays real conversion telemetry out of the box.
 */
export function trackEvent(event: FunnelEventName, label = '', value?: number): void {
  if (typeof window === 'undefined') return

  const path = window.location.pathname || '/'
  const formattedLabel =
    typeof value === 'number' && Number.isFinite(value)
      ? `${label ? `${label}:` : ''}${Math.round(value)}`
      : label
  const props = { path, ...(formattedLabel ? { label: formattedLabel } : {}) }

  try {
    window.plausible?.(event, { props })
    window.posthog?.capture(event, props)
    window.va?.('event', { name: event, data: props })
    window.dataLayer?.push({ event, ...props, ...(typeof value === 'number' ? { value } : {}) })
  } catch {
    // Ignore third-party script errors
  }

  try {
    const body = JSON.stringify({ event, path, label: formattedLabel.slice(0, 120) })
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      navigator.sendBeacon('/api/analytics', blob)
    } else {
      void fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      })
    }
  } catch {
    // Non-blocking
  }
}
