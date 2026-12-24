import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DataTable } from '../components/table'
import { Card, LegendKey, SectionHeading, Tip, ZoneSelect, ZoneTick, axisTick } from '../components/ui'
import { formatNairaExact, formatPerson, formatYears } from '../format'
import { COLORS, ZONE_ORDER, type StateMoneyData, type StateSummary } from '../types'

export function DebtPeople({
  data,
  onOpenState,
}: {
  data: StateMoneyData
  onOpenState: (state: string) => void
}) {
  const [zone, setZone] = useState('All')
  const [query, setQuery] = useState('')

  const filtered = useMemo(
    () => data.state_summary_2025.filter((row) => zone === 'All' || row.zone === zone),
    [data.state_summary_2025, zone],
  )

  const byDebtPerson = useMemo(
    () => [...filtered].sort((a, b) => b.debt_per_person_naira - a.debt_per_person_naira),
    [filtered],
  )
  const byYears = useMemo(
    () => [...filtered].sort((a, b) => b.debt_as_years_of_igr - a.debt_as_years_of_igr),
    [filtered],
  )

  const zones = useMemo(() => {
    const byName = new Map(data.zone_summary_2025.map((row) => [row.zone, row]))
    return ZONE_ORDER.map((name) => byName.get(name)).filter(
      (row): row is NonNullable<typeof row> => row != null,
    )
  }, [data.zone_summary_2025])

  const tableRows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return filtered.filter(
      (row) =>
        !needle ||
        row.state.toLowerCase().includes(needle) ||
        row.zone.toLowerCase().includes(needle),
    )
  }, [filtered, query])

  const topDebt = [...data.state_summary_2025].sort(
    (a, b) => b.debt_per_person_naira - a.debt_per_person_naira,
  )[0]
  const topYears = [...data.state_summary_2025].sort(
    (a, b) => b.debt_as_years_of_igr - a.debt_as_years_of_igr,
  )[0]

  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <p className="text-[0.78rem] font-semibold tracking-[0.16em] uppercase">Debt and people</p>
        <h1 className="mt-2 font-serif text-[2rem] leading-tight font-bold sm:text-[2.4rem]">
          What each state owes, once you divide by the people who live there.
        </h1>
        <p className="mt-3 text-[1.02rem] leading-relaxed">
          Domestic debt here is the DMO stock at 30 June 2026. Population is the 2023 NPC
          figure published by NBS. Dividing one by the other does not tell you what a
          resident will pay. It does show how large the published debt is next to the
          state’s own revenue and its population.
        </p>
      </header>

      <ZoneSelect value={zone} onChange={setZone} />

      <Card>
        <SectionHeading
          kicker="Debt per person"
          title={
            topDebt
              ? `${topDebt.state} owes the most domestic debt per person: ${formatPerson(topDebt.debt_per_person_naira)}.`
              : 'Domestic debt per person, June 2026.'
          }
          lede="June 2026 domestic debt divided by 2023 population. Filter by zone to compare neighbours."
        />
        <StateBars
          rows={byDebtPerson}
          dataKey="debt_per_person_naira"
          color={COLORS.debt}
          format={formatPerson}
          tipLabel="Debt per person"
          onOpenState={onOpenState}
        />
      </Card>

      <Card>
        <SectionHeading
          kicker="Debt against own revenue"
          title={
            topYears
              ? `${topYears.state}’s June 2026 debt equals ${formatYears(topYears.debt_as_years_of_igr)} of its 2025 IGR.`
              : 'Debt as years of 2025 IGR.'
          }
          lede="This is June 2026 domestic debt divided by 2025 IGR. A figure of 2 means the debt stock is twice that year’s own revenue. It is not a repayment schedule."
        />
        <StateBars
          rows={byYears}
          dataKey="debt_as_years_of_igr"
          color={COLORS.debt}
          format={(value) => value.toFixed(2)}
          tipLabel="Years of IGR"
          exact
          onOpenState={onOpenState}
        />
      </Card>

      <Card>
        <SectionHeading
          kicker="Zones, per person"
          title="South South leads on FAAC per person. South West leads on IGR per person."
          lede="Each bar is the zone total divided by the zone’s 2023 population."
        />
        <div className="h-[340px] w-full sm:h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={zones} margin={{ top: 12, right: 8, left: 8, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke={COLORS.line} />
              <XAxis dataKey="zone" tick={<ZoneTick />} interval={0} height={48} />
              <YAxis tick={axisTick(12)} tickFormatter={(value: number) => formatPerson(value)} width={78} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  return (
                    <Tip
                      title={String(label)}
                      rows={[
                        {
                          label: 'FAAC per person',
                          value: formatPerson(Number(payload.find((item) => item.dataKey === 'faac_per_person_naira')?.value ?? 0)),
                          color: COLORS.faac,
                        },
                        {
                          label: 'IGR per person',
                          value: formatPerson(Number(payload.find((item) => item.dataKey === 'igr_per_person_naira')?.value ?? 0)),
                          color: COLORS.igr,
                        },
                        {
                          label: 'Debt per person',
                          value: formatPerson(Number(payload.find((item) => item.dataKey === 'debt_per_person_naira')?.value ?? 0)),
                          color: COLORS.debt,
                        },
                      ]}
                    />
                  )
                }}
              />
              <Bar dataKey="faac_per_person_naira" name="FAAC per person" fill={COLORS.faac} maxBarSize={22} />
              <Bar dataKey="igr_per_person_naira" name="IGR per person" fill={COLORS.igr} maxBarSize={22} />
              <Bar dataKey="debt_per_person_naira" name="Debt per person" fill={COLORS.debt} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <LegendKey
          items={[
            { color: COLORS.faac, label: 'FAAC per person, 2025' },
            { color: COLORS.igr, label: 'IGR per person, 2025' },
            { color: COLORS.debt, label: 'Debt per person, June 2026' },
          ]}
        />
      </Card>

      <Card>
        <SectionHeading
          kicker="Scoreboard"
          title="Per-person figures for every state."
          lede="Click a heading to sort. Amounts are as published."
        />
        <label className="mb-4 flex max-w-sm flex-col gap-1 text-[0.8rem] font-semibold">
          Search
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="State or zone"
            className="border border-[#E5E7EB] bg-white px-3 py-2 text-[0.95rem] font-normal"
          />
        </label>
        <DataTable
          rows={tableRows}
          rowKey={(row) => row.state}
          initialSort={{ key: 'debtpp', direction: 'desc' }}
          columns={[
            {
              key: 'state',
              header: 'State',
              sortValue: (row) => row.state,
              render: (row) => (
                <button type="button" className="underline underline-offset-2" onClick={() => onOpenState(row.state)}>
                  {row.state}
                </button>
              ),
            },
            { key: 'zone', header: 'Zone', sortValue: (row) => row.zone, render: (row) => row.zone },
            {
              key: 'pop',
              header: 'Population 2023',
              align: 'right',
              sortValue: (row) => row.population_2023,
              render: (row) => row.population_2023.toLocaleString('en-NG'),
            },
            {
              key: 'faacpp',
              header: 'FAAC / person',
              align: 'right',
              sortValue: (row) => row.faac_per_person_naira,
              render: (row) => formatPerson(row.faac_per_person_naira),
            },
            {
              key: 'igrpp',
              header: 'IGR / person',
              align: 'right',
              sortValue: (row) => row.igr_per_person_naira,
              render: (row) => formatPerson(row.igr_per_person_naira),
            },
            {
              key: 'debt',
              header: 'Debt Jun 2026',
              align: 'right',
              sortValue: (row) => row.debt_q2_2026_naira,
              render: (row) => formatNairaExact(row.debt_q2_2026_naira),
            },
            {
              key: 'debtpp',
              header: 'Debt / person',
              align: 'right',
              sortValue: (row) => row.debt_per_person_naira,
              render: (row) => formatPerson(row.debt_per_person_naira),
            },
            {
              key: 'years',
              header: 'Debt / IGR',
              align: 'right',
              sortValue: (row) => row.debt_as_years_of_igr,
              render: (row) => row.debt_as_years_of_igr.toFixed(2),
            },
          ]}
        />
      </Card>
    </div>
  )
}

function StateBars({
  rows,
  dataKey,
  color,
  format,
  tipLabel,
  exact = false,
  onOpenState,
}: {
  rows: StateSummary[]
  dataKey: 'debt_per_person_naira' | 'debt_as_years_of_igr'
  color: string
  format: (value: number) => string
  tipLabel: string
  exact?: boolean
  onOpenState: (state: string) => void
}) {
  return (
    <div className="w-full" style={{ height: Math.max(360, rows.length * 26) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
          <CartesianGrid horizontal={false} stroke={COLORS.line} />
          <XAxis type="number" tick={axisTick(12)} tickFormatter={format} />
          <YAxis type="category" dataKey="state" tick={axisTick(12)} width={96} />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const row = payload[0]?.payload as StateSummary
              const value = row[dataKey]
              return (
                <Tip
                  title={`${row.state} · ${row.zone}`}
                  rows={[
                    {
                      label: tipLabel,
                      value: exact ? formatYears(value) : formatNairaExact(value),
                      color,
                    },
                    { label: 'Domestic debt', value: formatNairaExact(row.debt_q2_2026_naira) },
                    { label: 'Population 2023', value: row.population_2023.toLocaleString('en-NG') },
                  ]}
                />
              )
            }}
          />
          <Bar
            dataKey={dataKey}
            fill={color}
            maxBarSize={16}
            cursor="pointer"
            onClick={(entry) => {
              const state = (entry as { state?: string }).state
              if (state) onOpenState(state)
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
