'use client'

import React, { useId, useState } from 'react'
import { LayoutGrid, List, Columns3, Table2 } from 'lucide-react'

/* ============================================================================
   Shared SVG Geometry Helpers (Catmull-Rom smooth paths)
   ============================================================================ */

interface Point {
  x: number
  y: number
}

function buildSmoothPath(points: Point[], tension = 0.24): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]

    const cp1x = p1.x + (p2.x - p0.x) * tension
    const cp1y = p1.y + (p2.y - p0.y) * tension
    const cp2x = p2.x - (p3.x - p1.x) * tension
    const cp2y = p2.y - (p3.y - p1.y) * tension

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}

function formatShortDate(isoDay: string): string {
  const parts = isoDay.split('-')
  if (parts.length !== 3) return isoDay
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const m = Number(parts[1]) - 1
  const d = Number(parts[2])
  if (m < 0 || m > 11 || Number.isNaN(d)) return isoDay
  return `${monthNames[m]} ${d}`
}

/* ============================================================================
   1. Mini KPI Sparkline (smooth gradient area curve inside KPI cards)
   ============================================================================ */

export function KpiSparkline({
  values,
  stroke = '#3b82f6',
  className = 'w-24 h-10',
}: {
  values: number[]
  stroke?: string
  className?: string
}) {
  const uid = useId().replace(/:/g, '')
  const safeValues = values.length >= 2 ? values : [0, 0, 1, 1]
  const w = 120
  const h = 44
  const padX = 4
  const padY = 6
  const maxVal = Math.max(1, ...safeValues)
  const minVal = Math.min(0, ...safeValues)
  const range = Math.max(1, maxVal - minVal)

  const pts: Point[] = safeValues.map((v, i) => ({
    x: padX + (i / (safeValues.length - 1)) * (w - padX * 2),
    y: padY + (1 - (v - minVal) / range) * (h - padY * 2),
  }))

  const linePath = buildSmoothPath(pts, 0.22)
  const last = pts[pts.length - 1]
  const first = pts[0]
  const areaPath = `${linePath} L ${last.x.toFixed(2)} ${h} L ${first.x.toFixed(2)} ${h} Z`

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.34" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${uid})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3.2" fill={stroke} />
      <circle cx={last.x} cy={last.y} r="6.5" fill={stroke} fillOpacity="0.22" />
    </svg>
  )
}

/* ============================================================================
   2. 14-Day Lead Velocity Smooth Area Chart (interactive crosshair + tooltip)
   ============================================================================ */

export function LeadVelocityAreaChart({
  data,
}: {
  data: Array<{ date: string; count: number }>
}) {
  const uid = useId().replace(/:/g, '')
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const safeData =
    data.length >= 2
      ? data
      : [
          { date: 'Start', count: 0 },
          { date: 'Today', count: 0 },
        ]

  const w = 440
  const h = 160
  const padLeft = 28
  const padRight = 12
  const padTop = 18
  const padBottom = 26
  const plotW = w - padLeft - padRight
  const plotH = h - padTop - padBottom

  const rawMax = Math.max(...safeData.map((d) => d.count))
  const yMax = Math.max(4, Math.ceil(rawMax * 1.25))
  const totalLeads = safeData.reduce((s, d) => s + d.count, 0)
  const peakBucket = safeData.reduce(
    (best, cur) => (cur.count > best.count ? cur : best),
    safeData[0]
  )

  const pts: Point[] = safeData.map((bucket, idx) => ({
    x: padLeft + (idx / (safeData.length - 1)) * plotW,
    y: padTop + (1 - bucket.count / yMax) * plotH,
  }))

  const linePath = buildSmoothPath(pts, 0.2)
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${(padTop + plotH).toFixed(2)} L ${pts[0].x.toFixed(2)} ${(padTop + plotH).toFixed(2)} Z`

  const yTicks = [0, Math.round(yMax / 2), yMax]
  const activeIdx = hoverIdx !== null ? hoverIdx : safeData.length - 1
  const activeBucket = safeData[activeIdx]
  const activePt = pts[activeIdx]
  const midIdx = Math.floor(safeData.length / 2)

  return (
    <div className="space-y-3">
      {/* Interactive callout summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-adm-accent/30 bg-adm-accent-soft px-2.5 py-0.5 font-semibold text-adm-accent adm-num">
            {activeBucket ? formatShortDate(activeBucket.date) : '—'}:{' '}
            {activeBucket ? activeBucket.count : 0} lead
            {activeBucket?.count === 1 ? '' : 's'}
          </span>
          <span className="text-[11px] text-adm-subtle hidden sm:inline adm-num">
            14d total: <strong className="text-adm-text">{totalLeads}</strong>
          </span>
        </div>
        <span className="text-[11px] text-adm-subtle adm-num">
          Peak: <strong className="text-adm-text">{peakBucket?.count ?? 0}</strong>/day
        </span>
      </div>

      {/* SVG Canvas */}
      <div
        className="relative w-full"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-40 overflow-visible select-none"
          role="img"
          aria-label={`14-day lead velocity chart with ${totalLeads} total leads`}
        >
          <defs>
            <linearGradient id={`vel-area-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--adm-accent)" stopOpacity="0.38" />
              <stop offset="70%" stopColor="var(--adm-accent)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--adm-accent)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`vel-line-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="50%" stopColor="var(--adm-accent)" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
          </defs>

          {/* Horizontal dashed gridlines & Y labels */}
          {yTicks.map((tick) => {
            const y = padTop + (1 - tick / yMax) * plotH
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={w - padRight}
                  y1={y}
                  y2={y}
                  stroke="var(--adm-border)"
                  strokeDasharray={tick === 0 ? undefined : '3 4'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 7}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--adm-subtle)"
                  fontSize="10"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {/* Area & Line */}
          <path d={areaPath} fill={`url(#vel-area-${uid})`} />
          <path
            d={linePath}
            fill="none"
            stroke={`url(#vel-line-${uid})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vertical active crosshair */}
          {activePt && (
            <line
              x1={activePt.x}
              x2={activePt.x}
              y1={padTop}
              y2={padTop + plotH}
              stroke="var(--adm-accent)"
              strokeOpacity="0.35"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
          )}

          {/* Data nodes */}
          {pts.map((pt, idx) => {
            const isActive = idx === activeIdx
            const hasCount = safeData[idx].count > 0
            return (
              <g key={safeData[idx].date}>
                {isActive && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="8"
                    fill="var(--adm-accent)"
                    fillOpacity="0.22"
                  />
                )}
                {(isActive || hasCount) && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 4.2 : 2.6}
                    fill={isActive ? 'var(--adm-surface)' : 'var(--adm-accent)'}
                    stroke="var(--adm-accent)"
                    strokeWidth={isActive ? 2.4 : 1.5}
                  />
                )}
              </g>
            )
          })}

          {/* X-axis key date labels */}
          {[0, midIdx, safeData.length - 1].map((idx) => {
            const pt = pts[idx]
            if (!pt) return null
            return (
              <text
                key={idx}
                x={pt.x}
                y={h - 6}
                textAnchor={idx === 0 ? 'start' : idx === safeData.length - 1 ? 'end' : 'middle'}
                fill="var(--adm-subtle)"
                fontSize="10"
              >
                {formatShortDate(safeData[idx].date)}
              </text>
            )
          })}

          {/* Invisible wide hit columns for effortless hovering */}
          {pts.map((pt, idx) => {
            const colW = plotW / safeData.length
            return (
              <rect
                key={`hit-${safeData[idx].date}`}
                x={Math.max(padLeft, pt.x - colW / 2)}
                y={padTop - 4}
                width={colW}
                height={plotH + 10}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
}

/* ============================================================================
   3. Tapered Visual SVG Conversion Funnel Graphic
   ============================================================================ */

export interface FunnelStage {
  label: string
  sublabel: string
  value: number
  color: string
  glowClass: string
}

export function ConversionFunnelGraphic({ stages }: { stages: FunnelStage[] }) {
  const uid = useId().replace(/:/g, '')
  const maxVal = Math.max(1, ...stages.map((s) => s.value))

  // Compute smooth visual bar heights (scaled with minimum visual presence)
  const heights = stages.map((s) =>
    s.value === 0 ? 18 : Math.max(26, Math.round((s.value / maxVal) * 78))
  )

  const w = 480
  const h = 92
  const segW = w / stages.length

  return (
    <div className="space-y-3.5">
      {/* Tapered SVG Ribbon Graphic */}
      <div className="relative rounded-xl border border-adm-border bg-adm-surface-2/40 px-3 py-2 overflow-hidden">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-20"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <defs>
            {stages.map((stage, i) => (
              <linearGradient
                key={stage.label}
                id={`funnel-seg-${uid}-${i}`}
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <stop offset="0%" stopColor={stage.color} stopOpacity="0.82" />
                <stop
                  offset="100%"
                  stopColor={stages[Math.min(stages.length - 1, i + 1)].color}
                  stopOpacity="0.45"
                />
              </linearGradient>
            ))}
          </defs>

          {stages.map((stage, i) => {
            const x1 = i * segW + 4
            const x2 = (i + 1) * segW - 4
            const h1 = heights[i]
            const h2 = i < stages.length - 1 ? heights[i + 1] : Math.max(16, h1 * 0.82)
            const y1Top = (h - h1) / 2
            const y1Bot = y1Top + h1
            const y2Top = (h - h2) / 2
            const y2Bot = y2Top + h2
            const midX = (x1 + x2) / 2

            const path = `
              M ${x1} ${y1Top}
              C ${midX} ${y1Top}, ${midX} ${y2Top}, ${x2} ${y2Top}
              L ${x2} ${y2Bot}
              C ${midX} ${y2Bot}, ${midX} ${y1Bot}, ${x1} ${y1Bot}
              Z
            `
            return (
              <g key={stage.label}>
                <path d={path} fill={`url(#funnel-seg-${uid}-${i})`} />
                <line
                  x1={x1}
                  x2={x1}
                  y1={y1Top}
                  y2={y1Bot}
                  stroke={stage.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            )
          })}
        </svg>
      </div>

      {/* Stage Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {stages.map((stage, idx) => {
          const prev = idx > 0 ? stages[idx - 1].value : null
          const stepRate =
            prev && prev > 0 ? Math.min(100, Math.round((stage.value / prev) * 100)) : null
          return (
            <div
              key={stage.label}
              className="rounded-xl border border-adm-border bg-adm-surface-2/50 p-3 flex flex-col justify-between gap-2 relative overflow-hidden"
            >
              <div
                className="absolute inset-x-0 top-0 h-[2px]"
                style={{ backgroundColor: stage.color }}
              />
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-adm-muted truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: stage.color }}
                  />
                  <span className="truncate">{stage.label}</span>
                </span>
                {stepRate !== null && (
                  <span className="text-[10px] font-semibold text-adm-subtle adm-num shrink-0">
                    {stepRate}%
                  </span>
                )}
              </div>
              <div>
                <p className="text-2xl font-bold text-adm-text adm-num leading-none">
                  {stage.value.toLocaleString()}
                </p>
                <p className="text-[10px] text-adm-subtle mt-1 truncate">{stage.sublabel}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ============================================================================
   4. Interactive Multi-Segment Donut Chart (Content Distribution / Sources)
   ============================================================================ */

export interface DonutSlice {
  label: string
  value: number
  color: string
  href?: string
}

export function InteractiveDonutChart({
  slices,
  centerLabel = 'Total Assets',
  size = 164,
  thickness = 18,
}: {
  slices: DonutSlice[]
  centerLabel?: string
  size?: number
  thickness?: number
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  const cx = size / 2
  const cy = size / 2

  const segments = slices.reduce<
    Array<{
      slice: DonutSlice
      index: number
      dashLen: number
      dashOffset: number
      pct: number
    }>
  >((acc, slice, index) => {
    const prevUsed = acc.reduce((s, item) => s + item.dashLen, 0)
    const ratio = total > 0 ? slice.value / total : 0
    const rawLen = ratio * circumference
    const gap = total > 0 && slices.filter((s) => s.value > 0).length > 1 ? 3 : 0
    const dashLen = Math.max(0, rawLen - gap)
    acc.push({
      slice,
      index,
      dashLen,
      dashOffset: -prevUsed,
      pct: total > 0 ? Math.round(ratio * 100) : 0,
    })
    return acc
  }, [])

  const active = hoveredIdx !== null ? segments[hoveredIdx] : null

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      {/* Ring */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`${centerLabel}: ${total}`}
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="var(--adm-border)"
            strokeWidth={thickness}
          />
          {segments.map((seg) => {
            if (seg.dashLen <= 0) return null
            const isActive = hoveredIdx === seg.index
            const isDimmed = hoveredIdx !== null && !isActive
            return (
              <circle
                key={seg.slice.label}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={seg.slice.color}
                strokeWidth={isActive ? thickness + 3 : thickness}
                strokeDasharray={`${seg.dashLen} ${circumference}`}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="round"
                opacity={isDimmed ? 0.35 : 1}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(seg.index)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            )
          })}
        </svg>

        {/* Center Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-2xl font-bold text-adm-text adm-num leading-none">
            {active ? active.slice.value.toLocaleString() : total.toLocaleString()}
          </span>
          <span className="text-[10px] font-medium text-adm-muted mt-1 leading-tight line-clamp-1">
            {active ? `${active.slice.label} (${active.pct}%)` : centerLabel}
          </span>
        </div>
      </div>

      {/* Interactive Legend */}
      <div className="flex-1 w-full grid grid-cols-2 gap-2">
        {segments.map((seg) => {
          const isActive = hoveredIdx === seg.index
          return (
            <div
              key={seg.slice.label}
              onMouseEnter={() => setHoveredIdx(seg.index)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition-all cursor-default ${
                isActive
                  ? 'border-adm-accent/50 bg-adm-surface-2'
                  : 'border-adm-border bg-adm-surface-2/40'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.slice.color }}
                />
                <span className="text-adm-text font-medium truncate">{seg.slice.label}</span>
              </span>
              <span className="text-adm-muted font-semibold adm-num shrink-0">
                {seg.slice.value}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ============================================================================
   5. Acoustic / Neural Waveform Decorative SVGs
   ============================================================================ */

export function HeroWaveformGraphic({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '')
  const bars = [18, 32, 24, 48, 62, 38, 72, 54, 84, 46, 68, 92, 58, 76, 42, 60, 34, 50, 26, 38, 22]

  return (
    <svg
      viewBox="0 0 320 110"
      className={className}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={`wave-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--adm-accent)" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      {bars.map((bh, idx) => {
        const x = 8 + idx * 14.5
        const y = (110 - bh) / 2
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width="6"
            height={bh}
            rx="3"
            fill={`url(#wave-${uid})`}
            opacity={0.35 + (idx % 3) * 0.2}
          />
        )
      })}
    </svg>
  )
}

export function VoiceWaveMini({ color = 'var(--adm-accent)' }: { color?: string }) {
  const bars = [8, 16, 24, 14, 28, 20, 12, 22, 10]
  return (
    <svg viewBox="0 0 76 32" className="w-16 h-7 shrink-0" aria-hidden="true">
      {bars.map((bh, i) => (
        <rect
          key={i}
          x={i * 8.5 + 1}
          y={(32 - bh) / 2}
          width="4"
          height={bh}
          rx="2"
          fill={color}
          opacity={0.3 + ((i + 1) % 3) * 0.22}
        />
      ))}
    </svg>
  )
}

/* ============================================================================
   6. Reusable Visual View Mode Toggle (Cards vs List / Board vs Table)
   ============================================================================ */

export function AdminViewToggle({
  mode,
  onChange,
  variant = 'grid-list',
}: {
  mode: 'visual' | 'list'
  onChange: (next: 'visual' | 'list') => void
  variant?: 'grid-list' | 'board-table'
}) {
  const visualLabel = variant === 'board-table' ? 'Board' : 'Cards'
  const listLabel = variant === 'board-table' ? 'Table' : 'List'
  const VisualIcon = variant === 'board-table' ? Columns3 : LayoutGrid
  const ListIcon = variant === 'board-table' ? Table2 : List

  return (
    <div
      role="group"
      aria-label="Switch layout view"
      className="inline-flex items-center rounded-xl border border-adm-border bg-adm-surface-2/80 p-1 shrink-0"
    >
      <button
        type="button"
        onClick={() => onChange('visual')}
        aria-pressed={mode === 'visual'}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
          mode === 'visual'
            ? 'bg-adm-surface text-adm-text shadow-sm ring-1 ring-adm-border'
            : 'text-adm-muted hover:text-adm-text'
        }`}
      >
        <VisualIcon className="w-3.5 h-3.5" />
        <span>{visualLabel}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('list')}
        aria-pressed={mode === 'list'}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
          mode === 'list'
            ? 'bg-adm-surface text-adm-text shadow-sm ring-1 ring-adm-border'
            : 'text-adm-muted hover:text-adm-text'
        }`}
      >
        <ListIcon className="w-3.5 h-3.5" />
        <span>{listLabel}</span>
      </button>
    </div>
  )
}
