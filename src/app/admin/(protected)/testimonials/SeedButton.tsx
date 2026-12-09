'use client'

import { AdminSeedButton } from '@/components/admin/AdminSeedButton'
import { seedDefaultTestimonials } from './actions'

export function SeedButton() {
  return (
    <AdminSeedButton
      confirmTitle="Add missing starter testimonials?"
      confirmDescription="This safely appends any missing starter client reviews while keeping all of your existing testimonials untouched."
      confirmLabel="Add Missing Reviews"
      errorFallback="Failed to seed testimonials"
      onSeed={seedDefaultTestimonials}
      formatSuccess={({ added = 0 }) =>
        added > 0
          ? `Added ${added} missing starter testimonial${added === 1 ? '' : 's'}`
          : 'All 6 starter testimonials are already present'
      }
    />
  )
}
