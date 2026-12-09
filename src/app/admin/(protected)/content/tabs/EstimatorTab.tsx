'use client'

import { Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CURATED_ICON_CHOICES } from '@/lib/icons'
import type {
  EstimatorContent,
  EstimatorFeatureItem,
  EstimatorTimelineItem,
  EstimatorUseCaseItem,
} from '@/lib/content/defaults'

interface EstimatorTabProps {
  value: EstimatorContent
  onChange: (next: EstimatorContent) => void
  onRequestReset: () => void
}

export function EstimatorTab({ value, onChange, onRequestReset }: EstimatorTabProps) {
  const updateUseCase = (idx: number, patch: Partial<EstimatorUseCaseItem>) => {
    const next = value.use_cases.map((u, i) => (i === idx ? { ...u, ...patch } : u))
    onChange({ ...value, use_cases: next })
  }

  const updateFeature = (idx: number, patch: Partial<EstimatorFeatureItem>) => {
    const next = value.features.map((f, i) => (i === idx ? { ...f, ...patch } : f))
    onChange({ ...value, features: next })
  }

  const updateTimeline = (idx: number, patch: Partial<EstimatorTimelineItem>) => {
    const next = value.timelines.map((t, i) => (i === idx ? { ...t, ...patch } : t))
    onChange({ ...value, timelines: next })
  }

  return (
    <div className="adm-surface adm-card-pad space-y-7">
      <div className="border-b border-adm-border pb-3">
        <h2 className="text-base font-semibold text-adm-text">Project Estimator &amp; Pricing</h2>
        <p className="adm-hint">
          Configure the homepage estimator copy, use-case base prices, add-on fees, and timeline multipliers.
        </p>
      </div>

      {/* Heading */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="est-prefix" className="adm-label">
              Heading Prefix
            </label>
            <input
              id="est-prefix"
              value={value.title_prefix}
              onChange={(e) => onChange({ ...value, title_prefix: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="est-highlight" className="adm-label">
              Highlighted Heading
            </label>
            <input
              id="est-highlight"
              value={value.title_highlight}
              onChange={(e) => onChange({ ...value, title_highlight: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>
        <div className="space-y-1">
          <label htmlFor="est-subtitle" className="adm-label">
            Subtitle
          </label>
          <textarea
            id="est-subtitle"
            rows={2}
            value={value.subtitle}
            onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
            className="adm-input"
          />
        </div>
      </div>

      {/* Step 1: Use Cases */}
      <div className="space-y-3 pt-2 border-t border-adm-border">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-adm-text">Step 1: Use Cases &amp; Base Prices</h3>
            <p className="adm-hint">Options displayed in Step 1 of the quote calculator.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...value,
                use_cases: [
                  ...value.use_cases,
                  {
                    id: `use-case-${value.use_cases.length + 1}`,
                    label: 'Custom Voice System',
                    desc: 'Tailored AI agent and workflow architecture',
                    base: 2000,
                    icon: 'Cpu',
                  },
                ],
              })
            }
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Use Case
          </Button>
        </div>

        <div className="space-y-3">
          {value.use_cases.map((uc, idx) => (
            <div
              key={`${uc.id}-${idx}`}
              className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-3.5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5 space-y-1">
                  <label className="adm-label">Label</label>
                  <input
                    value={uc.label}
                    onChange={(e) => updateUseCase(idx, { label: e.target.value })}
                    className="adm-input"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <label className="adm-label">Base Price (USD)</label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={uc.base}
                    onChange={(e) => updateUseCase(idx, { base: Number(e.target.value) || 0 })}
                    className="adm-input"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <label className="adm-label">Icon</label>
                  <select
                    value={uc.icon}
                    onChange={(e) => updateUseCase(idx, { icon: e.target.value })}
                    className="adm-input"
                  >
                    {CURATED_ICON_CHOICES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.label} ({c.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-1 flex items-end justify-end">
                  {value.use_cases.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Remove ${uc.label}`}
                      onClick={() =>
                        onChange({
                          ...value,
                          use_cases: value.use_cases.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <label className="adm-label">Short Description</label>
                <input
                  value={uc.desc}
                  onChange={(e) => updateUseCase(idx, { desc: e.target.value })}
                  className="adm-input"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 2: Add-on Features */}
      <div className="space-y-3 pt-2 border-t border-adm-border">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-adm-text">Step 2: Add-On Features</h3>
            <p className="adm-hint">Optional integrations added to the base estimate.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...value,
                features: [
                  ...value.features,
                  {
                    id: `feature-${value.features.length + 1}`,
                    label: 'Custom Integration',
                    desc: 'Connect an additional external tool or API',
                    cost: 400,
                  },
                ],
              })
            }
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Feature
          </Button>
        </div>

        <div className="space-y-2.5">
          {value.features.map((feat, idx) => (
            <div
              key={`${feat.id}-${idx}`}
              className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4 space-y-1">
                <label className="adm-label">Feature Name</label>
                <input
                  value={feat.label}
                  onChange={(e) => updateFeature(idx, { label: e.target.value })}
                  className="adm-input"
                />
              </div>
              <div className="sm:col-span-5 space-y-1">
                <label className="adm-label">Description</label>
                <input
                  value={feat.desc}
                  onChange={(e) => updateFeature(idx, { desc: e.target.value })}
                  className="adm-input"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="adm-label">Cost (USD)</label>
                <input
                  type="number"
                  min={0}
                  step={25}
                  value={feat.cost}
                  onChange={(e) => updateFeature(idx, { cost: Number(e.target.value) || 0 })}
                  className="adm-input"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Remove ${feat.label}`}
                  onClick={() =>
                    onChange({
                      ...value,
                      features: value.features.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 3: Timelines */}
      <div className="space-y-3 pt-2 border-t border-adm-border">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-adm-text">Step 3: Timelines &amp; Multipliers</h3>
            <p className="adm-hint">Use 1.0 for standard, 1.35 for +35% rush, 0.9 for 10% savings.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...value,
                timelines: [
                  ...value.timelines,
                  {
                    id: `timeline-${value.timelines.length + 1}`,
                    label: 'Custom Timeline',
                    multiplier: 1.0,
                    note: '',
                  },
                ],
              })
            }
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Timeline
          </Button>
        </div>

        <div className="space-y-2.5">
          {value.timelines.map((tl, idx) => (
            <div
              key={`${tl.id}-${idx}`}
              className="rounded-xl border border-adm-border bg-adm-surface-2/40 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-5 space-y-1">
                <label className="adm-label">Label</label>
                <input
                  value={tl.label}
                  onChange={(e) => updateTimeline(idx, { label: e.target.value })}
                  className="adm-input"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="adm-label">Multiplier</label>
                <input
                  type="number"
                  min={0.25}
                  max={5}
                  step={0.05}
                  value={tl.multiplier}
                  onChange={(e) =>
                    updateTimeline(idx, { multiplier: Number(e.target.value) || 1 })
                  }
                  className="adm-input"
                />
              </div>
              <div className="sm:col-span-4 space-y-1">
                <label className="adm-label">Badge Note (optional)</label>
                <input
                  value={tl.note}
                  onChange={(e) => updateTimeline(idx, { note: e.target.value })}
                  className="adm-input"
                  placeholder="+35% priority sprint"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                {value.timelines.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Remove ${tl.label}`}
                    onClick={() =>
                      onChange({
                        ...value,
                        timelines: value.timelines.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 4: Proposal & Success Copy */}
      <div className="space-y-4 pt-2 border-t border-adm-border">
        <h3 className="text-sm font-semibold text-adm-text">Step 4: Proposal &amp; Confirmation Copy</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="est-prop-head" className="adm-label">
              Proposal Form Heading
            </label>
            <input
              id="est-prop-head"
              value={value.proposal_heading}
              onChange={(e) => onChange({ ...value, proposal_heading: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="est-submit" className="adm-label">
              Submit Button Label
            </label>
            <input
              id="est-submit"
              value={value.submit_label}
              onChange={(e) => onChange({ ...value, submit_label: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>
        <div className="space-y-1">
          <label htmlFor="est-prop-sub" className="adm-label">
            Proposal Form Subtext
          </label>
          <textarea
            id="est-prop-sub"
            rows={2}
            value={value.proposal_subtext}
            onChange={(e) => onChange({ ...value, proposal_subtext: e.target.value })}
            className="adm-input"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="est-success-head" className="adm-label">
              Success Heading
            </label>
            <input
              id="est-success-head"
              value={value.success_heading}
              onChange={(e) => onChange({ ...value, success_heading: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="est-success-sub" className="adm-label">
              Success Message
            </label>
            <input
              id="est-success-sub"
              value={value.success_subtext}
              onChange={(e) => onChange({ ...value, success_subtext: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onRequestReset}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Project Estimator to defaults
      </button>
    </div>
  )
}
