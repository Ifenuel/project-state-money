# Project: State Money — Power BI Guide

**Important note:** amounts are as published and are not spending.

All monetary values in this model are in **Nigerian Naira (₦)** exactly as published by the Office of the Accountant-General of the Federation (OAGF) via the National Bureau of Statistics (NBS), and by the Debt Management Office (DMO). No missing month has been invented, estimated, or filled.

---

## 1. Data Model (Star Schema)

Import the individual CSV files in `data/` as tables. The repository keeps the clean CSVs as the source of truth for Power BI.

| Table | Role | Grain | Rows |
|---|---|---|---|
| `dim_state` | Dimension | 1 row per state/FCT (36 states + FCT, 6 geopolitical zones, ISO 3166-2 code) | 37 |
| `dim_date` | Dimension | 1 row per calendar month (Jan 2019 – Jul 2026), keeping `revenue_month` and `allocation_month` separate | 91 |
| `dim_population` | Dimension | 1 row per state/FCT, uniform **2023** official NPC/NBS projected population | 37 |
| `fact_faac_monthly` | Fact | 1 row per state/FCT per FAAC allocation month (23 months × 37) | 851 |
| `fact_faac_federation_monthly` | Fact | 1 row per FAAC allocation month: Federation gross revenue split to FGN, States, LGCs, 13% Derivation | 23 |
| `fact_faac_extra_columns` | Side Table | Month-specific non-core FAAC columns & SOKU escrow rows preserved verbatim | 3,103 |
| `fact_igr_yearly` | Fact | 1 row per state/FCT per year (2019–2025, 7 years × 37) with tax/MDA components | 259 |
| `fact_debt_quarterly` | Fact | 1 row per state/FCT per DMO reporting quarter (31 PDFs × 37: Q4 2016 + Q1 2019–Q2 2026) | 1,147 |

### Relationships to set in Power BI Model View
- `dim_state[state]` (1) → (*) `fact_faac_monthly[state]`
- `dim_state[state]` (1) → (*) `fact_igr_yearly[state]`
- `dim_state[state]` (1) → (*) `fact_debt_quarterly[state]`
- `dim_state[state]` (1) → (1) `dim_population[state]`
- `dim_date[month_start_date]` (1) → (*) `fact_faac_monthly[month]`
- `dim_date[month_start_date]` (1) → (*) `fact_faac_federation_monthly[month]`

Annual year filters must use `dim_date[year]` on the page filter or a single-select slicer. Do not filter `fact_igr_yearly[year]` by itself. The measure `IGR Total for Selected Year` reads the selected year from `dim_date[year]` and applies it to IGR. This keeps FAAC and IGR on the same year in `Dependence Ratio`, `IGR Per Person` and `Debt as Years of IGR`.

For the annual IGR trend visual, use the raw `IGR Total` measure with `fact_igr_yearly[year]` on the axis so every year stays visible.

---

## 2. Plain-English Measure Definitions (from `powerbi/measures.dax`)

Create a blank table named `_Measures` and paste the measures from `powerbi/measures.dax`.

- **FAAC Total**: Total net federal allocation received by states and the FCT after statutory and VAT deductions, in Naira.
- **FAAC Gross Total**: Total gross federal allocation credited to states and the FCT before deductions, in Naira.
- **FAAC Derivation Total**: Total 13% oil/mineral derivation share allocated to producing states, in Naira.
- **FAAC VAT Total**: Total net Value Added Tax allocation received by states and the FCT, in Naira.
- **FAAC Statutory Total**: Total gross statutory allocation from the Federation Account, in Naira.
- **Population Total**: Official 2023 projected population for the selected state(s) from NPC/NBS.
- **FAAC Per Person**: Net federal allocation divided by the 2023 population, in Naira per resident.
- **Derivation Share of FAAC**: Percentage of a state's net FAAC allocation that comes from 13% derivation.
- **FAAC MoM Change**: Naira change in net FAAC allocation compared with the immediately preceding calendar month (blank when prior month is missing).
- **FAAC MoM %**: Percentage change in net FAAC allocation compared with the immediately preceding calendar month.
- **FAAC YoY Change**: Naira change in net FAAC allocation compared with the same calendar month one year earlier.
- **FAAC YoY %**: Percentage change in net FAAC allocation compared with the same calendar month one year earlier.
- **IGR Total**: Total Internally Generated Revenue collected by states and the FCT within the selected year(s), in Naira. Use it for the annual IGR trend chart.
- **IGR Total for Selected Year**: IGR filtered to the year selected in `dim_date[year]`. Use it in annual KPI cards when the page is filtered to one year.
- **IGR Per Person**: IGR for the selected year divided by the 2023 population, in Naira per resident.
- **Dependence Ratio**: Share of a state's combined FAAC and IGR inflows that comes from federal FAAC allocations (`FAAC / (FAAC + IGR)`), with both figures taken for the year selected in `dim_date[year]`.
- **Dependence Rank**: Rank of each state from most dependent (1) to least dependent (37) by Dependence Ratio.
- **Debt Total**: Domestic debt stock owed by states and the FCT as at the latest quarter end in the active filter context, in Naira.
- **Debt Per Person**: Latest domestic debt stock divided by the 2023 population, in Naira per resident.
- **Debt as Years of IGR**: Number of years of a state's annual IGR for the selected year it would take to match its domestic debt stock (`Debt / IGR for selected year`).
- **Federation Gross Revenue**: Total gross revenue distributed by FAAC across all tiers and statutory deductions in the selected month(s), in Naira.
- **FGN Gross Allocation**: Gross share of Federation Account distributions allocated to the Federal Government of Nigeria, in Naira.
- **States Gross Allocation**: Gross share of Federation Account distributions allocated to State Governments (excluding 13% Derivation Fund), in Naira.
- **LGCs Gross Allocation**: Gross share of Federation Account distributions allocated to Nigeria's 774 Local Government Councils, in Naira.
- **Derivation 13% Fund**: Total 13% Derivation Fund distributed from the Federation Account, in Naira.

---

## 3. Units Found in Each Source File

- **NBS FAAC Excel workbooks (all 23 files):** Exact Nigerian Naira (`₦`). No scaling or conversion needed.
- **NBS IGR Excel workbook (`IGR_DATA_2019_2025.xlsx`, all 5 sheets covering 2019–2025):** Exact Nigerian Naira (`₦`). No scaling needed.
- **DMO Sub-National Domestic Debt PDFs (all 31 files, 2016 & Q1 2019–Q2 2026):** Exact Nigerian Naira (`AMOUNT IN NAIRA`). No scaling needed.
- **NBS Demographic Bulletin 2023 (`Demographic_Bulletin_Datasheet.xlsx`, Annex 3):** Exact headcount of persons (Total Nigeria = 221,250,127).

---

## 4. Extra Columns, FCT Split & SOKU Escrow Notes

- **FCT-Abuja in FAAC:** Under Nigeria's Federation Account structure, FCT receives 1% of the Federal Government's statutory share and therefore appears in Table II of the `Sum & FG` sheet rather than the 36-state `State Details` sheet. In four months (March 2025, February 2026, March 2026, and April 2026), FCT also had a partial row on `State Details` (for VAT or solid mineral derivation). `03_clean.py` combines both non-overlapping pieces into FCT's single monthly row and labels `source_sheet = "Sum & FG (Table II) + State Details"`.
- **SOKU Escrow:** In August 2024 and September 2024, `State Details` included row 37 labeled `SOKU` (disputed oil well derivation escrow between Rivers and Bayelsa). Rather than dropping it or misassigning it to a state, its exact values are preserved in `fact_faac_extra_columns.csv` under `state = "SOKU_ESCROW"`.
- **Varying Monthly FAAC Columns:** Across the 23 FAAC files, 18 distinct column layouts appeared as one-off items came and went (e.g., Non-Oil Revenue Augmentations of ₦100B or ₦250B, Exchange Gain Allocation & 13% Derivation on Exchange Gain, Solid Mineral Derivation, Gross Ecology & 50% NDDC/HYPPADEC Transfers, and `Others*`). Every non-core column is stored verbatim in `fact_faac_extra_columns.csv` (3,103 rows across 35 unique column names) so no published data is ever dropped.

---

## 5. Missing Months & Validation Results

### Missing FAAC Months
- **Range loaded:** August 2024 – July 2026 allocation months (23 months loaded; corresponding to July 2024 – June 2026 revenue months).
- **Missing within catalog range:** **October 2024 allocation month (September 2024 revenue month)** is missing from NBS Catalog 156 and is left blank.
- **Earlier years:** NBS Catalog 156 begins at the August 2024 disbursement; months prior to August 2024 are not published in Catalog 156.

### Validation Summary (`scripts/04_validate.py` — ALL PASSED)
1. **37-State/FCT Completeness:** PASS across all 23 FAAC months (851 rows), all 7 IGR years (259 rows), all 31 DMO quarters (1,147 rows), and 2023 Population (37 rows). Zero unmatched state names.
2. **FAAC Excel vs Published Total Row:**
   - 18 of 23 months match the `State Details` Total row to within ₦1.00. The other 5 months differ, and each difference is fully explained by a row that the published Total includes but that is not one of the 36 states:

| Allocation month | Source file | 36-state net sum (₦) | Published Total (₦) | Difference (₦) | Explanation |
|---|---|---:|---:|---:|---|
| 2024-08 | FAAC_Disbursement_August_2024.xlsx | 506,794,887,073.12 | 507,383,819,467.08 | 588,932,393.96 | SOKU escrow row (disputed Rivers/Bayelsa oil well derivation) |
| 2025-03 | Disbursement March, 2025.xlsx | 615,038,476,282.01 | 615,260,850,157.33 | 222,373,875.32 | FCT partial row on `State Details` (FCT's main share is on `Sum & FG`) |
| 2026-02 | Disbursement February, 2026.xlsx | 768,521,450,696.42 | 784,286,001,831.11 | 15,764,551,134.69 | FCT partial row on `State Details` |
| 2026-03 | Disbursement March, 2026.xlsx | 661,402,638,379.52 | 670,767,923,391.43 | 9,365,285,011.91 | FCT partial row on `State Details` |
| 2026-04 | Disbursement April, 2026.xlsx | 708,177,214,372.84 | 708,403,894,401.04 | 226,680,028.20 | FCT partial row on `State Details` |

   - 22 of 22 FAAC PDFs with parseable narrative text match the Excel States Gross Allocation within PDF rounding (<1%).
3. **IGR Reconciliation:** 2025 total = ₦5,149,040,235,770.32 (₦5.15 trillion, +40.93% vs 2024's ₦3,653,579,954,252.90), matching `IGR_2025.pdf` headlines exactly.
4. **DMO Domestic Debt Reconciliation:** **31 of 31 PDFs** match their printed PDF Totals to within **₦1.00**. Latest quarter (June 30, 2026) total domestic debt = **₦4,591,280,684,032.60**.

---

## 6. Top 5 & Bottom 5 States by Dependence Ratio (2025 — Latest Complete Overlapping Year)

Validated 2025 headline totals (36 states + FCT):

| Measure | Amount |
|---|---:|
| 2025 Net FAAC | ₦8,173,508,811,970.23 |
| 2025 Gross FAAC | ₦9,136,870,675,144.41 |
| 2025 IGR | ₦5,149,040,235,770.32 |
| Domestic debt, June 30, 2026 | ₦4,591,280,684,032.60 |
| 2023 population | 221,250,127 |

Formula: `Dependence Ratio = 2025 Annual Net FAAC Allocation / (2025 Net FAAC + 2025 IGR)`

### Top 5 Most Dependent States (2025)
| Rank | State | Dependence Ratio | 2025 Net FAAC (₦) | 2025 IGR (₦) |
|---:|---|---:|---:|---:|
| 1 | Bayelsa | 90.66% | 488,081,522,664.05 | 50,302,628,155.03 |
| 2 | Yobe | 90.65% | 155,196,381,241.24 | 16,006,661,533.06 |
| 3 | Sokoto | 89.50% | 174,564,520,214.99 | 20,476,104,778.04 |
| 4 | Ebonyi | 89.01% | 139,103,662,862.66 | 17,182,701,334.85 |
| 5 | Benue | 86.42% | 188,138,814,315.75 | 29,567,495,770.16 |

### Bottom 5 Least Dependent States (2025)
| Rank | State | Dependence Ratio | 2025 Net FAAC (₦) | 2025 IGR (₦) |
|---:|---|---:|---:|---:|
| 37 | Lagos | 22.53% | 514,564,094,898.10 | 1,769,194,412,060.40 |
| 36 | Enugu | 28.92% | 165,519,909,891.35 | 406,774,321,759.79 |
| 35 | Ogun | 32.98% | 124,188,878,367.72 | 252,355,976,698.73 |
| 34 | FCT | 35.79% | 198,632,380,330.33 | 356,335,315,921.56 |
| 33 | Rivers | 55.13% | 526,297,454,977.48 | 428,417,013,536.88 |

---

## 7. Building the Report in Power BI Desktop

The repository does not include a `.pbix` file. It includes the star-schema CSVs, the DAX measures, the page plan and the JSON theme. Build the report in Power BI Desktop on Windows:

1. Import each CSV in `data/` as a table with **Get Data > Text/CSV**.
2. Set the relationships in section 1 in Model View.
3. Add a blank table named `_Measures` and paste the measures from `measures.dax`.
4. Import `state_money_theme.json` with **View > Themes > Browse for themes**.
5. Follow `page_plan.md` for the 5 pages.
6. On Who Pays Their Way and Debt and People, set the page filter to `dim_date[year] = 2025`. On State Profile, add a single-select `dim_date[year]` slicer and default it to 2025. Keep the raw `IGR Total` measure on the annual IGR trend visual.
7. Save the finished file as `powerbi/project_state_money.pbix` and add page screenshots in `powerbi/screenshots/` before sharing the repo.
