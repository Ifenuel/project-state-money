import type { StateMoneyData } from './types'

export async function loadStateMoneyData(): Promise<StateMoneyData> {
  const response = await fetch('/data/state_money_web_data.json')
  if (!response.ok) {
    throw new Error('Could not load the published state finance file.')
  }
  return (await response.json()) as StateMoneyData
}

export function nationalTotals(data: StateMoneyData) {
  const states = data.state_summary_2025
  return {
    faac: states.reduce((sum, row) => sum + row.faac_2025_net_naira, 0),
    igr: states.reduce((sum, row) => sum + row.igr_2025_naira, 0),
    debt: states.reduce((sum, row) => sum + row.debt_q2_2026_naira, 0),
    population: states.reduce((sum, row) => sum + row.population_2023, 0),
  }
}
