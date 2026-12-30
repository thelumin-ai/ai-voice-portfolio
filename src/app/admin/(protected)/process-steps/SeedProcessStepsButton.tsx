'use client'

import { AdminSeedButton } from '@/components/admin/AdminSeedButton'
import { seedDefaultProcessSteps, upgradeLegacyProcessSteps } from './actions'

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

export function UpgradeProcessStepsButton() {
  return (
    <AdminSeedButton
      label="Upgrade Legacy Steps"
      pendingLabel="Upgrading..."
      confirmTitle="Upgrade legacy voice-only steps to the 5-step systems process?"
      confirmDescription="This updates the old AI-voice-only process steps in Supabase to your broader 5-step systems engineering & delivery workflow so you can edit them directly."
      confirmLabel="Upgrade Steps"
      errorFallback="Failed to upgrade process steps"
      onSeed={upgradeLegacyProcessSteps}
      formatSuccess={({ added = 0 }) =>
        added > 0
          ? `Upgraded ${added} process step${added === 1 ? '' : 's'} to the systems delivery workflow`
          : 'Process steps are already up to date'
      }
    />
  )
}
