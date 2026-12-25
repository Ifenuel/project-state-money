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
      className={`min-w-0 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-[0_1px_2px_rgba(20,18,10,0.04)] sm:p-7 ${className}`}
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
    <header className="mb-5 max-w-3xl">
      {kicker ? (
        <p className="mb-2 flex items-center gap-2 text-[0.7rem] font-semibold tracking-[0.18em] uppercase text-[#6b675c]!">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#14532d]" />
          {kicker}
        </p>
      ) : null}
      <h2 className="font-serif text-[1.55rem] leading-[1.2] font-semibold tracking-[-0.01em] sm:text-[1.9rem]">
        {title}
      </h2>
      {lede ? <p className="mt-3 text-[1rem] leading-relaxed text-[#4a473e]!">{lede}</p> : null}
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
    <article className="group relative overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-[0_1px_2px_rgba(20,18,10,0.04)] transition-shadow duration-200 hover:shadow-[0_14px_34px_-16px_rgba(20,18,10,0.22)] sm:p-6">
      <div className="mb-4 h-1.5 w-8 rounded-full" style={{ background: accent }} />
      <p className="text-[0.72rem] font-semibold tracking-[0.14em] uppercase text-[#6b675c]!">{label}</p>
      <p className="mt-2 font-mono text-[2rem] leading-none font-semibold tracking-[-0.03em] tabular-nums sm:text-[2.35rem]">
        {value}
      </p>
      <p className="mt-3 text-[0.82rem] leading-snug text-[#55524a]!">{note}</p>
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
      <div className="inline-flex rounded-full border border-[#E6E1D6] bg-[#efece3] p-1">
        {options.map((option) => {
          const active = option.id === value
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              className={`min-h-9 rounded-full px-3.5 py-1.5 text-[0.85rem] whitespace-nowrap transition ${
                active ? 'bg-white font-semibold shadow-[0_1px_3px_rgba(20,18,10,0.14)]' : 'text-[#55524a]! hover:text-[#0f0f0d]'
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
        className="min-w-[12rem] rounded-xl border border-[#dcd6c8] bg-white px-3.5 py-2.5 text-[0.95rem] font-normal shadow-[0_1px_2px_rgba(20,18,10,0.04)] focus:border-[#14532d] focus:outline-none"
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
    <div className="max-w-[18rem] rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-2.5 shadow-[0_14px_34px_-16px_rgba(20,18,10,0.3)]">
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
