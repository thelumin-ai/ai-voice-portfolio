'use client'

import { AdminSeedButton } from '@/components/admin/AdminSeedButton'
import { seedDefaultTechStack } from './actions'

export function SeedTechStackButton() {
  return (
    <AdminSeedButton
      label="Import Website Defaults"
      pendingLabel="Importing..."
      confirmTitle="Import the 20 live website tech stack tools?"
      confirmDescription="This safely imports any missing tools across all 5 categories currently displayed on your public homepage into Supabase so you can edit, add icons, reorder, or remove them."
      confirmLabel="Import Tech Stack"
      errorFallback="Failed to import tech stack tools"
      onSeed={seedDefaultTechStack}
      formatSuccess={({ added = 0 }) =>
        added > 0
          ? `Imported ${added} default tech stack tool${added === 1 ? '' : 's'}`
          : 'All 20 website tech stack tools are already in the database'
      }
    />
  )
}
