export type ZoneName =
  | 'North Central'
  | 'North East'
  | 'North West'
  | 'South East'
  | 'South South'
  | 'South West'

export interface SourceFile {
  file: string
  source_url: string
}

export interface SourceBlock {
  publisher: string
  catalog_url: string
  files: SourceFile[]
}

export interface Metadata {
  project: string
  disclaimer: string
  currency: string
  states_covered: number
  geopolitical_zones: ZoneName[]
  faac: {
    allocation_months_loaded: string[]
    allocation_month_range: [string, string]
    revenue_month_range: [string, string]
    months_loaded: number
    missing_months_note: string
  }
  igr: {
    years: number[]
    year_range: [number, number]
  }
  debt: {
    quarters_loaded: number
    quarter_end_range: [string, string]
    latest_quarter_end: string
  }
  population: {
    year: number
    source: string
    source_url: string
    total: number
  }
  summary_year: number
  summary_year_note: string
  dependence_formula: string
  variance_notes: string[]
  validation_errors: string[]
  sources: {
    faac: SourceBlock
    igr: SourceBlock
    population: SourceBlock
    debt: SourceBlock
  }
}

export interface StateSummary {
  state: string
  zone: ZoneName
  state_code: string
  faac_2025_net_naira: number
  faac_2025_gross_naira: number
  faac_2025_derivation_naira: number
  faac_2025_vat_naira: number
  faac_2025_deductions_naira: number
  igr_2025_naira: number
  igr_2024_naira: number
  debt_q2_2026_naira: number
  population_2023: number
  total_revenue_2025_naira: number
  dependence_ratio: number
  igr_share_ratio: number
  derivation_share_of_faac: number
  faac_per_person_naira: number
  igr_per_person_naira: number
  debt_per_person_naira: number
  debt_as_years_of_igr: number
  igr_yoy_growth: number
  dependence_rank: number
}

export interface ZoneSummary {
  zone: ZoneName
  state_count: number
  population_2023: number
  faac_2025_net_naira: number
  faac_2025_derivation_naira: number
  igr_2025_naira: number
  debt_q2_2026_naira: number
  dependence_ratio: number
  faac_per_person_naira: number
  igr_per_person_naira: number
  debt_per_person_naira: number
  debt_as_years_of_igr: number
}

export interface FaacStateMonth {
  month: string
  allocation_month: string
  revenue_month: string
  state: string
  statutory_naira: number
  derivation_naira: number
  gross_statutory_total_naira: number
  deductions_external_debt_naira: number
  deductions_ispo_naira: number
  deductions_other_naira: number
  total_deductions_naira: number
  net_statutory_naira: number
  emtl_naira: number
  exchange_gain_total_naira: number
  net_ecology_naira: number
  gross_vat_naira: number
  vat_deduction_naira: number
  vat_naira: number
  gross_allocation_naira: number
  net_allocation_naira: number
  source_file: string
  source_sheet: string
  zone: ZoneName
}

export interface FaacNationalMonth {
  month: string
  allocation_month: string
  revenue_month: string
  states_and_fct_count: number
  gross_allocation_naira: number
  net_allocation_naira: number
  total_deductions_naira: number
  derivation_naira: number
  vat_naira: number
  federation_gross_total_naira: number
  fgn_gross_naira: number
  states_gross_naira: number
  lgcs_gross_naira: number
  derivation_13pct_fund_naira: number
}

export interface IgrYear {
  state: string
  year: number
  igr_naira: number
  tax_revenue_naira: number | null
  mdas_or_other_revenue_naira: number | null
  paye_naira: number | null
  direct_assessment_naira: number | null
  road_tax_naira: number | null
  stamp_duties_naira: number | null
  capital_gains_tax_naira: number | null
  withholding_tax_naira: number | null
  other_taxes_naira: number | null
  lga_revenue_naira: number | null
  source_file: string
  zone: ZoneName
}

export interface DebtQuarter {
  state: string
  quarter_end_date: string
  year: number
  quarter: string
  domestic_debt_naira: number
  source_file: string
  zone: ZoneName
}

export interface StateMoneyData {
  metadata: Metadata
  state_summary_2025: StateSummary[]
  zone_summary_2025: ZoneSummary[]
  faac_monthly: {
    state_level: FaacStateMonth[]
    national_monthly_totals: FaacNationalMonth[]
  }
  igr_yearly: IgrYear[]
  debt_quarterly: DebtQuarter[]
}

export type TabId =
  | 'overview'
  | 'state'
  | 'dependence'
  | 'debt'
  | 'derivation'
  | 'deductions'
  | 'data'
  | 'sources'

export const ZONE_ORDER: ZoneName[] = [
  'South South',
  'North West',
  'South West',
  'North Central',
  'North East',
  'South East',
]

export const COLORS = {
  ink: '#000000',
  paper: '#FFFFFF',
  canvas: '#F5F5F4',
  line: '#E5E7EB',
  faac: '#0F5132',
  igr: '#D97706',
  debt: '#B91C1C',
} as const
