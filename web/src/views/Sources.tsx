import { Card, SectionHeading } from '../components/ui'
import type { Metadata, SourceBlock } from '../types'

const DEFINITIONS: { term: string; meaning: string }[] = [
  {
    term: 'Net FAAC',
    meaning: 'The amount a state or the FCT received from the Federation Account after published deductions.',
  },
  {
    term: 'Gross FAAC',
    meaning: 'The amount before those deductions.',
  },
  {
    term: 'VAT',
    meaning: 'The value-added tax share included in the state’s FAAC allocation.',
  },
  {
    term: 'Derivation',
    meaning: 'The extra share paid to mineral-producing states, often described as the 13% derivation.',
  },
  {
    term: 'IGR',
    meaning: 'Internally generated revenue: taxes and other revenue the state raised itself.',
  },
  {
    term: 'Dependence ratio',
    meaning: '2025 net FAAC divided by 2025 net FAAC plus 2025 IGR. Rank 1 is the most reliant on FAAC.',
  },
  {
    term: 'Derivation share of FAAC',
    meaning: '2025 derivation divided by 2025 net FAAC.',
  },
  {
    term: 'IGR year-on-year growth',
    meaning: 'The change from 2024 IGR to 2025 IGR, as a share of the 2024 figure.',
  },
  {
    term: 'Domestic debt',
    meaning: 'The DMO stock of sub-national domestic debt. The latest quarter in this project is 30 June 2026.',
  },
  {
    term: 'Per person',
    meaning: 'A naira amount divided by the state’s 2023 population.',
  },
  {
    term: 'Debt as years of IGR',
    meaning: 'June 2026 domestic debt divided by 2025 IGR. It is a scale comparison, not a repayment plan.',
  },
  {
    term: 'Allocation month',
    meaning: 'The month FAAC was shared. It usually relates to revenue collected in the previous month.',
  },
]

export function Sources({ metadata }: { metadata: Metadata }) {
  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <p className="text-[0.78rem] font-semibold tracking-[0.16em] uppercase">Sources and notes</p>
        <h1 className="mt-2 font-serif text-[2rem] leading-tight font-bold sm:text-[2.4rem]">
          Where every figure comes from.
        </h1>
        <p className="mt-3 text-[1.02rem] leading-relaxed">
          Project State Money uses official publications from the National Bureau of
          Statistics and the Debt Management Office. Nothing on these pages is estimated,
          interpolated, or filled in from a neighbouring month.
        </p>
      </header>

      <Card className="border-2 border-black">
        <p className="font-serif text-[1.35rem] leading-snug font-bold">
          {metadata.disclaimer}
        </p>
        <p className="mt-2 text-[0.98rem] leading-relaxed">
          FAAC allocations and IGR are receipts as published. Domestic debt is a stock as
          published. None of these figures is a spending total, a budget, or a measure of
          what a state spent on salaries, roads, or schools.
        </p>
      </Card>

      <Card>
        <SectionHeading kicker="Coverage" title="What is loaded in this dashboard." />
        <ul className="space-y-2 text-[0.98rem] leading-relaxed">
          <li>
            FAAC: {metadata.faac.months_loaded} allocation months, from{' '}
            {metadata.faac.allocation_month_range[0]} to {metadata.faac.allocation_month_range[1]}.
            Revenue months run from {metadata.faac.revenue_month_range[0]} to{' '}
            {metadata.faac.revenue_month_range[1]}.
          </li>
          <li>Months loaded: {metadata.faac.allocation_months_loaded.join(', ')}.</li>
          <li>IGR: yearly totals for {metadata.igr.year_range[0]}–{metadata.igr.year_range[1]}.</li>
          <li>
            Domestic debt: {metadata.debt.quarters_loaded} quarters, from{' '}
            {metadata.debt.quarter_end_range[0]} to {metadata.debt.latest_quarter_end}.
          </li>
          <li>
            Population: {metadata.population.year}. {metadata.population.source}. Total{' '}
            {metadata.population.total.toLocaleString('en-NG')}.{' '}
            <a href={metadata.population.source_url} target="_blank" rel="noreferrer">
              Source file
            </a>
          </li>
          <li>{metadata.summary_year_note}</li>
          <li>{metadata.dependence_formula}</li>
        </ul>
      </Card>

      <Card>
        <SectionHeading
          kicker="Missing month"
          title="October 2024 is blank on purpose."
        />
        <p className="text-[0.98rem] leading-relaxed">{metadata.faac.missing_months_note}</p>
      </Card>

      <Card>
        <SectionHeading
          kicker="Published variances"
          title="Five months where the State Details total and the 36-state sum differ."
          lede="These notes are reproduced as published in the project file. They are not adjustments made on this site."
        />
        <ol className="list-decimal space-y-3 pl-5 text-[0.95rem] leading-relaxed">
          {metadata.variance_notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ol>
      </Card>

      <SourceCard title="FAAC allocations" block={metadata.sources.faac} extra="Office of the Accountant-General of the Federation, published through NBS Catalog 156." />
      <SourceCard title="State IGR" block={metadata.sources.igr} extra="NBS Catalog 170. Yearly state IGR in this project covers 2019 to 2025." />
      <SourceCard title="Population" block={metadata.sources.population} extra={metadata.population.source} />
      <SourceCard title="Sub-national domestic debt" block={metadata.sources.debt} extra="Debt Management Office, states and FCT domestic debt stock." />

      <Card>
        <SectionHeading kicker="Definitions" title="The measures used on these pages." />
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

function SourceCard({
  title,
  block,
  extra,
}: {
  title: string
  block: SourceBlock
  extra: string
}) {
  return (
    <Card>
      <SectionHeading kicker="Official source" title={title} lede={`${block.publisher}. ${extra}`} />
      <p className="mb-3 text-[0.95rem]">
        Catalogue:{' '}
        <a href={block.catalog_url} target="_blank" rel="noreferrer" className="break-all">
          {block.catalog_url}
        </a>
      </p>
      <ul className="space-y-2 text-[0.9rem]">
        {block.files.map((file) => (
          <li key={file.source_url} className="break-all [overflow-wrap:anywhere]">
            <a href={file.source_url} target="_blank" rel="noreferrer">
              {file.file}
            </a>
          </li>
        ))}
      </ul>
    </Card>
  )
}
