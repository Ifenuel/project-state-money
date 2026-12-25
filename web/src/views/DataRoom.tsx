import { Card, SectionHeading } from '../components/ui'
import { formatMonth } from '../format'
import type { StateMoneyData } from '../types'

const SOURCES: { title: string; body: string }[] = [
  {
    title: 'FAAC monthly allocations',
    body: 'The Office of the Accountant-General of the Federation (OAGF) publishes a monthly statement of how the Federation Account is shared. The numbers reach this site through the National Bureau of Statistics (NBS).',
  },
  {
    title: 'State internally generated revenue',
    body: 'The National Bureau of Statistics (NBS) publishes state IGR every year. This site uses the 2019 to 2025 series.',
  },
  {
    title: 'Domestic debt',
    body: 'The Debt Management Office (DMO) publishes the domestic debt stock of the 36 states and the FCT every quarter. This site uses the figures for 30 June 2026, the latest release.',
  },
  {
    title: 'State population',
    body: 'The National Population Commission (NPC) projects the population of each state. This site uses the 2023 figures published in the NBS Demographic Bulletin.',
  },
]

const GLOSSARY: { term: string; meaning: string }[] = [
  {
    term: 'FAAC',
    meaning: 'Federation Account Allocation Committee. It shares money collected into the Federation Account each month.',
  },
  {
    term: 'Gross allocation',
    meaning: 'A state share before any deductions are taken out.',
  },
  {
    term: 'Net allocation',
    meaning: 'What a state actually receives after deductions. Net statutory plus net VAT.',
  },
  {
    term: 'Derivation (13%)',
    meaning: 'Money paid back to oil and gas producing states, on top of their usual share.',
  },
  {
    term: 'Deductions',
    meaning: 'Amounts taken from the gross share before a state is paid, such as external debt, ISPO and other items.',
  },
  {
    term: 'IGR',
    meaning: 'Internally generated revenue. Money a state raises on its own.',
  },
  {
    term: 'Domestic debt',
    meaning: 'Borrowing raised inside Nigeria, as reported by the DMO.',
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

  return (
    <div className="space-y-7">
      <header className="max-w-3xl sm:pt-3">
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.2em] uppercase text-[#6b675c]!">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#14532d]" />
          Data room
        </p>
        <h1 className="mt-3 font-serif text-[2.35rem] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[3.3rem]">
          Where these numbers come from.
        </h1>
        <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-[#3d3b34]!">
          Every figure here comes from an official Nigerian public release. I name each source in
          plain words. Last data update: <strong>{latest} FAAC allocation</strong>.
        </p>
      </header>

      <Card>
        <SectionHeading
          kicker="Sources"
          title="Four official releases sit behind every chart."
          lede="Amounts are as published and are not spending."
        />
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          {SOURCES.map((source) => (
            <article key={source.title} className="border-t border-[#ece7db] pt-4">
              <h3 className="text-[0.98rem] font-semibold">{source.title}</h3>
              <p className="mt-1.5 text-[0.9rem] leading-relaxed text-[#4a473e]!">{source.body}</p>
            </article>
          ))}
        </div>
      </Card>

      <Card>
        <SectionHeading kicker="Glossary" title="Plain words for the terms used here." />
        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {GLOSSARY.map((item) => (
            <div key={item.term}>
              <dt className="text-[0.92rem] font-semibold">{item.term}</dt>
              <dd className="mt-1 text-[0.88rem] leading-relaxed text-[#4a473e]!">{item.meaning}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <SectionHeading kicker="Limits" title="What this data does not cover." />
        <ul className="list-disc space-y-2 pl-5 text-[0.92rem] leading-relaxed text-[#3d3b34]!">
          <li>
            October 2024 is missing from the official release. It is left blank and not estimated.
          </li>
          <li>
            The FAAC series starts in August 2024. Earlier months are not in the public release used
            here.
          </li>
          <li>Population figures are for 2023. They are the latest single official year for all 37 places.</li>
          <li>Debt is the domestic debt stock at 30 June 2026. External debt is not included.</li>
          <li>Amounts are as published and are not spending.</li>
        </ul>
      </Card>
    </div>
  )
}
