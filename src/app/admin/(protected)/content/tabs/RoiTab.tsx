'use client'

import { RotateCcw } from 'lucide-react'
import { AdminNumericInput } from '@/components/admin/AdminNumericInput'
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
            <AdminNumericInput
              id="roi-calls"
              min={10}
              max={1000}
              step={10}
              fallback={10}
              value={value.default_calls}
              onChange={(default_calls) => onChange({ ...value, default_calls })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-tasks" className="adm-label">
              Default Tasks / Day (5–500)
            </label>
            <AdminNumericInput
              id="roi-tasks"
              min={5}
              max={500}
              step={5}
              fallback={5}
              value={value.default_tasks}
              onChange={(default_tasks) => onChange({ ...value, default_tasks })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-wage" className="adm-label">
              Default Hourly Wage (12–50)
            </label>
            <AdminNumericInput
              id="roi-wage"
              min={12}
              max={50}
              step={1}
              fallback={12}
              value={value.default_wage}
              onChange={(default_wage) => onChange({ ...value, default_wage })}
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
            <AdminNumericInput
              id="roi-days"
              min={1}
              max={31}
              fallback={22}
              value={value.working_days}
              onChange={(working_days) => onChange({ ...value, working_days })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-call-min" className="adm-label">
              Avg Minutes / Call
            </label>
            <AdminNumericInput
              id="roi-call-min"
              min={0.5}
              max={60}
              step={0.5}
              fallback={3}
              value={value.minutes_per_call}
              onChange={(minutes_per_call) => onChange({ ...value, minutes_per_call })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-task-min" className="adm-label">
              Avg Minutes / Task
            </label>
            <AdminNumericInput
              id="roi-task-min"
              min={0.5}
              max={120}
              step={0.5}
              fallback={5}
              value={value.minutes_per_task}
              onChange={(minutes_per_task) => onChange({ ...value, minutes_per_task })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-overhead" className="adm-label">
              Human Overhead (%)
            </label>
            <AdminNumericInput
              id="roi-overhead"
              min={0}
              max={200}
              fallback={0}
              value={value.human_overhead_pct}
              onChange={(human_overhead_pct) => onChange({ ...value, human_overhead_pct })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-voice-cost" className="adm-label">
              AI Voice Cost ($ / min)
            </label>
            <AdminNumericInput
              id="roi-voice-cost"
              min={0}
              max={10}
              step={0.01}
              fallback={0}
              value={value.voice_cost_per_min}
              onChange={(voice_cost_per_min) => onChange({ ...value, voice_cost_per_min })}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="roi-workflow-cost" className="adm-label">
              Workflow Cost ($ / run)
            </label>
            <AdminNumericInput
              id="roi-workflow-cost"
              min={0}
              max={10}
              step={0.01}
              fallback={0}
              value={value.workflow_cost_per_run}
              onChange={(workflow_cost_per_run) => onChange({ ...value, workflow_cost_per_run })}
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
