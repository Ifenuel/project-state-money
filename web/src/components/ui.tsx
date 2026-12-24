import type { ReactNode } from 'react'
import { COLORS, type ZoneName, ZONE_ORDER } from '../types'

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={`min-w-0 border border-[#E5E7EB] bg-white p-4 sm:p-6 ${className}`}
    >
      {children}
    </section>
  )
}

export function SectionHeading({
  kicker,
  title,
  lede,
}: {
  kicker?: string
  title: string
  lede?: string
}) {
  return (
    <header className="mb-4 max-w-3xl">
      {kicker ? (
        <p className="mb-1 text-[11px] font-semibold tracking-[0.16em] uppercase">
          {kicker}
        </p>
      ) : null}
      <h2 className="font-serif text-[1.35rem] leading-snug font-bold sm:text-[1.6rem]">
        {title}
      </h2>
      {lede ? <p className="mt-2 text-[0.98rem] leading-relaxed">{lede}</p> : null}
    </header>
  )
}

export function KpiCard({
  label,
  value,
  note,
  accent,
}: {
  label: string
  value: string
  note: string
  accent: string
}) {
  return (
    <article className="border border-[#E5E7EB] bg-white p-4 sm:p-5">
      <div className="mb-3 h-1 w-10" style={{ background: accent }} />
      <p className="text-[0.78rem] font-semibold tracking-wide uppercase">{label}</p>
      <p className="mt-2 font-mono text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums sm:text-[2.05rem]">
        {value}
      </p>
      <p className="mt-2 text-[0.85rem] leading-snug">{note}</p>
    </article>
  )
}

export function Toggle({
  options,
  value,
  onChange,
  label,
}: {
  options: { id: string; label: string }[]
  value: string
  onChange: (id: string) => void
  label: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[0.8rem] font-semibold">{label}</span>
      <div className="inline-flex border border-[#E5E7EB] bg-white">
        {options.map((option) => {
          const active = option.id === value
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              className={`px-3 py-1.5 text-[0.85rem] ${
                active ? 'bg-[#F5F5F4] font-semibold underline underline-offset-4' : ''
              }`}
              aria-pressed={active}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function ZoneSelect({
  value,
  onChange,
  includeAll = true,
}: {
  value: string
  onChange: (zone: string) => void
  includeAll?: boolean
}) {
  return (
    <label className="flex flex-col gap-1 text-[0.8rem] font-semibold">
      Geopolitical zone
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-[12rem] border border-[#E5E7EB] bg-white px-3 py-2 text-[0.95rem] font-normal"
      >
        {includeAll ? <option value="All">All zones</option> : null}
        {ZONE_ORDER.map((zone) => (
          <option key={zone} value={zone}>
            {zone}
          </option>
        ))}
      </select>
    </label>
  )
}

export function LegendKey({
  items,
}: {
  items: { color: string; label: string }[]
}) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.85rem]">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5" style={{ background: item.color }} />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  )
}

export function Tip({
  title,
  rows,
}: {
  title: string
  rows: { label: string; value: string; color?: string }[]
}) {
  return (
    <div className="max-w-[18rem] border border-[#E5E7EB] bg-white px-3 py-2 shadow-sm">
      <p className="mb-1 text-[0.82rem] font-semibold">{title}</p>
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.label} className="flex items-start justify-between gap-4 text-[0.8rem]">
            <span className="flex items-center gap-1.5">
              {row.color ? (
                <span className="inline-block h-2 w-2 shrink-0" style={{ background: row.color }} />
              ) : null}
              {row.label}
            </span>
            <span className="text-right font-semibold tabular-nums">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function axisTick(size = 12) {
  return { fill: COLORS.ink, fontSize: size, fontFamily: 'Inter, -apple-system, sans-serif' }
}

export function ZoneTick({
  x = 0,
  y = 0,
  payload,
}: {
  x?: number
  y?: number
  payload?: { value?: string }
}) {
  const [first, second] = (payload?.value ?? '').split(' ')
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        textAnchor="middle"
        fill="#000000"
        fontSize={11}
        fontFamily="Inter, -apple-system, sans-serif"
      >
        <tspan x={0} dy={12}>
          {first}
        </tspan>
        {second ? (
          <tspan x={0} dy={13}>
            {second}
          </tspan>
        ) : null}
      </text>
    </g>
  )
}

export function dependenceColor(ratio: number): string {
  return ratio > 0.8 ? COLORS.debt : COLORS.faac
}

export type ZoneFilter = 'All' | ZoneName
