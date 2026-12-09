'use client'

import { AdminSeedButton } from '@/components/admin/AdminSeedButton'
import { seedDefaultProcessSteps } from './actions'

export function SeedProcessStepsButton() {
  return (
    <AdminSeedButton
      label="Import Website Defaults"
      pendingLabel="Importing..."
      confirmTitle="Import the 5 live website process steps?"
      confirmDescription="This safely imports any missing default steps currently displayed on your public homepage into Supabase so you can edit, reorder, or remove them."
      confirmLabel="Import Process Steps"
      errorFallback="Failed to import process steps"
      onSeed={seedDefaultProcessSteps}
      formatSuccess={({ added = 0 }) =>
        added > 0
          ? `Imported ${added} default process step${added === 1 ? '' : 's'}`
          : 'All 5 website process steps are already in the database'
      }
    />
  )
}
