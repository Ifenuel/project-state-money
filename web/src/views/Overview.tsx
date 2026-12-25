import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, KpiCard, LegendKey, SectionHeading, Tip, Toggle, ZoneTick, axisTick } from '../components/ui'
import { nationalTotals } from '../data'
import {
  formatMonth,
  formatMonthShort,
  formatNairaCompact,
  formatNairaExact,
  formatPerson,
  formatPop,
} from '../format'
import { useIsNarrow } from '../hooks'
import { COLORS, ZONE_ORDER, type StateMoneyData } from '../types'
import { useMemo, useState } from 'react'

export function Overview({
  data,
  onOpenState,
}: {
  data: StateMoneyData
  onOpenState: (state: string) => void
}) {
  const totals = nationalTotals(data)
  const ytd2026 = useMemo(() => {
    const rows = data.faac_monthly.national_monthly_totals.filter((row) =>
      row.allocation_month.startsWith('2026'),
    )
    return {
      months: rows.length,
      net: rows.reduce((sum, row) => sum + row.net_allocation_naira, 0),
    }
  }, [data.faac_monthly.national_monthly_totals])
  const [zoneMode, setZoneMode] = useState<'total' | 'person'>('total')
  const [rankMode, setRankMode] = useState<'total' | 'person'>('total')
  const narrow = useIsNarrow()

  const zoneRows = useMemo(() => {
    const byName = new Map(data.zone_summary_2025.map((zone) => [zone.zone, zone]))
    return ZONE_ORDER.map((name) => {
      const zone = byName.get(name)
      if (!zone) return null
      return {
        zone: name,
        faac: zoneMode === 'total' ? zone.faac_2025_net_naira : zone.faac_per_person_naira,
        igr: zoneMode === 'total' ? zone.igr_2025_naira : zone.igr_per_person_naira,
        faacExact: zoneMode === 'total' ? zone.faac_2025_net_naira : zone.faac_per_person_naira,
        igrExact: zoneMode === 'total' ? zone.igr_2025_naira : zone.igr_per_person_naira,
      }
    }).filter((row): row is NonNullable<typeof row> => row !== null)
  }, [data.zone_summary_2025, zoneMode])

  const timeline = useMemo(() => {
    const rows = [...data.faac_monthly.national_monthly_totals].sort((a, b) =>
      a.allocation_month.localeCompare(b.allocation_month),
    )
    const points: {
      key: string
      label: string
      full: string
      net: number | null
      gross: number | null
      vat: number | null
      derivation: number | null
    }[] = []
    const gaps: Record<string, { key: string; label: string; full: string }> = {
      '2024-11': { key: '2024-10', label: 'Oct 24', full: 'October 2024' },
      '2026-10': { key: '2026-09', label: 'Sep 26', full: 'September 2026' },
    }
    for (const row of rows) {
      const gap = gaps[row.allocation_month]
      if (gap) {
        points.push({
          key: gap.key,
          label: gap.label,
          full: gap.full,
          net: null,
          gross: null,
          vat: null,
          derivation: null,
        })
      }
      points.push({
        key: row.allocation_month,
        label: formatMonthShort(row.allocation_month),
        full: formatMonth(row.allocation_month),
        net: row.net_allocation_naira,
        gross: row.gross_allocation_naira,
        vat: row.vat_naira,
        derivation: row.derivation_naira,
      })
    }
    return points
  }, [data.faac_monthly.national_monthly_totals])

  const ranking = useMemo(() => {
    const metric = rankMode === 'total' ? 'faac_2025_net_naira' : 'faac_per_person_naira'
    const ordered = [...data.state_summary_2025].sort((a, b) => b[metric] - a[metric])
    const mapRow = (row: (typeof ordered)[number]) => ({
      state: row.state,
      value: row[metric],
    })
    return {
      top: ordered.slice(0, 5).map(mapRow),
      bottom: ordered.slice(-5).reverse().map(mapRow),
    }
  }, [data.state_summary_2025, rankMode])

  const southSouth = data.zone_summary_2025.find((zone) => zone.zone === 'South South')
  const southWest = data.zone_summary_2025.find((zone) => zone.zone === 'South West')

  return (
    <div className="space-y-7">
      <header className="max-w-3xl sm:pt-3">
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.2em] uppercase text-[#6b675c]!">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#14532d]" />
          Nigeria · 36 states and the FCT
        </p>
        <h1 className="mt-3 font-serif text-[2.35rem] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[3.3rem]">
          Where the Federation Account goes, and what states raise themselves.
        </h1>
        <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-[#3d3b34]!">
          Every month, money collected into Nigeria’s Federation Account is shared out.
          This project looks at the part that reaches the 36 states and the FCT: the latest
          net allocations through October 2026, the 2025 full year, the revenue each state
          raised on its own, and the domestic debt still on the books in June 2026. I put the published NBS and DMO figures in one
          place so a citizen, a journalist, or a researcher can read a home state without
          opening a stack of spreadsheets.
        </p>
        <p className="mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-[#6b675c]!">
          {data.metadata.summary_year_note} {data.metadata.disclaimer}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="2026 Net FAAC, Jan to Oct"
          value={formatNairaCompact(ytd2026.net)}
          note={`${ytd2026.months} published months: January to August and October. September 2026 was not published. Exact total ${formatNairaExact(ytd2026.net)}.`}
          accent={COLORS.faac}
        />
        <KpiCard
          label="2025 Net FAAC"
          value={formatNairaCompact(totals.faac)}
          note={`Sum of net allocations to 36 states and the FCT. Exact total ${formatNairaExact(totals.faac)}.`}
          accent={COLORS.faac}
        />
        <KpiCard
          label="2025 State IGR"
          value={formatNairaCompact(totals.igr)}
          note={`Internally generated revenue, all 37. Exact total ${formatNairaExact(totals.igr)}.`}
          accent={COLORS.igr}
        />
        <KpiCard
          label="Domestic Debt Jun 2026"
          value={formatNairaCompact(totals.debt)}
          note={`Sub-national domestic debt stock at 30 June 2026. Exact total ${formatNairaExact(totals.debt)}.`}
          accent={COLORS.debt}
        />
        <KpiCard
          label="2023 Population"
          value={formatPop(totals.population)}
          note={`${totals.population.toLocaleString('en-NG')} people, NPC via NBS Demographic Bulletin 2023.`}
          accent={COLORS.ink}
        />
      </div>

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            kicker="Geopolitical zones"
            title="South South received the most FAAC. South West raised the most of its own."
            lede={
              southSouth && southWest
                ? `In 2025 the South South’s six states received ${formatNairaCompact(southSouth.faac_2025_net_naira)} in net FAAC. The South West raised ${formatNairaCompact(southWest.igr_2025_naira)} in IGR, more than any other zone, with Lagos carrying most of that total.`
                : undefined
            }
          />
          <Toggle
            label="Compare"
            value={zoneMode}
            onChange={(id) => setZoneMode(id as 'total' | 'person')}
            options={[
              { id: 'total', label: 'Total ₦' },
              { id: 'person', label: 'Per person ₦' },
            ]}
          />
        </div>
        <div className="h-[340px] w-full sm:h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={zoneRows} margin={{ top: 12, right: 8, left: 8, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke={COLORS.line} />
              <XAxis dataKey="zone" tick={<ZoneTick />} interval={0} height={48} />
              <YAxis
                tick={axisTick(12)}
                tickFormatter={(value: number) =>
                  zoneMode === 'total' ? formatNairaCompact(value) : formatPerson(value)
                }
                width={72}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  const faac = Number(payload.find((item) => item.dataKey === 'faac')?.value ?? 0)
                  const igr = Number(payload.find((item) => item.dataKey === 'igr')?.value ?? 0)
                  const money = zoneMode === 'total' ? formatNairaExact : formatPerson
                  return (
                    <Tip
                      title={String(label)}
                      rows={[
                        { label: 'FAAC', value: money(faac), color: COLORS.faac },
                        { label: 'IGR', value: money(igr), color: COLORS.igr },
                      ]}
                    />
                  )
                }}
              />
              <Bar dataKey="faac" name="Net FAAC" fill={COLORS.faac} maxBarSize={36} />
              <Bar dataKey="igr" name="State IGR" fill={COLORS.igr} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <LegendKey
          items={[
            { color: COLORS.faac, label: 'Net FAAC, 2025' },
            { color: COLORS.igr, label: 'State IGR, 2025' },
          ]}
        />
      </Card>

      <Card>
        <SectionHeading
          kicker="Monthly allocations"
          title="Net FAAC to states and the FCT, August 2024 to October 2026."
          lede="The line breaks at October 2024 and September 2026. Those allocation months were not published, so they are left blank. They are not estimated."
        />
        <div className="h-[320px] w-full sm:h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timeline} margin={{ top: 28, right: 12, left: 8, bottom: 8 }}>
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
                    const point = payload[0]?.payload as (typeof timeline)[number]
                    if (point.net == null) {
                      return (
                        <Tip
                          title={point.full}
                          rows={[
                            {
                              label: 'Status',
                              value: 'Not published',
                            },
                          ]}
                        />
                      )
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
                {timeline
                  .filter((point) => point.net == null)
                  .map((point) => (
                    <ReferenceLine
                      key={point.key}
                      x={point.label}
                      stroke="#000000"
                      strokeDasharray="3 3"
                      label={{
                        value: `${point.full} not published`,
                        fill: '#000000',
                        fontSize: 11,
                        position: 'top',
                      }}
                    />
                  ))}
                <Line
                  type="monotone"
                  dataKey="net"
                  name="Net FAAC"
                  stroke={COLORS.faac}
                  strokeWidth={2.25}
                  connectNulls={false}
                  dot={{ r: 3, fill: COLORS.faac, stroke: COLORS.faac }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
        </div>
        <p className="mt-3 max-w-3xl text-[0.92rem] leading-relaxed">
          {data.metadata.faac.missing_months_note}
        </p>
      </Card>

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            kicker="Who received what"
            title={
              rankMode === 'total'
                ? 'Delta, Rivers, Lagos, Akwa Ibom and Bayelsa received the most net FAAC in 2025.'
                : 'Per person, Bayelsa and Delta sit far above the rest.'
            }
            lede="The same five names do not lead both lists. A large allocation can look smaller once it is divided by population, and a smaller state can look large per person."
          />
          <Toggle
            label="Rank by"
            value={rankMode}
            onChange={(id) => setRankMode(id as 'total' | 'person')}
            options={[
              { id: 'total', label: 'Total' },
              { id: 'person', label: 'Per person' },
            ]}
          />
        </div>
        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          <RankBars title="Highest five" rows={ranking.top} mode={rankMode} onOpenState={onOpenState} />
          <RankBars title="Lowest five" rows={ranking.bottom} mode={rankMode} onOpenState={onOpenState} />
        </div>
      </Card>
    </div>
  )
}

function RankBars({
  title,
  rows,
  mode,
  onOpenState,
}: {
  title: string
  rows: { state: string; value: number }[]
  mode: 'total' | 'person'
  onOpenState: (state: string) => void
}) {
  return (
    <div>
      <h3 className="mb-2 font-serif text-lg font-bold">{title}</h3>
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
            <CartesianGrid horizontal={false} stroke={COLORS.line} />
            <XAxis
              type="number"
              tick={axisTick(11)}
              tickFormatter={(value: number) =>
                mode === 'total' ? formatNairaCompact(value) : formatPerson(value)
              }
            />
            <YAxis type="category" dataKey="state" tick={axisTick(12)} width={108} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const row = payload[0]?.payload as { state: string; value: number }
                return (
                  <Tip
                    title={row.state}
                    rows={[
                      {
                        label: mode === 'total' ? '2025 net FAAC' : 'FAAC per person',
                        value: mode === 'total' ? formatNairaExact(row.value) : formatPerson(row.value),
                        color: COLORS.faac,
                      },
                    ]}
                  />
                )
              }}
            />
            <Bar
              dataKey="value"
              fill={COLORS.faac}
              maxBarSize={18}
              cursor="pointer"
              onClick={(entry) => {
                const state = (entry as { state?: string }).state
                if (state) onOpenState(state)
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-[0.8rem]">Select a bar to open that state’s profile.</p>
    </div>
  )
}
