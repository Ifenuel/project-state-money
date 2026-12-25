import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataTable, type Column } from '../components/table'
import { Card, KpiCard, SectionHeading, Tip, Toggle, axisTick } from '../components/ui'
import {
  formatMonth,
  formatNairaAxis,
  formatNairaCompact,
  formatNairaExact,
  formatPct,
} from '../format'
import { COLORS, type FaacStateMonth, type StateMoneyData } from '../types'
import { useIsNarrow } from '../hooks'

type Period = 'all' | '2025' | 'latest'

export function Deductions({
  data,
  onOpenState,
}: {
  data: StateMoneyData
  onOpenState: (state: string) => void
}) {
  const [state, setState] = useState('Lagos')
  const [period, setPeriod] = useState<Period>('all')
  const narrow = useIsNarrow()

  const states = useMemo(
    () => [...new Set(data.faac_monthly.state_level.map((row) => row.state))].sort(),
    [data.faac_monthly.state_level],
  )
  const latestMonth = useMemo(() => {
    const months = data.faac_monthly.state_level.map((row) => row.allocation_month).sort()
    return months[months.length - 1] ?? ''
  }, [data.faac_monthly.state_level])

  const rows = useMemo(() => {
    return data.faac_monthly.state_level
      .filter((row) => row.state === state)
      .filter((row) => {
        if (period === '2025') return row.allocation_month.startsWith('2025')
        if (period === 'latest') return row.allocation_month === latestMonth
        return true
      })
      .sort((a, b) => b.allocation_month.localeCompare(a.allocation_month))
  }, [data.faac_monthly.state_level, state, period, latestMonth])

  const totals = useMemo(() => {
    const sum = (pick: (row: FaacStateMonth) => number) => rows.reduce((acc, row) => acc + pick(row), 0)
    const grossAllocation = sum((r) => r.gross_allocation_naira)
    const deductions = sum((r) => r.total_deductions_naira)
    return {
      grossStatutory: sum((r) => r.gross_statutory_total_naira),
      grossVat: sum((r) => r.gross_vat_naira),
      grossAllocation,
      external: sum((r) => r.deductions_external_debt_naira),
      ispo: sum((r) => r.deductions_ispo_naira),
      other: sum((r) => r.deductions_other_naira),
      deductions,
      netStatutory: sum((r) => r.net_statutory_naira),
      vat: sum((r) => r.vat_naira),
      netAllocation: sum((r) => r.net_allocation_naira),
      share: grossAllocation > 0 ? deductions / grossAllocation : 0,
      months: rows.length,
    }
  }, [rows])

  const periodLabel =
    period === 'latest' ? formatMonth(latestMonth) : period === '2025' ? '2025' : 'Aug 2024 to Aug 2026'

  const breakdown = [
    { name: 'External debt', value: totals.external, color: COLORS.debt },
    { name: 'ISPO', value: totals.ispo, color: COLORS.faac },
    { name: 'Other', value: totals.other, color: COLORS.igr },
  ]

  const columns: Column<FaacStateMonth>[] = [
    {
      key: 'month',
      header: 'Allocation month',
      sortValue: (row) => row.allocation_month,
      render: (row) => formatMonth(row.allocation_month),
    },
    {
      key: 'grossStatutory',
      header: 'Gross statutory',
      align: 'right',
      sortValue: (row) => row.gross_statutory_total_naira,
      render: (row) => formatNairaCompact(row.gross_statutory_total_naira),
    },
    {
      key: 'external',
      header: 'External debt',
      align: 'right',
      sortValue: (row) => row.deductions_external_debt_naira,
      render: (row) => formatNairaCompact(row.deductions_external_debt_naira),
    },
    {
      key: 'ispo',
      header: 'ISPO',
      align: 'right',
      sortValue: (row) => row.deductions_ispo_naira,
      render: (row) => formatNairaCompact(row.deductions_ispo_naira),
    },
    {
      key: 'other',
      header: 'Other',
      align: 'right',
      sortValue: (row) => row.deductions_other_naira,
      render: (row) => formatNairaCompact(row.deductions_other_naira),
    },
    {
      key: 'total',
      header: 'Total deductions',
      align: 'right',
      sortValue: (row) => row.total_deductions_naira,
      render: (row) => formatNairaCompact(row.total_deductions_naira),
    },
    {
      key: 'netStatutory',
      header: 'Net statutory',
      align: 'right',
      sortValue: (row) => row.net_statutory_naira,
      render: (row) => formatNairaCompact(row.net_statutory_naira),
    },
    {
      key: 'vat',
      header: 'Net VAT',
      align: 'right',
      sortValue: (row) => row.vat_naira,
      render: (row) => formatNairaCompact(row.vat_naira),
    },
    {
      key: 'netAllocation',
      header: 'Net allocation',
      align: 'right',
      sortValue: (row) => row.net_allocation_naira,
      render: (row) => formatNairaCompact(row.net_allocation_naira),
    },
  ]

  return (
    <div className="space-y-7">
      <header className="max-w-3xl sm:pt-3">
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.2em] uppercase text-[#6b675c]!">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#14532d]" />
          Deductions
        </p>
        <h1 className="mt-3 font-serif text-[2.35rem] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[3.3rem]">
          What is taken out before a state is paid.
        </h1>
        <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-[#3d3b34]!">
          The gross figure is not what a state takes home. External debt, ISPO and other deductions
          are removed first. Choose a state and a period to see the full path from gross to net.
        </p>
      </header>

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <label className="flex flex-col gap-1 text-[0.8rem] font-semibold">
            State
            <select
              value={state}
              onChange={(event) => setState(event.target.value)}
              className="min-w-[12rem] rounded-xl border border-[#dcd6c8] bg-white px-3.5 py-2.5 text-[0.95rem] font-normal shadow-[0_1px_2px_rgba(20,18,10,0.04)] focus:border-[#14532d] focus:outline-none"
            >
              {states.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <Toggle
            label="Period"
            value={period}
            onChange={(id) => setPeriod(id as Period)}
            options={[
              { id: 'all', label: 'All months' },
              { id: '2025', label: '2025' },
              { id: 'latest', label: 'Latest month' },
            ]}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={`Gross allocation · ${state}`}
          value={formatNairaCompact(totals.grossAllocation)}
          note={`${periodLabel}. Exact total ${formatNairaExact(totals.grossAllocation)}.`}
          accent={COLORS.faac}
        />
        <KpiCard
          label="Total deductions"
          value={formatNairaCompact(totals.deductions)}
          note={`External debt ${formatNairaCompact(totals.external)}, ISPO ${formatNairaCompact(totals.ispo)}, other ${formatNairaCompact(totals.other)}.`}
          accent={COLORS.debt}
        />
        <KpiCard
          label="Net allocation"
          value={formatNairaCompact(totals.netAllocation)}
          note={`Net statutory plus net VAT. Exact total ${formatNairaExact(totals.netAllocation)}.`}
          accent={COLORS.faac}
        />
        <KpiCard
          label="Share of gross deducted"
          value={formatPct(totals.share)}
          note={`Deductions as a share of gross allocation. ${totals.months} month${totals.months === 1 ? '' : 's'} in this view.`}
          accent={COLORS.igr}
        />
      </div>

      <Card>
        <SectionHeading
          kicker="Where the deductions go"
          title="External debt takes the largest bite from the gross allocation."
          lede="Hover a bar for the exact amount and the share of total deductions."
        />
        <div className="chart-scroll" style={{ height: narrow ? 260 : 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={breakdown}
              layout="vertical"
              margin={{ top: 8, right: 24, bottom: 0, left: 12 }}
            >
              <CartesianGrid stroke="#EBE6DA" horizontal={false} />
              <XAxis type="number" tick={axisTick(11)} tickFormatter={formatNairaAxis} />
              <YAxis type="category" dataKey="name" width={100} tick={axisTick(12)} />
              <Tooltip
                cursor={{ fill: 'rgba(20,83,45,0.08)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const item = payload[0]?.payload as { name?: string; value?: number } | undefined
                  if (!item?.name || item.value === undefined) return null
                  return (
                    <Tip
                      title={item.name}
                      rows={[
                        { label: 'Amount', value: formatNairaCompact(item.value) },
                        {
                          label: 'Share of deductions',
                          value: formatPct(totals.deductions > 0 ? item.value / totals.deductions : 0),
                        },
                      ]}
                    />
                  )
                }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={24}>
                {breakdown.map((item) => (
                  <Cell key={item.name} fill={item.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            kicker={`Monthly detail · ${state}`}
            title="Gross to net, month by month."
            lede="Click a column heading to sort. Amounts are as published by the office that releases the data."
          />
          <button
            type="button"
            onClick={() => onOpenState(state)}
            className="min-h-11 rounded-full border border-[#E6E1D6] bg-white px-4 py-2 text-[0.88rem] font-semibold whitespace-nowrap shadow-[0_1px_2px_rgba(20,18,10,0.04)] hover:shadow-[0_6px_18px_-10px_rgba(20,18,10,0.25)]"
          >
            Open {state} profile
          </button>
        </div>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => `${row.state}-${row.allocation_month}`}
          initialSort={{ key: 'month', direction: 'desc' }}
        />
      </Card>
    </div>
  )
}
