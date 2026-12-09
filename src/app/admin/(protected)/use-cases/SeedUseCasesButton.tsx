'use client'

import { AdminSeedButton } from '@/components/admin/AdminSeedButton'
import { seedDefaultUseCases } from './actions'

export function SeedUseCasesButton() {
  return (
    <AdminSeedButton
      label="Sync All 12 Defaults"
      pendingLabel="Syncing..."
      confirmTitle="Sync missing default use cases?"
      confirmDescription="This adds any missing built-in industry & capability use cases without overwriting existing edited records."
      confirmLabel="Sync Defaults"
      errorFallback="Failed to sync default use cases"
      onSeed={seedDefaultUseCases}
      formatSuccess={() => 'All 12 use cases synced to database'}
    />
  )
}
