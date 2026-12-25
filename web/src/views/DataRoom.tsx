import { Card, SectionHeading } from '../components/ui'
import { formatMonth } from '../format'
import type { StateMoneyData } from '../types'

type Row = Record<string, string | number | null>

function toCsv(rows: Row[]): string {
  if (!rows.length) return ''
  const headers = Object.keys(rows[0])
  const escape = (value: string | number | null): string => {
    if (value === null || value === undefined) return ''
    const text = String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return [headers.join(','), ...rows.map((row) => headers.map((key) => escape(row[key])).join(','))].join('\n')
}

function download(filename: string, rows: Row[]) {
  const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const GLOSSARY: { term: string; meaning: string }[] = [
  {
    term: 'FAAC',
    meaning: 'Federation Account Allocation Committee. The body that shares money collected into the Federation Account each month.',
  },
  {
    term: 'Gross allocation',
    meaning: 'The state share before any deductions are taken out.',
  },
  {
    term: 'Net allocation',
    meaning: 'The amount a state actually receives after deductions. Net statutory plus net VAT.',
  },
  {
    term: 'Statutory allocation',
    meaning: 'The state share from the main Federation Account pool.',
  },
  {
    term: 'Derivation (13%)',
    meaning: 'Money paid back to oil and gas producing states. It is on top of their usual share.',
  },
  {
    term: 'VAT',
    meaning: 'Value Added Tax. The part of the VAT pool shared to states and the FCT.',
  },
  {
    term: 'Deductions',
    meaning: 'Amounts taken from the gross share before a state is paid, such as external debt, ISPO and other items.',
  },
  {
    term: 'ISPO',
    meaning: 'An item that appears among state deductions in the FAAC releases.',
  },
  {
    term: 'IGR',
    meaning: 'Internally generated revenue. Money a state raises on its own, like taxes and fees.',
  },
  {
    term: 'Domestic debt',
    meaning: 'Borrowing raised inside Nigeria. This project uses the Debt Management Office figures for 30 June 2026.',
  },
  {
    term: 'Dependence ratio',
    meaning: 'Net FAAC as a share of a state total revenue (FAAC plus IGR). A high value means the state relies on Abuja.',
  },
]

export function DataRoom({
  data,
}: {
  data: StateMoneyData
}) {
  const latest = formatMonth(data.metadata.faac.allocation_month_range[1])
  const sources: { key: string; title: string }[] = [
    { key: 'faac', title: 'FAAC monthly disbursements' },
    { key: 'igr', title: 'State internally generated revenue' },
    { key: 'debt', title: 'Sub-national domestic debt' },
    { key: 'population', title: 'State population' },
  ]

  const files: { name: string; label: string; rows: Row[]; note: string }[] = [
    {
      name: 'state_money_faac_monthly_state.csv',
      label: 'FAAC monthly by state',
      rows: data.faac_monthly.state_level as unknown as Row[],
      note: `${data.faac_monthly.state_level.length} rows. Every state and month, with deductions and net allocation.`,
    },
    {
      name: 'state_money_faac_monthly_national.csv',
      label: 'FAAC national monthly totals',
      rows: data.faac_monthly.national_monthly_totals as unknown as Row[],
      note: `${data.faac_monthly.national_monthly_totals.length} rows. Federation gross, FGN, states, LGCs and the 13% fund.`,
    },
    {
      name: 'state_money_summary_2025.csv',
      label: 'State summary, 2025',
      rows: data.state_summary_2025 as unknown as Row[],
      note: '37 rows. 2025 net FAAC, IGR, debt and population beside each state.',
    },
    {
      name: 'state_money_igr_yearly.csv',
      label: 'State IGR by year',
      rows: data.igr_yearly as unknown as Row[],
      note: `${data.igr_yearly.length} rows. Internally generated revenue from 2019 to 2025.`,
    },
    {
      name: 'state_money_debt_quarterly.csv',
      label: 'Domestic debt by quarter',
      rows: data.debt_quarterly as unknown as Row[],
      note: `${data.debt_quarterly.length} rows. Domestic debt stock from Q4 2016 to Q2 2026.`,
    },
  ]

  return (
    <div className="space-y-7">
      <header className="max-w-3xl sm:pt-3">
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.2em] uppercase text-[#6b675c]!">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#14532d]" />
          Data room
        </p>
        <h1 className="mt-3 font-serif text-[2.35rem] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[3.3rem]">
          Download the numbers behind every chart.
        </h1>
        <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-[#3d3b34]!">
          Every file is the same data that feeds the charts on this site. Last data update:{' '}
          <strong>{latest} FAAC allocation</strong>. Amounts are as published and are not spending.
        </p>
      </header>

      <Card>
        <SectionHeading
          kicker="CSV downloads"
          title="Five files, one click each."
          lede="Files open in Excel, Google Sheets or any data tool. Columns keep the same names used in the Power BI model."
        />
        <ul className="divide-y divide-[#ece7db]">
          {files.map((file) => (
            <li key={file.name} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[0.98rem] font-semibold">{file.label}</p>
                <p className="mt-0.5 text-[0.84rem] leading-snug text-[#55524a]!">{file.note}</p>
              </div>
              <button
                type="button"
                onClick={() => download(file.name, file.rows)}
                className="min-h-11 shrink-0 rounded-full bg-[#14532d] px-5 py-2 text-[0.88rem] font-semibold text-white! transition hover:bg-[#0f3f22]"
              >
                Download CSV
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionHeading
          kicker="Sources"
          title="Where the published figures come from."
          lede="Each table carries its source file in the CSV, so any number can be traced back to the release."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {sources.map((source) => {
            const block = data.metadata.sources[source.key as keyof StateMoneyData['metadata']['sources']]
            if (!block) return null
            return (
              <article key={source.key} className="rounded-xl border border-[#ece7db] bg-[#fbfaf6] p-4">
                <p className="text-[0.7rem] font-semibold tracking-[0.16em] uppercase text-[#6b675c]!">
                  {source.title}
                </p>
                <p className="mt-1.5 text-[0.95rem] leading-snug font-semibold">{block.publisher}</p>
                <a
                  href={block.catalog_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-[0.84rem] break-all"
                >
                  {block.catalog_url}
                </a>
                <ul className="mt-3 space-y-1 text-[0.8rem] leading-snug text-[#55524a]!">
                  {(block.files ?? []).slice(0, 4).map((file) => (
                    <li key={file.file}>{file.file}</li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </Card>

      <Card>
        <SectionHeading
          kicker="Glossary"
          title="Plain words for the terms used here."
        />
        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {GLOSSARY.map((item) => (
            <div key={item.term}>
              <dt className="text-[0.92rem] font-semibold">{item.term}</dt>
              <dd className="mt-1 text-[0.88rem] leading-relaxed text-[#4a473e]!">{item.meaning}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}
