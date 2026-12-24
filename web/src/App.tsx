import { useEffect, useMemo, useState } from 'react'
import { loadStateMoneyData } from './data'
import type { StateMoneyData, TabId } from './types'
import { DebtPeople } from './views/DebtPeople'
import { Overview } from './views/Overview'
import { Sources } from './views/Sources'
import { StateProfile } from './views/StateProfile'
import { WhoPays } from './views/WhoPays'

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'state', label: 'State Profile' },
  { id: 'dependence', label: 'Who Pays Their Way' },
  { id: 'debt', label: 'Debt & People' },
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
    <div className="min-h-screen bg-[#F5F5F4] text-black">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[0.72rem] font-semibold tracking-[0.18em] uppercase">
                Independent public-finance data
              </p>
              <p className="font-serif text-[1.55rem] leading-none font-bold sm:text-[1.85rem]">
                Project State Money
              </p>
            </div>
            <p className="max-w-sm text-[0.85rem] leading-snug">
              By Emmanuel Awoyo · Official NBS & DMO data
            </p>
          </div>
          <nav aria-label="Dashboard views" className="-mx-4 px-4 sm:mx-0 sm:px-0">
            <ul className="flex flex-wrap gap-x-1 border-b border-[#E5E7EB]">
              {TABS.map((item) => {
                const active = item.id === tab
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => goTab(item.id)}
                      className={`min-h-11 border-b-2 px-2.5 py-2 text-[0.92rem] whitespace-nowrap ${
                        active ? 'border-black font-semibold' : 'border-transparent'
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
        </div>
      </header>

      <main className="mx-auto max-w-6xl overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8">
        {error ? (
          <p className="border border-[#E5E7EB] bg-white p-4">{error}</p>
        ) : null}
        {!data && !error ? (
          <p className="border border-[#E5E7EB] bg-white p-4">Loading the published figures…</p>
        ) : null}
        {data && tab === 'overview' ? <Overview data={data} onOpenState={openState} /> : null}
        {data && tab === 'state' ? (
          <StateProfile data={data} selected={stateName} onSelect={openState} />
        ) : null}
        {data && tab === 'dependence' ? <WhoPays data={data} onOpenState={openState} /> : null}
        {data && tab === 'debt' ? <DebtPeople data={data} onOpenState={openState} /> : null}
        {data && tab === 'sources' ? <Sources metadata={data.metadata} /> : null}
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-[0.9rem] leading-relaxed sm:px-6">
          Project State Money · By Emmanuel Awoyo · Official NBS & DMO Data · Amounts are as
          published and are not spending.
        </div>
      </footer>
    </div>
  )
}
