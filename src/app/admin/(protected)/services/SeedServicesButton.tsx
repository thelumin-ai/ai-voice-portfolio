'use client'

import { AdminSeedButton } from '@/components/admin/AdminSeedButton'
import { seedDefaultServices } from './actions'

export function SeedServicesButton() {
  return (
    <AdminSeedButton
      label="Import Website Defaults"
      pendingLabel="Importing..."
      confirmTitle="Import the 7 live website services?"
      confirmDescription="This safely imports any missing starter AI service cards currently shown on your public homepage without modifying or deleting your existing services."
      confirmLabel="Import Services"
      errorFallback="Failed to import services"
      onSeed={seedDefaultServices}
      formatSuccess={({ added = 0 }) =>
        added > 0
          ? `Imported ${added} default service${added === 1 ? '' : 's'}`
          : 'All 7 website services are already in the database'
      }
    />
  )
}
