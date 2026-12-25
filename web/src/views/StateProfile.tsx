import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, KpiCard, SectionHeading, Tip, ZoneSelect, axisTick } from '../components/ui'
import {
  formatGrowth,
  formatMonth,
  formatMonthShort,
  formatNairaCompact,
  formatNairaExact,
  formatPct,
  formatPerson,
  formatQuarter,
  formatYears,
} from '../format'
import { useIsNarrow } from '../hooks'
import { COLORS, type StateMoneyData, type StateSummary, type ZoneName } from '../types'

const QUICK_STATES = ['Lagos', 'Rivers', 'Kano', 'Enugu', 'Bayelsa', 'Yobe', 'Ogun', 'FCT']

export function StateProfile({
  data,
  selected,
  onSelect,
}: {
  data: StateMoneyData
  selected: string
  onSelect: (state: string) => void
}) {
  const [query, setQuery] = useState('')
  const [zone, setZone] = useState('All')
  const narrow = useIsNarrow()

  const states = useMemo(
    () => [...data.state_summary_2025].sort((a, b) => a.state.localeCompare(b.state)),
    [data.state_summary_2025],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return states.filter((row) => {
      const zoneOk = zone === 'All' || row.zone === zone
      const textOk = !needle || row.state.toLowerCase().includes(needle)
      return zoneOk && textOk
    })
  }, [query, states, zone])

  const current =
    states.find((row) => row.state === selected) ??
    states.find((row) => row.state === 'Lagos') ??
    states[0]

  const zoneRow = data.zone_summary_2025.find((row) => row.zone === current.zone)

  const faacSeries = useMemo(() => {
    const rows = data.faac_monthly.state_level
      .filter((row) => row.state === current.state)
      .sort((a, b) => a.allocation_month.localeCompare(b.allocation_month))
    const points: {
      label: string
      full: string
      net: number | null
      gross: number | null
      vat: number | null
      derivation: number | null
    }[] = []
    const gaps: Record<string, { label: string; full: string }> = {
      '2024-11': { label: 'Oct 24', full: 'October 2024' },
      '2026-10': { label: 'Sep 26', full: 'September 2026' },
    }
    for (const row of rows) {
      const gap = gaps[row.allocation_month]
      if (gap) {
        points.push({
          label: gap.label,
          full: gap.full,
          net: null,
          gross: null,
          vat: null,
          derivation: null,
        })
      }
      points.push({
        label: formatMonthShort(row.allocation_month),
        full: formatMonth(row.allocation_month),
        net: row.net_allocation_naira,
        gross: row.gross_allocation_naira,
        vat: row.vat_naira,
        derivation: row.derivation_naira,
      })
    }
    return points
  }, [current.state, data.faac_monthly.state_level])

  const igrSeries = useMemo(
    () =>
      data.igr_yearly
        .filter((row) => row.state === current.state)
        .sort((a, b) => a.year - b.year)
        .map((row) => ({ year: String(row.year), igr: row.igr_naira })),
    [current.state, data.igr_yearly],
  )

  const debtSeries = useMemo(() => {
    const rows = data.debt_quarterly
      .filter((row) => row.state === current.state)
      .sort((a, b) => a.quarter_end_date.localeCompare(b.quarter_end_date))
    const points: { label: string; debt: number | null }[] = []
    for (const row of rows) {
      if (row.quarter_end_date === '2019-03-31') {
        points.push({ label: '2017–18', debt: null })
      }
      points.push({
        label: formatQuarter(row.year, row.quarter),
        debt: row.domestic_debt_naira,
      })
    }
    return points
  }, [current.state, data.debt_quarterly])

  const callout = buildCallout(current, zoneRow?.dependence_ratio)

  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <p className="text-[0.78rem] font-semibold tracking-[0.16em] uppercase">State profile</p>
        <h1 className="mt-2 font-serif text-[2rem] leading-tight font-bold sm:text-[2.4rem]">
          Look up a home state.
        </h1>
        <p className="mt-3 text-[1.02rem] leading-relaxed">
          Pick any of the 36 states or the FCT. The strip below is that state’s 2025
          allocation and own revenue, its dependence on FAAC, and its domestic debt in
          June 2026, with the same figures per person.
        </p>
      </header>

      <Card>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="flex flex-col gap-1 text-[0.8rem] font-semibold">
            State or FCT
            <select
              value={current.state}
              onChange={(event) => onSelect(event.target.value)}
              className="border border-[#E5E7EB] bg-white px-3 py-2 text-[0.95rem] font-normal"
            >
              {states.map((row) => (
                <option key={row.state} value={row.state}>
                  {row.state}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[0.8rem] font-semibold">
            Search
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Type a state name"
              className="border border-[#E5E7EB] bg-white px-3 py-2 text-[0.95rem] font-normal"
            />
          </label>
          <ZoneSelect
            value={zone}
            onChange={(next) => {
              setZone(next)
              if (next !== 'All') {
                const first = states.find((row) => row.zone === (next as ZoneName))
                if (first && current.zone !== next) onSelect(first.state)
              }
            }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_STATES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => onSelect(name)}
              className={`border border-[#E5E7EB] px-3 py-1.5 text-[0.85rem] ${
                current.state === name ? 'bg-[#F5F5F4] font-semibold underline underline-offset-4' : 'bg-white'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {query.trim() || zone !== 'All' ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {filtered.map((row) => (
              <li key={row.state}>
                <button
                  type="button"
                  onClick={() => onSelect(row.state)}
                  className="border border-[#E5E7EB] bg-white px-2.5 py-1 text-[0.85rem]"
                >
                  {row.state}
                </button>
              </li>
            ))}
            {filtered.length === 0 ? <li>No state matches that search.</li> : null}
          </ul>
        ) : null}
      </Card>

      <div>
        <h2 className="font-serif text-[1.7rem] font-bold">
          {current.state}
          <span className="ml-2 font-sans text-base font-normal">· {current.zone}</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="2025 Net FAAC"
          value={formatNairaCompact(current.faac_2025_net_naira)}
          note={formatNairaExact(current.faac_2025_net_naira)}
          accent={COLORS.faac}
        />
        <KpiCard
          label="2025 IGR"
          value={formatNairaCompact(current.igr_2025_naira)}
          note={`${formatNairaExact(current.igr_2025_naira)} · YoY ${formatGrowth(current.igr_yoy_growth)}`}
          accent={COLORS.igr}
        />
        <KpiCard
          label="Dependence ratio"
          value={formatPct(current.dependence_ratio)}
          note={`Rank ${current.dependence_rank} of 37. Rank 1 is the most reliant on FAAC.`}
          accent={current.dependence_ratio > 0.8 ? COLORS.debt : COLORS.faac}
        />
        <KpiCard
          label="FAAC per person"
          value={formatPerson(current.faac_per_person_naira)}
          note={`2023 population ${current.population_2023.toLocaleString('en-NG')}`}
          accent={COLORS.faac}
        />
        <KpiCard
          label="IGR per person"
          value={formatPerson(current.igr_per_person_naira)}
          note="2025 IGR divided by 2023 population"
          accent={COLORS.igr}
        />
        <KpiCard
          label="Domestic debt, Jun 2026"
          value={formatNairaCompact(current.debt_q2_2026_naira)}
          note={formatNairaExact(current.debt_q2_2026_naira)}
          accent={COLORS.debt}
        />
        <KpiCard
          label="Debt per person"
          value={formatPerson(current.debt_per_person_naira)}
          note="June 2026 domestic debt divided by 2023 population"
          accent={COLORS.debt}
        />
        <KpiCard
          label="Debt as years of IGR"
          value={current.debt_as_years_of_igr.toFixed(2)}
          note={formatYears(current.debt_as_years_of_igr)}
          accent={COLORS.debt}
        />
      </div>

      <Card className="border-l-4 border-l-black">
        <p className="text-[1.05rem] leading-relaxed">{callout}</p>
      </Card>

      <Card>
        <SectionHeading
          kicker="Monthly FAAC"
          title={`${current.state}: net allocation, August 2024 to October 2026.`}
          lede="October 2024 and September 2026 are left blank because those allocation months were not published."
        />
        <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={faacSeries} margin={{ top: 28, right: 12, left: 8, bottom: 8 }}>
                <CartesianGrid vertical={false} stroke={COLORS.line} />
                <XAxis
                  dataKey="label"
                  tick={axisTick(narrow ? 10 : 11)}
                  interval={narrow ? 2 : 0}
                  angle={-50}
                  textAnchor="end"
                  height={64}
                />
                <YAxis tick={axisTick(12)} tickFormatter={(value: number) => formatNairaCompact(value)} width={72} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const point = payload[0]?.payload as (typeof faacSeries)[number]
                    if (point.net == null) {
                      return <Tip title={point.full} rows={[{ label: 'Status', value: 'Not published' }]} />
                    }
                    return (
                      <Tip
                        title={point.full}
                        rows={[
                          { label: 'Net', value: formatNairaExact(point.net), color: COLORS.faac },
                          { label: 'Gross', value: formatNairaExact(point.gross ?? 0) },
                          { label: 'VAT', value: formatNairaExact(point.vat ?? 0) },
                          { label: 'Derivation', value: formatNairaExact(point.derivation ?? 0) },
                        ]}
                      />
                    )
                  }}
                />
                {faacSeries
                  .filter((point) => point.net == null)
                  .map((point) => (
                    <ReferenceLine
                      key={point.full}
                      x={point.label}
                      stroke="#000000"
                      strokeDasharray="3 3"
                      label={{ value: 'Not published', fill: '#000000', fontSize: 11, position: 'top' }}
                    />
                  ))}
                <Line
                  type="monotone"
                  dataKey="net"
                  stroke={COLORS.faac}
                  strokeWidth={2.25}
                  connectNulls={false}
                  dot={{ r: 3, fill: COLORS.faac }}
                />
              </LineChart>
            </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <Card>
          <SectionHeading
            kicker="Own revenue"
            title={`${current.state}: IGR from 2019 to 2025.`}
            lede="These are the published yearly totals. They are revenue raised by the state, not spending."
          />
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={igrSeries} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                <CartesianGrid vertical={false} stroke={COLORS.line} />
                <XAxis dataKey="year" tick={axisTick(12)} />
                <YAxis tick={axisTick(12)} tickFormatter={(value: number) => formatNairaCompact(value)} width={72} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null
                    return (
                      <Tip
                        title={String(label)}
                        rows={[{ label: 'IGR', value: formatNairaExact(Number(payload[0]?.value ?? 0)), color: COLORS.igr }]}
                      />
                    )
                  }}
                />
                <Bar dataKey="igr" fill={COLORS.igr} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionHeading
            kicker="Domestic debt"
            title={`${current.state}: domestic debt, Q4 2016 and Q1 2019 to Q2 2026.`}
            lede="The published file jumps from December 2016 to March 2019. The years in between are not filled in."
          />
          <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={debtSeries} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                  <CartesianGrid vertical={false} stroke={COLORS.line} />
                  <XAxis dataKey="label" tick={axisTick(10)} interval={narrow ? 5 : 3} angle={-40} textAnchor="end" height={56} />
                  <YAxis tick={axisTick(12)} tickFormatter={(value: number) => formatNairaCompact(value)} width={72} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null
                      const value = payload[0]?.value
                      if (value == null) {
                        return <Tip title={String(label)} rows={[{ label: 'Status', value: 'Not in this file' }]} />
                      }
                      return (
                        <Tip
                          title={String(label)}
                          rows={[{ label: 'Domestic debt', value: formatNairaExact(Number(value)), color: COLORS.debt }]}
                        />
                      )
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="debt"
                    stroke={COLORS.debt}
                    strokeWidth={2.25}
                    connectNulls={false}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}

function buildCallout(state: StateSummary, zoneDependence?: number): string {
  const larger =
    state.faac_2025_net_naira >= state.igr_2025_naira
      ? 'FAAC was the larger of the two'
      : 'Own revenue was the larger of the two'
  const zoneBit =
    zoneDependence == null
      ? ''
      : ` Across ${state.zone}, FAAC made up ${formatPct(zoneDependence)} of the same two sources.`
  return `${state.state} received ${formatNairaCompact(state.faac_2025_net_naira)} in net FAAC in 2025 and raised ${formatNairaCompact(state.igr_2025_naira)} itself. ${larger}, so FAAC accounted for ${formatPct(state.dependence_ratio)} of the two combined. That is rank ${state.dependence_rank} of 37 on dependence, where 1 is the most reliant on the Federation Account.${zoneBit} Domestic debt stood at ${formatNairaCompact(state.debt_q2_2026_naira)} at the end of June 2026, or ${formatPerson(state.debt_per_person_naira)} per person, equal to ${formatYears(state.debt_as_years_of_igr)} of 2025 IGR.`
}
