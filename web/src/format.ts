const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export function formatNairaExact(value: number): string {
  return `₦${value.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatNairaCompact(value: number): string {
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 1e12) return `${sign}₦${(abs / 1e12).toFixed(2)}T`
  if (abs >= 1e9) return `${sign}₦${(abs / 1e9).toFixed(2)}B`
  if (abs >= 1e6) return `${sign}₦${(abs / 1e6).toFixed(2)}M`
  if (abs >= 1e3) return `${sign}₦${(abs / 1e3).toFixed(1)}K`
  return `${sign}₦${abs.toFixed(0)}`
}

export function formatNairaAxis(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1e12) return `₦${(value / 1e12).toFixed(1)}T`
  if (abs >= 1e9) return `₦${(value / 1e9).toFixed(0)}B`
  if (abs >= 1e6) return `₦${(value / 1e6).toFixed(0)}M`
  if (abs >= 1e3) return `₦${(value / 1e3).toFixed(0)}K`
  return `₦${value.toFixed(0)}`
}

export function formatPerson(value: number): string {
  return `₦${Math.round(value).toLocaleString('en-NG')}`
}

export function formatPop(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`
  return value.toLocaleString('en-NG')
}

export function formatPct(ratio: number, digits = 2): string {
  return `${(ratio * 100).toFixed(digits)}%`
}

export function formatGrowth(ratio: number): string {
  const pct = ratio * 100
  const sign = pct > 0 ? '+' : ''
  return `${sign}${pct.toFixed(2)}%`
}

export function formatYears(value: number): string {
  return `${value.toFixed(2)} years`
}

export function formatMonth(allocationMonth: string): string {
  const [year, month] = allocationMonth.split('-')
  const idx = Number(month) - 1
  return `${MONTHS[idx]} ${year}`
}

export function formatMonthShort(allocationMonth: string): string {
  const [year, month] = allocationMonth.split('-')
  const idx = Number(month) - 1
  return `${MONTHS[idx]} ${year.slice(2)}`
}

export function formatQuarter(year: number, quarter: string): string {
  return `${quarter} ${year}`
}

