import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminErrorBanner } from '@/components/admin/AdminStates'
import WebhookManager from './WebhookManager'
import { getAdminWebhooks, getWebhookDeliveries } from './actions'

export const dynamic = 'force-dynamic'

export default async function WebhooksPage() {
  const [{ data: webhooks, error }, { data: deliveries }] = await Promise.all([
    getAdminWebhooks(),
    getWebhookDeliveries(30),
  ])

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Webhook Manager"
        description="Configure signed outbound HTTP webhooks for n8n, Make, Zapier, or external CRMs and inspect delivery logs."
      />

      {error && <AdminErrorBanner title="Failed to load webhooks" message={error} />}

      <WebhookManager initialWebhooks={webhooks} initialDeliveries={deliveries} />
    </div>
  )
}
