import { Card, SectionHeading } from '../components/ui'
import type { Metadata } from '../types'

const DEFINITIONS: { term: string; meaning: string }[] = [
  {
    term: 'Net FAAC',
    meaning: 'The amount a state or the FCT received from the Federation Account after published deductions.',
  },
  {
    term: 'Gross FAAC',
    meaning: 'The amount allocated before statutory deductions.',
  },
  {
    term: 'VAT',
    meaning: 'The value-added tax share included in the state’s FAAC allocation.',
  },
  {
    term: 'Derivation',
    meaning: 'The extra share paid to mineral-producing states (13% derivation).',
  },
  {
    term: 'IGR',
    meaning: 'Internally generated revenue: taxes and other revenue raised directly by the state.',
  },
  {
    term: 'Dependence ratio',
    meaning: '2025 net FAAC divided by combined 2025 net FAAC and 2025 IGR. Rank 1 is the most reliant on FAAC.',
  },
  {
    term: 'Derivation share of FAAC',
    meaning: '2025 derivation divided by 2025 net FAAC.',
  },
  {
    term: 'IGR year-on-year growth',
    meaning: 'The change from 2024 IGR to 2025 IGR as a percentage of the 2024 figure.',
  },
  {
    term: 'Domestic debt',
    meaning: 'Published sub-national domestic debt stock. The latest quarter loaded is 30 June 2026.',
  },
  {
    term: 'Per person',
    meaning: 'A naira amount divided by the state’s 2023 population projection.',
  },
  {
    term: 'Debt as years of IGR',
    meaning: 'June 2026 domestic debt divided by 2025 IGR — a scale comparison, not a repayment schedule.',
  },
  {
    term: 'Allocation month',
    meaning: 'The month FAAC was shared. It typically corresponds to revenue collected in the prior month.',
  },
]

const AGENCIES = [
  {
    title: 'Federation Account Allocations (FAAC)',
    agency: 'National Bureau of Statistics (NBS) / Office of the Accountant-General of the Federation',
    scope: 'Monthly net and gross disbursements across all 36 states and the FCT.',
  },
  {
    title: 'State Internally Generated Revenue (IGR)',
    agency: 'National Bureau of Statistics (NBS)',
    scope: 'Annual internally generated revenue by state.',
  },
  {
    title: 'Sub-National Domestic Debt',
    agency: 'Debt Management Office (DMO)',
    scope: 'Quarterly domestic debt stock for all 36 states and the FCT.',
  },
  {
    title: 'Population Baseline',
    agency: 'National Population Commission (NPC) via NBS',
    scope: '2023 state population projections used consistently for all per-person metrics.',
  },
]

export function Sources({ metadata }: { metadata: Metadata }) {
  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <p className="text-[0.78rem] font-semibold tracking-[0.16em] uppercase">Notes &amp; definitions</p>
        <h1 className="mt-2 font-serif text-[2rem] leading-tight font-bold sm:text-[2.4rem]">
          Methodology, coverage, and definitions.
        </h1>
        <p className="mt-3 text-[1.02rem] leading-relaxed">
          All figures in this dashboard are compiled from official Nigerian public-finance
          publications. Missing periods are left blank rather than estimated or interpolated.
        </p>
      </header>

      <Card className="border-2 border-black">
        <p className="font-serif text-[1.35rem] leading-snug font-bold">
          {metadata.disclaimer}
        </p>
        <p className="mt-2 text-[0.98rem] leading-relaxed">
          FAAC allocations and IGR represent receipts as published. Domestic debt represents
          outstanding debt stock as published. None of these figures is a state budget or a
          record of actual public spending.
        </p>
      </Card>

      <Card>
        <SectionHeading kicker="Coverage" title="Periods included in this dashboard." />
        <ul className="space-y-2 text-[0.98rem] leading-relaxed">
          <li>
            <strong>FAAC:</strong> {metadata.faac.months_loaded} monthly disbursements from{' '}
            {metadata.faac.allocation_month_range[0]} to {metadata.faac.allocation_month_range[1]}.
          </li>
          <li>
            <strong>State IGR:</strong> Annual totals from {metadata.igr.year_range[0]} to{' '}
            {metadata.igr.year_range[1]}.
          </li>
          <li>
            <strong>Domestic debt:</strong> {metadata.debt.quarters_loaded} quarterly snapshots
            through {metadata.debt.latest_quarter_end}.
          </li>
          <li>
            <strong>Population:</strong> {metadata.population.year} projections across all 36
            states and the FCT ({metadata.population.total.toLocaleString('en-NG')} total).
          </li>
          <li>
            <strong>Annual comparison year:</strong> 2025 (latest complete overlapping year for
            FAAC and IGR).
          </li>
        </ul>
      </Card>

      <Card>
        <SectionHeading
          kicker="Data gap"
          title="October 2024 is intentionally left blank."
        />
        <p className="text-[0.98rem] leading-relaxed">
          The October 2024 FAAC allocation month (September 2024 revenue) was not included in
          the official NBS release series and is kept blank rather than estimated.
        </p>
      </Card>

      <Card>
        <SectionHeading
          kicker="Official agencies"
          title="Data providers."
          lede="Every dataset is sourced from official federal agencies."
        />
        <dl className="space-y-4">
          {AGENCIES.map((item) => (
            <div key={item.title} className="border-t border-neutral-200 pt-3 first:border-t-0 first:pt-0">
              <dt className="font-semibold">{item.title}</dt>
              <dd className="text-[0.95rem] leading-relaxed">
                {item.agency} — {item.scope}
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <SectionHeading kicker="Definitions" title="How each metric is calculated." />
        <dl className="space-y-3">
          {DEFINITIONS.map((item) => (
            <div key={item.term}>
              <dt className="font-semibold">{item.term}</dt>
              <dd className="text-[0.95rem] leading-relaxed">{item.meaning}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}
