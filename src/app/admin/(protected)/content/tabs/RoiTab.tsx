'use client'

import { RotateCcw } from 'lucide-react'
import type { RoiCalculatorContent } from '@/lib/content/defaults'

interface RoiTabProps {
  value: RoiCalculatorContent
  onChange: (next: RoiCalculatorContent) => void
  onRequestReset: () => void
}

export function RoiTab({ value, onChange, onRequestReset }: RoiTabProps) {
  return (
    <div className="adm-surface adm-card-pad space-y-6">
      <div className="border-b border-adm-border pb-3">
        <h2 className="text-base font-semibold text-adm-text">ROI &amp; Savings Calculator</h2>
        <p className="adm-hint">
          Customize headline copy, initial slider positions, and the underlying human vs. AI cost assumptions.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="roi-badge" className="adm-label">
            Pill Badge Text
          </label>
          <input
            id="roi-badge"
            value={value.badge}
            onChange={(e) => onChange({ ...value, badge: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="roi-prefix" className="adm-label">
              Heading Prefix
            </label>
            <input
              id="roi-prefix"
              value={value.title_prefix}
              onChange={(e) => onChange({ ...value, title_prefix: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-highlight" className="adm-label">
              Highlighted Heading
            </label>
            <input
              id="roi-highlight"
              value={value.title_highlight}
              onChange={(e) => onChange({ ...value, title_highlight: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="roi-subtitle" className="adm-label">
            Subtitle
          </label>
          <textarea
            id="roi-subtitle"
            rows={2}
            value={value.subtitle}
            onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
            className="adm-input"
          />
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-adm-border">
        <h3 className="text-sm font-semibold text-adm-text">Default Slider Values</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="roi-calls" className="adm-label">
              Default Calls / Day (10–1000)
            </label>
            <input
              id="roi-calls"
              type="number"
              min={10}
              max={1000}
              step={10}
              value={value.default_calls}
              onChange={(e) =>
                onChange({ ...value, default_calls: Number(e.target.value) || 10 })
              }
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-tasks" className="adm-label">
              Default Tasks / Day (5–500)
            </label>
            <input
              id="roi-tasks"
              type="number"
              min={5}
              max={500}
              step={5}
              value={value.default_tasks}
              onChange={(e) =>
                onChange({ ...value, default_tasks: Number(e.target.value) || 5 })
              }
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-wage" className="adm-label">
              Default Hourly Wage (12–50)
            </label>
            <input
              id="roi-wage"
              type="number"
              min={12}
              max={50}
              step={1}
              value={value.default_wage}
              onChange={(e) =>
                onChange({ ...value, default_wage: Number(e.target.value) || 12 })
              }
              className="adm-input"
            />
          </div>
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-adm-border">
        <h3 className="text-sm font-semibold text-adm-text">Cost Model Assumptions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="roi-days" className="adm-label">
              Working Days / Month
            </label>
            <input
              id="roi-days"
              type="number"
              min={1}
              max={31}
              value={value.working_days}
              onChange={(e) =>
                onChange({ ...value, working_days: Number(e.target.value) || 22 })
              }
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-call-min" className="adm-label">
              Avg Minutes / Call
            </label>
            <input
              id="roi-call-min"
              type="number"
              min={0.5}
              max={60}
              step={0.5}
              value={value.minutes_per_call}
              onChange={(e) =>
                onChange({ ...value, minutes_per_call: Number(e.target.value) || 3 })
              }
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-task-min" className="adm-label">
              Avg Minutes / Task
            </label>
            <input
              id="roi-task-min"
              type="number"
              min={0.5}
              max={120}
              step={0.5}
              value={value.minutes_per_task}
              onChange={(e) =>
                onChange({ ...value, minutes_per_task: Number(e.target.value) || 5 })
              }
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-overhead" className="adm-label">
              Human Overhead (%)
            </label>
            <input
              id="roi-overhead"
              type="number"
              min={0}
              max={200}
              value={value.human_overhead_pct}
              onChange={(e) =>
                onChange({ ...value, human_overhead_pct: Number(e.target.value) || 0 })
              }
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-voice-cost" className="adm-label">
              AI Voice Cost ($ / min)
            </label>
            <input
              id="roi-voice-cost"
              type="number"
              min={0}
              max={10}
              step={0.01}
              value={value.voice_cost_per_min}
              onChange={(e) =>
                onChange({ ...value, voice_cost_per_min: Number(e.target.value) || 0 })
              }
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-workflow-cost" className="adm-label">
              Workflow Cost ($ / run)
            </label>
            <input
              id="roi-workflow-cost"
              type="number"
              min={0}
              max={10}
              step={0.01}
              value={value.workflow_cost_per_run}
              onChange={(e) =>
                onChange({ ...value, workflow_cost_per_run: Number(e.target.value) || 0 })
              }
              className="adm-input"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 pt-2 border-t border-adm-border">
        <h3 className="text-sm font-semibold text-adm-text">Footnotes &amp; Call to Action</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="roi-overhead-note" className="adm-label">
              Human Overhead Footnote
            </label>
            <input
              id="roi-overhead-note"
              value={value.overhead_note}
              onChange={(e) => onChange({ ...value, overhead_note: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-ai-note" className="adm-label">
              AI Cost Footnote
            </label>
            <input
              id="roi-ai-note"
              value={value.ai_cost_note}
              onChange={(e) => onChange({ ...value, ai_cost_note: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-cta" className="adm-label">
              CTA Button Label
            </label>
            <input
              id="roi-cta"
              value={value.cta_label}
              onChange={(e) => onChange({ ...value, cta_label: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-cta-foot" className="adm-label">
              CTA Subtext
            </label>
            <input
              id="roi-cta-foot"
              value={value.cta_footnote}
              onChange={(e) => onChange({ ...value, cta_footnote: e.target.value })}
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
        Reset ROI Calculator to defaults
      </button>
    </div>
  )
}
