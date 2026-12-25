import { useEffect, useMemo, useState } from 'react'
import { loadStateMoneyData } from './data'
import type { StateMoneyData, TabId } from './types'
import { DataRoom } from './views/DataRoom'
import { DebtPeople } from './views/DebtPeople'
import { Deductions } from './views/Deductions'
import { Derivation } from './views/Derivation'
import { Overview } from './views/Overview'
import { Sources } from './views/Sources'
import { StateProfile } from './views/StateProfile'
import { WhoPays } from './views/WhoPays'

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'state', label: 'State Profile' },
  { id: 'dependence', label: 'Who Pays Their Way' },
  { id: 'debt', label: 'Debt & People' },
  { id: 'derivation', label: 'Derivation' },
  { id: 'deductions', label: 'Deductions' },
  { id: 'data', label: 'Data room' },
  { id: 'sources', label: 'Notes & Definitions' },
]

function parseHash(): { tab: TabId; state: string } {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [tabPart, statePart] = raw.split('/')
  const tab = TABS.some((item) => item.id === tabPart) ? (tabPart as TabId) : 'overview'
  const state = statePart ? decodeURIComponent(statePart) : 'Lagos'
  return { tab, state }
}

function writeHash(tab: TabId, state: string) {
  const next = tab === 'state' ? `#/state/${encodeURIComponent(state)}` : `#/${tab}`
  if (window.location.hash !== next) {
    window.location.hash = next
  }
}

export default function App() {
  const initial = useMemo(() => parseHash(), [])
  const [tab, setTab] = useState<TabId>(initial.tab)
  const [stateName, setStateName] = useState(initial.state)
  const [data, setData] = useState<StateMoneyData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadStateMoneyData()
      .then(setData)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load the data file.')
      })
  }, [])

  useEffect(() => {
    const onHash = () => {
      const parsed = parseHash()
      setTab(parsed.tab)
      setStateName(parsed.state)
    }
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) writeHash('overview', 'Lagos')
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const openState = (name: string) => {
    setStateName(name)
    setTab('state')
    writeHash('state', name)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goTab = (next: TabId) => {
    setTab(next)
    writeHash(next, stateName)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen text-[#0f0f0d]">
      <header className="sticky top-0 z-30 border-b border-[#E6E1D6] bg-[#f6f4ee]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[0.68rem] font-semibold tracking-[0.2em] uppercase text-[#6b675c]!">
                Independent public-finance data
              </p>
              <p className="mt-1 font-serif text-[1.6rem] leading-none font-semibold tracking-[-0.01em] sm:text-[1.9rem]">
                Project State Money
              </p>
            </div>
            <p className="max-w-sm text-[0.82rem] leading-snug text-[#55524a]!">
              By Emmanuel Awoyo · Official NBS & DMO data
            </p>
          </div>
          <nav aria-label="Dashboard views" className="hidden sm:block">
            <ul className="flex flex-wrap gap-x-4 border-b border-[#E6E1D6]">
              {TABS.map((item) => {
                const active = item.id === tab
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => goTab(item.id)}
                      className={`min-h-11 border-b-2 px-0.5 pb-2.5 text-[0.9rem] whitespace-nowrap transition ${
                        active
                          ? 'border-[#0f0f0d] font-semibold'
                          : 'border-transparent text-[#55524a]! hover:text-[#0f0f0d]'
                      }`}
                      aria-current={active ? 'page' : undefined}
                    >
                      {item.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
          <label className="flex flex-col gap-1 sm:hidden">
            <span className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase text-[#6b675c]!">
              View
            </span>
            <select
              value={tab}
              onChange={(event) => goTab(event.target.value as TabId)}
              className="min-h-11 w-full rounded-xl border border-[#dcd6c8] bg-white px-3.5 py-2.5 text-[0.95rem] font-semibold shadow-[0_1px_2px_rgba(20,18,10,0.04)] focus:border-[#14532d] focus:outline-none"
              aria-label="Dashboard view"
            >
              {TABS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main className="mx-auto max-w-6xl overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
        {error ? (
          <p className="rounded-xl border border-[#E6E1D6] bg-white p-4">{error}</p>
        ) : null}
        {!data && !error ? (
          <p className="rounded-xl border border-[#E6E1D6] bg-white p-4">Loading the published figures…</p>
        ) : null}
        {data && tab === 'overview' ? <Overview data={data} onOpenState={openState} /> : null}
        {data && tab === 'state' ? (
          <StateProfile data={data} selected={stateName} onSelect={openState} />
        ) : null}
        {data && tab === 'dependence' ? <WhoPays data={data} onOpenState={openState} /> : null}
        {data && tab === 'debt' ? <DebtPeople data={data} onOpenState={openState} /> : null}
        {data && tab === 'derivation' ? <Derivation data={data} onOpenState={openState} /> : null}
        {data && tab === 'deductions' ? <Deductions data={data} onOpenState={openState} /> : null}
        {data && tab === 'data' ? <DataRoom data={data} /> : null}
        {data && tab === 'sources' ? <Sources metadata={data.metadata} /> : null}
      </main>

      <footer className="border-t border-[#E6E1D6] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-[0.9rem] leading-relaxed sm:px-6">
          Project State Money · By Emmanuel Awoyo · Official NBS & DMO Data · Amounts are as
          published and are not spending.
        </div>
      </footer>
    </div>
  )
}
