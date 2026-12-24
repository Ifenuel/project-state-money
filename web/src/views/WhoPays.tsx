import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DataTable } from '../components/table'
import {
  Card,
  LegendKey,
  SectionHeading,
  Tip,
  ZoneSelect,
  axisTick,
  dependenceColor,
} from '../components/ui'
import {
  formatGrowth,
  formatNairaCompact,
  formatNairaExact,
  formatPct,
} from '../format'
import { COLORS, type StateMoneyData, type StateSummary } from '../types'

export function WhoPays({
  data,
  onOpenState,
}: {
  data: StateMoneyData
  onOpenState: (state: string) => void
}) {
  const [zone, setZone] = useState('All')
  const [query, setQuery] = useState('')

  const ranked = useMemo(() => {
    return [...data.state_summary_2025]
      .filter((row) => zone === 'All' || row.zone === zone)
      .sort((a, b) => b.dependence_ratio - a.dependence_ratio)
      .map((row) => ({
        ...row,
        dependencePct: row.dependence_ratio * 100,
      }))
  }, [data.state_summary_2025, zone])

  const zones = useMemo(
    () =>
      [...data.zone_summary_2025]
        .sort((a, b) => b.dependence_ratio - a.dependence_ratio)
        .map((row) => ({
          zone: row.zone,
          dependencePct: row.dependence_ratio * 100,
          dependence: row.dependence_ratio,
        })),
    [data.zone_summary_2025],
  )

  const derivation = useMemo(
    () =>
      [...data.state_summary_2025]
        .filter((row) => row.faac_2025_derivation_naira > 1_000_000)
        .sort((a, b) => b.derivation_share_of_faac - a.derivation_share_of_faac)
        .map((row) => ({
          state: row.state,
          sharePct: row.derivation_share_of_faac * 100,
          derivation: row.faac_2025_derivation_naira,
          faac: row.faac_2025_net_naira,
          zone: row.zone,
        })),
    [data.state_summary_2025],
  )

  const tableRows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return data.state_summary_2025.filter((row) => {
      const zoneOk = zone === 'All' || row.zone === zone
      const textOk =
        !needle ||
        row.state.toLowerCase().includes(needle) ||
        row.zone.toLowerCase().includes(needle)
      return zoneOk && textOk
    })
  }, [data.state_summary_2025, query, zone])

  const tiny = data.state_summary_2025.filter(
    (row) => row.faac_2025_derivation_naira > 0 && row.faac_2025_derivation_naira <= 1_000_000,
  )

  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <p className="text-[0.78rem] font-semibold tracking-[0.16em] uppercase">Who pays their way</p>
        <h1 className="mt-2 font-serif text-[2rem] leading-tight font-bold sm:text-[2.4rem]">
          How much of a state’s 2025 money came from FAAC.
        </h1>
        <p className="mt-3 text-[1.02rem] leading-relaxed">
          The dependence ratio is 2025 net FAAC divided by 2025 net FAAC plus 2025 IGR.
          A high figure means the state raised little of its own compared with what it
          received from the Federation Account. Bayelsa and Yobe sit just above 90%.
          Lagos sits at 22.53%, Enugu at 28.92%, and Ogun at 32.98%.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <ZoneSelect value={zone} onChange={setZone} />
      </div>

      <Card>
        <SectionHeading
          kicker="All 37"
          title="Bayelsa and Yobe depend on FAAC for more than 90% of FAAC plus IGR. Lagos depends on it for 22.53%."
          lede="Bars above 80% are marked in crimson. Lower dependence is marked in forest green. Select a bar to open the state profile."
        />
        <div className="w-full" style={{ height: Math.max(420, ranked.length * 26) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ranked} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke={COLORS.line} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={axisTick(12)}
                tickFormatter={(value: number) => `${value}%`}
              />
              <YAxis type="category" dataKey="state" tick={axisTick(12)} width={96} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const row = payload[0]?.payload as StateSummary & { dependencePct: number }
                  return (
                    <Tip
                      title={`${row.state} · ${row.zone}`}
                      rows={[
                        { label: 'Dependence', value: formatPct(row.dependence_ratio), color: dependenceColor(row.dependence_ratio) },
                        { label: 'Rank', value: `${row.dependence_rank} of 37` },
                        { label: '2025 net FAAC', value: formatNairaExact(row.faac_2025_net_naira), color: COLORS.faac },
                        { label: '2025 IGR', value: formatNairaExact(row.igr_2025_naira), color: COLORS.igr },
                      ]}
                    />
                  )
                }}
              />
              <Bar
                dataKey="dependencePct"
                maxBarSize={16}
                cursor="pointer"
                onClick={(entry) => {
                  const state = (entry as { state?: string }).state
                  if (state) onOpenState(state)
                }}
              >
                {ranked.map((row) => (
                  <Cell key={row.state} fill={dependenceColor(row.dependence_ratio)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <LegendKey
          items={[
            { color: COLORS.debt, label: 'High dependence, above 80%' },
            { color: COLORS.faac, label: 'Dependence at or below 80%' },
          ]}
        />
      </Card>

      <Card>
        <SectionHeading
          kicker="Zones"
          title="The North East is the most dependent zone, at 82.02%. The South West is the least, at 36.58%."
          lede="These ratios use each zone’s combined 2025 net FAAC and combined 2025 IGR, not an average of state ratios."
        />
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={zones} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke={COLORS.line} />
              <XAxis type="number" domain={[0, 100]} tick={axisTick(12)} tickFormatter={(value: number) => `${value}%`} />
              <YAxis type="category" dataKey="zone" tick={axisTick(12)} width={110} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const row = payload[0]?.payload as { zone: string; dependence: number }
                  return (
                    <Tip
                      title={row.zone}
                      rows={[{ label: 'Dependence', value: formatPct(row.dependence), color: dependenceColor(row.dependence) }]}
                    />
                  )
                }}
              />
              <Bar dataKey="dependencePct" maxBarSize={22}>
                {zones.map((row) => (
                  <Cell key={row.zone} fill={dependenceColor(row.dependence)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <SectionHeading
          kicker="13% derivation"
          title="Oil derivation is most of FAAC in Delta, Bayelsa, Akwa Ibom and Rivers."
          lede="Derivation is the extra share paid to mineral-producing states. In 2025 it made up 70.60% of Delta’s net FAAC, 65.65% of Bayelsa’s, 61.48% of Akwa Ibom’s and 51.26% of Rivers’."
        />
        <div className="w-full" style={{ height: Math.max(320, derivation.length * 32) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={derivation} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke={COLORS.line} />
              <XAxis type="number" domain={[0, 80]} tick={axisTick(12)} tickFormatter={(value: number) => `${value}%`} />
              <YAxis type="category" dataKey="state" tick={axisTick(12)} width={96} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const row = payload[0]?.payload as (typeof derivation)[number]
                  return (
                    <Tip
                      title={`${row.state} · ${row.zone}`}
                      rows={[
                        { label: 'Derivation share of FAAC', value: `${row.sharePct.toFixed(2)}%` },
                        { label: 'Derivation', value: formatNairaExact(row.derivation), color: COLORS.faac },
                        { label: '2025 net FAAC', value: formatNairaExact(row.faac) },
                      ]}
                    />
                  )
                }}
              />
              <Bar dataKey="sharePct" fill={COLORS.faac} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {tiny.length > 0 ? (
          <p className="mt-3 text-[0.92rem] leading-relaxed">
            {tiny
              .map(
                (row) =>
                  `${row.state} also has a published derivation amount of ${formatNairaExact(row.faac_2025_derivation_naira)}, which is ${formatPct(row.derivation_share_of_faac, 4)} of its net FAAC.`,
              )
              .join(' ')}
          </p>
        ) : null}
      </Card>

      <Card>
        <SectionHeading
          kicker="Full table"
          title="Every state, ranked by dependence on FAAC."
          lede="Click a column heading to sort. Search by state or zone. Amounts are as published."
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
          initialSort={{ key: 'rank', direction: 'asc' }}
          columns={[
            {
              key: 'rank',
              header: 'Rank',
              align: 'right',
              sortValue: (row) => row.dependence_rank,
              render: (row) => row.dependence_rank,
            },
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
            {
              key: 'zone',
              header: 'Zone',
              sortValue: (row) => row.zone,
              render: (row) => row.zone,
            },
            {
              key: 'faac',
              header: '2025 FAAC',
              align: 'right',
              sortValue: (row) => row.faac_2025_net_naira,
              render: (row) => formatNairaCompact(row.faac_2025_net_naira),
            },
            {
              key: 'igr',
              header: '2025 IGR',
              align: 'right',
              sortValue: (row) => row.igr_2025_naira,
              render: (row) => formatNairaCompact(row.igr_2025_naira),
            },
            {
              key: 'dep',
              header: 'Dependence',
              align: 'right',
              sortValue: (row) => row.dependence_ratio,
              render: (row) => formatPct(row.dependence_ratio),
            },
            {
              key: 'deriv',
              header: 'Derivation share',
              align: 'right',
              sortValue: (row) => row.derivation_share_of_faac,
              render: (row) => formatPct(row.derivation_share_of_faac),
            },
            {
              key: 'growth',
              header: 'IGR YoY',
              align: 'right',
              sortValue: (row) => row.igr_yoy_growth,
              render: (row) => formatGrowth(row.igr_yoy_growth),
            },
          ]}
        />
      </Card>
    </div>
  )
}
