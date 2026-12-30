'use client'

import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ChatbotQuickReply, ChromeContent, NavLinkItem } from '@/lib/content/defaults'

interface ChromeTabProps {
  value: ChromeContent
  onChange: (next: ChromeContent) => void
  onRequestReset: () => void
}

function LinkListEditor({
  title,
  hint,
  items,
  minItems = 0,
  onChange,
}: {
  title: string
  hint: string
  items: NavLinkItem[]
  minItems?: number
  onChange: (next: NavLinkItem[]) => void
}) {
  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta
    if (target < 0 || target >= items.length) return
    const copy = [...items]
    const [removed] = copy.splice(idx, 1)
    copy.splice(target, 0, removed)
    onChange(copy)
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-adm-text">{title}</h4>
          <p className="adm-hint">{hint}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...items, { label: 'New Link', href: '/' }])}
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Link
        </Button>
      </div>

      <div className="space-y-2">
        {items.map((link, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-adm-border bg-adm-surface-2/40 p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
          >
            <input
              aria-label={`${title} label ${idx + 1}`}
              value={link.label}
              onChange={(e) =>
                onChange(items.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))
              }
              className="adm-input sm:col-span-4"
              placeholder="Label"
            />
            <input
              aria-label={`${title} URL ${idx + 1}`}
              value={link.href}
              onChange={(e) =>
                onChange(items.map((it, i) => (i === idx ? { ...it, href: e.target.value } : it)))
              }
              className="adm-input sm:col-span-6 font-mono text-xs"
              placeholder="/playground or https://..."
            />
            <div className="sm:col-span-2 flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={idx === 0}
                aria-label={`Move ${link.label} up`}
                onClick={() => move(idx, -1)}
                className="h-8 w-8"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={idx === items.length - 1}
                aria-label={`Move ${link.label} down`}
                onClick={() => move(idx, 1)}
                className="h-8 w-8"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </Button>
              {items.length > minItems && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Remove ${link.label}`}
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                  className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ChromeTab({ value, onChange, onRequestReset }: ChromeTabProps) {
  return (
    <div className="adm-surface adm-card-pad space-y-7">
      <div className="border-b border-adm-border pb-3">
        <h2 className="text-base font-semibold text-adm-text">
          Navbar, Footer &amp; Floating Chatbot
        </h2>
        <p className="adm-hint">
          Applies globally across the homepage and every public page. Brand name, copyright, and social URLs live in Admin → Settings.
        </p>
      </div>

      {/* Navbar */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">Navigation Bar</h3>
        <div className="space-y-1 max-w-md">
          <label htmlFor="chrome-nav-cta" className="adm-label">
            Navbar Primary CTA Label
          </label>
          <input
            id="chrome-nav-cta"
            value={value.navbar_cta_label}
            onChange={(e) => onChange({ ...value, navbar_cta_label: e.target.value })}
            className="adm-input"
          />
        </div>

        <LinkListEditor
          title="Top Navigation Links"
          hint="Use relative paths (/solutions, /about, /playground) or full https:// URLs."
          items={value.nav_links}
          minItems={1}
          onChange={(next) => onChange({ ...value, nav_links: next })}
        />
      </div>

      {/* Footer */}
      <div className="space-y-5 pt-4 border-t border-adm-border">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">Footer</h3>

        <div className="space-y-1">
          <label htmlFor="chrome-footer-tagline" className="adm-label">
            Brand Tagline (below logo)
          </label>
          <textarea
            id="chrome-footer-tagline"
            rows={2}
            value={value.footer_tagline}
            onChange={(e) => onChange({ ...value, footer_tagline: e.target.value })}
            className="adm-input"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="chrome-sol-heading" className="adm-label">
              Column 1 Heading
            </label>
            <input
              id="chrome-sol-heading"
              value={value.footer_solutions_heading}
              onChange={(e) => onChange({ ...value, footer_solutions_heading: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="chrome-exp-heading" className="adm-label">
              Column 2 Heading
            </label>
            <input
              id="chrome-exp-heading"
              value={value.footer_explore_heading}
              onChange={(e) => onChange({ ...value, footer_explore_heading: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>

        <LinkListEditor
          title="Footer Column 1 Links"
          hint="Links shown under the first footer menu column."
          items={value.footer_solutions_links}
          onChange={(next) => onChange({ ...value, footer_solutions_links: next })}
        />

        <LinkListEditor
          title="Footer Column 2 Links"
          hint="Links shown under the second footer menu column."
          items={value.footer_explore_links}
          onChange={(next) => onChange({ ...value, footer_explore_links: next })}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="chrome-cta-head" className="adm-label">
              CTA Column Heading
            </label>
            <input
              id="chrome-cta-head"
              value={value.footer_cta_heading}
              onChange={(e) => onChange({ ...value, footer_cta_heading: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="chrome-cta-sub" className="adm-label">
              CTA Column Subtext
            </label>
            <input
              id="chrome-cta-sub"
              value={value.footer_cta_subtext}
              onChange={(e) => onChange({ ...value, footer_cta_subtext: e.target.value })}
              className="adm-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="chrome-cta-btn" className="adm-label">
              CTA Button Label
            </label>
            <input
              id="chrome-cta-btn"
              value={value.footer_cta_label}
              onChange={(e) => onChange({ ...value, footer_cta_label: e.target.value })}
              className="adm-input"
            />
          </div>
        </div>
      </div>

      {/* Floating Chatbot */}
      <div className="space-y-4 pt-4 border-t border-adm-border">
        <h3 className="text-sm font-bold uppercase tracking-wider text-adm-muted">
          Floating AI Chatbot
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="chrome-bot-title" className="adm-label">
              Chatbot Header Title
            </label>
            <input
              id="chrome-bot-title"
              value={value.chatbot_title}
              onChange={(e) => onChange({ ...value, chatbot_title: e.target.value })}
              className="adm-input"
              placeholder="AI Automation Assistant"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="chrome-bot-subtitle" className="adm-label">
              Chatbot Header Subtitle
            </label>
            <input
              id="chrome-bot-subtitle"
              value={value.chatbot_subtitle}
              onChange={(e) => onChange({ ...value, chatbot_subtitle: e.target.value })}
              className="adm-input"
              placeholder="Voice & Workflow Engineering"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="chrome-bot-welcome" className="adm-label">
            Welcome Greeting Message
          </label>
          <textarea
            id="chrome-bot-welcome"
            rows={3}
            value={value.chatbot_welcome_message}
            onChange={(e) => onChange({ ...value, chatbot_welcome_message: e.target.value })}
            className="adm-input"
          />
          <p className="adm-hint">
            Internal routes like /playground or /portfolio automatically render as clickable links.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-adm-text">Quick-Reply Prompt Chips</h4>
              <p className="adm-hint">One-tap starter prompts shown when visitors open the chat widget.</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({
                  ...value,
                  chatbot_quick_replies: [
                    ...value.chatbot_quick_replies,
                    { text: 'Ask about pricing & rollout timeline', type: 'voice' },
                  ],
                })
              }
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Add Prompt
            </Button>
          </div>

          <div className="space-y-2">
            {value.chatbot_quick_replies.map((chip, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-adm-border bg-adm-surface-2/40 p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <input
                  aria-label={`Chatbot quick reply ${idx + 1}`}
                  value={chip.text}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      chatbot_quick_replies: value.chatbot_quick_replies.map((c, i) =>
                        i === idx ? { ...c, text: e.target.value } : c
                      ),
                    })
                  }
                  className="adm-input sm:col-span-8"
                />
                <select
                  aria-label={`Chatbot quick reply type ${idx + 1}`}
                  value={chip.type}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      chatbot_quick_replies: value.chatbot_quick_replies.map((c, i) =>
                        i === idx
                          ? { ...c, type: e.target.value as ChatbotQuickReply['type'] }
                          : c
                      ),
                    })
                  }
                  className="adm-input sm:col-span-3"
                >
                  <option value="voice">Voice AI</option>
                  <option value="tech">Workflows / Tech</option>
                  <option value="crm">CRM Integration</option>
                  <option value="lead">Book Audit / Lead</option>
                </select>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Remove prompt ${idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...value,
                        chatbot_quick_replies: value.chatbot_quick_replies.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="h-8 w-8 text-adm-danger-text hover:bg-adm-danger-bg hover:border-adm-danger-border"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onRequestReset}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-adm-muted hover:text-adm-text transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Navbar, Footer &amp; Chatbot to defaults
      </button>
    </div>
  )
}
