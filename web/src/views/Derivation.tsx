import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataTable, type Column } from '../components/table'
import { Card, KpiCard, SectionHeading, Tip, Toggle, axisTick } from '../components/ui'
import {
  formatNairaAxis,
  formatNairaCompact,
  formatNairaExact,
  formatPct,
  formatPerson,
  formatPop,
} from '../format'
import { COLORS, type StateMoneyData, type StateSummary } from '../types'
import { useIsNarrow } from '../hooks'

interface DerivationRow {
  state: string
  zone: string
  derivation: number
  summary: StateSummary
  perPerson: number
}

export function Derivation({
  data,
  onOpenState,
}: {
  data: StateMoneyData
  onOpenState: (state: string) => void
}) {
  const [period, setPeriod] = useState<'all' | '2025'>('all')
  const narrow = useIsNarrow()

  const rows = useMemo<DerivationRow[]>(() => {
    const byState = new Map<string, number>()
    for (const row of data.faac_monthly.state_level) {
      if (period === '2025' && !row.allocation_month.startsWith('2025')) continue
      byState.set(row.state, (byState.get(row.state) ?? 0) + row.derivation_naira)
    }
    const summaryByName = new Map(data.state_summary_2025.map((item) => [item.state, item]))
    const out: DerivationRow[] = []
    for (const [state, derivation] of byState) {
      if (derivation <= 0) continue
      const summary = summaryByName.get(state)
      if (!summary) continue
      out.push({
        state,
        zone: summary.zone,
        derivation,
        summary,
        perPerson: summary.population_2023 > 0 ? derivation / summary.population_2023 : 0,
      })
    }
    return out.sort((a, b) => b.derivation - a.derivation)
  }, [data.faac_monthly.state_level, data.state_summary_2025, period])

  const total = rows.reduce((sum, row) => sum + row.derivation, 0)
  const total2025 = data.state_summary_2025.reduce((sum, row) => sum + row.faac_2025_derivation_naira, 0)
  const top = rows[0]
  const periodLabel = period === 'all' ? 'Aug 2024 to Oct 2026' : '2025'

  const chartData = useMemo(
    () => rows.map((row) => ({ state: row.state, value: row.derivation })),
    [rows],
  )

  const columns: Column<DerivationRow>[] = [
    {
      key: 'state',
      header: 'State',
      sortValue: (row) => row.state,
      render: (row) => (
        <button
          type="button"
          className="text-left font-semibold underline decoration-black/25 underline-offset-4 hover:decoration-black"
          onClick={() => onOpenState(row.state)}
        >
          {row.state}
        </button>
      ),
    },
    {
      key: 'derivation',
      header: 'Derivation',
      align: 'right',
      sortValue: (row) => row.derivation,
      render: (row) => formatNairaCompact(row.derivation),
    },
    {
      key: 'share',
      header: 'Share of 2025 FAAC',
      align: 'right',
      sortValue: (row) => row.summary.derivation_share_of_faac,
      render: (row) => formatPct(row.summary.derivation_share_of_faac),
    },
    {
      key: 'person',
      header: 'Per person',
      align: 'right',
      sortValue: (row) => row.perPerson,
      render: (row) => formatPerson(row.perPerson),
    },
    {
      key: 'igr',
      header: '2025 IGR',
      align: 'right',
      sortValue: (row) => row.summary.igr_2025_naira,
      render: (row) => formatNairaCompact(row.summary.igr_2025_naira),
    },
    {
      key: 'debt',
      header: 'Debt Jun 2026',
      align: 'right',
      sortValue: (row) => row.summary.debt_q2_2026_naira,
      render: (row) => formatNairaCompact(row.summary.debt_q2_2026_naira),
    },
    {
      key: 'population',
      header: 'Population 2023',
      align: 'right',
      sortValue: (row) => row.summary.population_2023,
      render: (row) => formatPop(row.summary.population_2023),
    },
  ]

  const summaryByState = new Map(rows.map((row) => [row.state, row]))

  return (
    <div className="space-y-7">
      <header className="max-w-3xl sm:pt-3">
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.2em] uppercase text-[#6b675c]!">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#14532d]" />
          13% derivation
        </p>
        <h1 className="mt-3 font-serif text-[2.35rem] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[3.3rem]">
          Oil money goes to the oil states, and a few take most of it.
        </h1>
        <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-[#3d3b34]!">
          13% of oil and gas revenue is paid back to the states that produce it. This is on top of
          the usual share every state receives. The bars show each oil state from August 2024 to
          October 2026. Pick a bar or a state name to open its full profile.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={`Total derivation · ${periodLabel}`}
          value={formatNairaCompact(total)}
          note={`Sum of derivation paid to ${rows.length} oil states. Exact total ${formatNairaExact(total)}.`}
          accent={COLORS.faac}
        />
        <KpiCard
          label="Highest recipient"
          value={top ? top.state : '—'}
          note={top ? `${formatNairaCompact(top.derivation)} in this period.` : ''}
          accent={COLORS.igr}
        />
        <KpiCard
          label="Derivation in 2025"
          value={formatNairaCompact(total2025)}
          note="Sum paid to oil states during the 2025 allocation year."
          accent={COLORS.faac}
        />
        <KpiCard
          label="States receiving derivation"
          value={`${rows.length} of 37`}
          note="Derivation is paid only to states where oil and gas is produced."
          accent={COLORS.ink}
        />
      </div>

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            kicker="Derivation by state"
            title="The largest oil states receive almost all of the 13% fund."
            lede="Hover a bar to see the exact amount, the share of FAAC and the per person figure."
          />
          <Toggle
            label="Period"
            value={period}
            onChange={(id) => setPeriod(id as 'all' | '2025')}
            options={[
              { id: 'all', label: 'Aug 2024 – Oct 2026' },
              { id: '2025', label: '2025' },
            ]}
          />
        </div>
        <div className="chart-scroll" style={{ height: narrow ? 340 : 400 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 8, right: 24, bottom: 0, left: 12 }}
            >
              <CartesianGrid stroke="#EBE6DA" horizontal={false} />
              <XAxis type="number" tick={axisTick(11)} tickFormatter={formatNairaAxis} />
              <YAxis type="category" dataKey="state" width={92} tick={axisTick(12)} />
              <Tooltip
                cursor={{ fill: 'rgba(20,83,45,0.08)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const item = payload[0]?.payload as { state?: string } | undefined
                  const row = item?.state ? summaryByState.get(item.state) : undefined
                  if (!row) return null
                  return (
                    <Tip
                      title={row.state}
                      rows={[
                        { label: 'Derivation', value: formatNairaCompact(row.derivation), color: COLORS.faac },
                        { label: 'Share of 2025 FAAC', value: formatPct(row.summary.derivation_share_of_faac) },
                        { label: 'Per person', value: formatPerson(row.perPerson) },
                        { label: '2025 IGR', value: formatNairaCompact(row.summary.igr_2025_naira), color: COLORS.igr },
                        { label: 'Debt Jun 2026', value: formatNairaCompact(row.summary.debt_q2_2026_naira), color: COLORS.debt },
                        { label: 'Population 2023', value: formatPop(row.summary.population_2023) },
                      ]}
                    />
                  )
                }}
              />
              <Bar
                dataKey="value"
                fill={COLORS.faac}
                radius={[0, 4, 4, 0]}
                maxBarSize={22}
                onClick={(entry: unknown) => {
                  const state = (entry as { state?: string })?.state
                  if (state) onOpenState(state)
                }}
                cursor="pointer"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <SectionHeading
          kicker="All oil states"
          title="Derivation beside IGR, debt and people."
          lede="Click a state name to open its profile. Click a column heading to sort."
        />
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.state}
          initialSort={{ key: 'derivation', direction: 'desc' }}
        />
      </Card>
    </div>
  )
}
