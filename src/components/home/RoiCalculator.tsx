"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Zap, Users, Calculator, ArrowUpRight } from "lucide-react";
import { defaultRoiContent, type RoiCalculatorContent } from "@/lib/content/defaults";
import { trackEvent } from "@/lib/analytics";

export default function RoiCalculator({ content }: { content?: RoiCalculatorContent }) {
  const cfg = { ...defaultRoiContent, ...(content || {}) };
  const [calls, setCalls] = useState(cfg.default_calls);
  const [tasks, setTasks] = useState(cfg.default_tasks);
  const [wage, setWage] = useState(cfg.default_wage);

  const workingDays = cfg.working_days || 22;
  const callHours = (calls * (cfg.minutes_per_call || 3)) / 60;
  const taskHours = (tasks * (cfg.minutes_per_task || 5)) / 60;
  const monthlyHumanHours = (callHours + taskHours) * workingDays;
  const overheadMultiplier = 1 + (cfg.human_overhead_pct ?? 25) / 100;
  const computedHumanCost = monthlyHumanHours * wage * overheadMultiplier;

  const voiceCostPerDay = calls * (cfg.minutes_per_call || 3) * (cfg.voice_cost_per_min ?? 0.18);
  const workflowCostPerDay = tasks * (cfg.workflow_cost_per_run ?? 0.02);
  const computedAiCost = (voiceCostPerDay + workflowCostPerDay) * workingDays;
  const computedSavings = computedHumanCost - computedAiCost;

  const humanCost = Math.round(computedHumanCost);
  const aiCost = Math.round(computedAiCost);
  const savings = Math.round(computedSavings > 0 ? computedSavings : 0);
  const yearlySavings = Math.round(computedSavings > 0 ? computedSavings * 12 : 0);
  const aiRatioPercent = Math.min(100, Math.round((aiCost / (humanCost || 1)) * 100));

  return (
    <section
      id="roi-calculator"
      className="relative py-24 bg-white dark:bg-black text-gray-900 dark:text-white overflow-hidden border-t border-black/5 dark:border-zinc-900 transition-colors duration-300"
    >
      {/* Background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] opacity-15 dark:opacity-10 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-0 bg-blue-500 blur-3xl rounded-full" />
      </div>

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 z-10 max-w-[1400px]">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-flex items-center rounded-full bg-blue-600/10 dark:bg-blue-500/10 px-3 py-1 text-sm font-medium text-blue-700 dark:text-blue-400 ring-1 ring-inset ring-blue-600/20 dark:ring-blue-500/20 mb-4">
            <Calculator className="w-3.5 h-3.5 mr-2" aria-hidden="true" />
            {cfg.badge}
          </span>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gray-950 dark:text-white mb-4">
            {cfg.title_prefix}{" "}
            {cfg.title_highlight && (
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-600 dark:from-white dark:to-blue-400">
                {cfg.title_highlight}
              </span>
            )}
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            {cfg.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Sliders Area */}
          <div className="lg:col-span-7 bg-gray-50 dark:bg-zinc-950/60 backdrop-blur-xl border border-black/10 dark:border-zinc-800 p-6 sm:p-8 rounded-2xl flex flex-col justify-between shadow-sm dark:shadow-none">
            <div className="space-y-8">
              {/* Slider 1: Calls */}
              <div className="space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <label htmlFor="roi-calls-slider" className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Daily Customer Calls &amp; Inquiries
                  </label>
                  <span className="text-lg font-bold text-blue-700 dark:text-blue-400">
                    {calls} <span className="text-xs text-gray-600 dark:text-gray-400">calls/day</span>
                  </span>
                </div>
                <input
                  id="roi-calls-slider"
                  type="range"
                  min="10"
                  max="1000"
                  step="10"
                  value={calls}
                  aria-valuetext={`${calls} phone calls per day`}
                  onChange={(e) => setCalls(Number(e.target.value))}
                  className="w-full h-2.5 bg-gray-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500"
                />
                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span>10 calls</span>
                  <span>1,000 calls</span>
                </div>
              </div>

              {/* Slider 2: CRM Tasks */}
              <div className="space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <label htmlFor="roi-tasks-slider" className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Daily CRM &amp; Data-Entry Tasks
                  </label>
                  <span className="text-lg font-bold text-blue-700 dark:text-blue-400">
                    {tasks} <span className="text-xs text-gray-600 dark:text-gray-400">tasks/day</span>
                  </span>
                </div>
                <input
                  id="roi-tasks-slider"
                  type="range"
                  min="5"
                  max="500"
                  step="5"
                  value={tasks}
                  aria-valuetext={`${tasks} CRM tasks per day`}
                  onChange={(e) => setTasks(Number(e.target.value))}
                  className="w-full h-2.5 bg-gray-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500"
                />
                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span>5 tasks (CRM, invoicing, sync)</span>
                  <span>500 tasks</span>
                </div>
              </div>

              {/* Slider 3: Hourly Wage */}
              <div className="space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <label htmlFor="roi-wage-slider" className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Human Employee Hourly Wage
                  </label>
                  <span className="text-lg font-bold text-blue-700 dark:text-blue-400">${wage}/hr</span>
                </div>
                <input
                  id="roi-wage-slider"
                  type="range"
                  min="12"
                  max="50"
                  step="1"
                  value={wage}
                  aria-valuetext={`$${wage} per hour`}
                  onChange={(e) => setWage(Number(e.target.value))}
                  className="w-full h-2.5 bg-gray-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500"
                />
                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span>$12/hr</span>
                  <span>$50/hr</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-black/10 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-600 dark:text-gray-400">
              <div className="flex items-center">
                <Users className="w-4 h-4 mr-2 text-gray-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                {cfg.overhead_note}
              </div>
              <div className="flex items-center">
                <Zap className="w-4 h-4 mr-2 text-gray-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                {cfg.ai_cost_note}
              </div>
            </div>
          </div>

          {/* Results Area */}
          <div className="lg:col-span-5 bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/30 dark:to-zinc-950 border border-blue-500/25 p-6 sm:p-8 rounded-2xl flex flex-col justify-between relative overflow-hidden shadow-sm dark:shadow-none">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />

            <div aria-live="polite">
              <div className="text-sm font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-2">
                Estimated Monthly Savings
              </div>
              <div className="text-4xl sm:text-5xl font-black text-gray-950 dark:text-white tracking-tight mb-1 flex flex-wrap items-baseline gap-x-2">
                <span>${savings.toLocaleString()}</span>
                <span className="text-base font-normal text-gray-600 dark:text-gray-400">/ month</span>
              </div>
              <div className="text-sm text-emerald-700 dark:text-emerald-400 font-semibold flex items-center mb-8">
                <ArrowUpRight className="w-4 h-4 mr-1 shrink-0" aria-hidden="true" />
                Save ${yearlySavings.toLocaleString()} / year
              </div>

              {/* Comparative bars */}
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 gap-2">
                    <span>Manual Human Cost</span>
                    <span>${humanCost.toLocaleString()}/mo</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-zinc-900 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-red-600/85 dark:bg-red-500/80 h-full rounded-full w-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 gap-2">
                    <span>AI &amp; Workflow Automation Cost</span>
                    <span className="text-blue-700 dark:text-blue-400">${aiCost.toLocaleString()}/mo</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-zinc-900 h-2.5 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${aiRatioPercent}%` }}
                      className="bg-blue-600 dark:bg-blue-500 h-full rounded-full transition-[width] duration-300 ease-out"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-black/10 dark:border-zinc-800/80">
              <Link
                href="/#consultation"
                onClick={() => {
                  const summary = `ROI Calculator Context: ~${calls} phone calls/day and ~${tasks} CRM tasks/day at $${wage}/hr (projected savings: ~$${savings.toLocaleString()}/mo or $${yearlySavings.toLocaleString()}/yr). I'd like to discuss automating this workflow.`;
                  try {
                    window.sessionStorage.setItem("consultation_prefill", summary);
                    window.dispatchEvent(new CustomEvent("consultation:prefill", { detail: summary }));
                  } catch {
                    // ignore storage issues
                  }
                  trackEvent("roi_calculated", `${calls}c-${tasks}t`, savings);
                }}
                className="w-full inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 transition-all shadow-lg hover:shadow-blue-500/20 group"
              >
                <span>{cfg.cta_label}</span>
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </Link>
              <p className="text-center text-xs text-gray-600 dark:text-gray-400 mt-3">
                {cfg.cta_footnote}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
