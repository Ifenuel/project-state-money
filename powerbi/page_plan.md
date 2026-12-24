# Project: State Money — Power BI Report Page Plan

All figures are in **Nigerian Naira (₦)** only. Plain English everywhere. Never call allocation money "spending" or "budget".

---

## Page 1: Overview
**Question answered:** How much does the federation share each month, and how much goes to states?

- **Top KPI Cards (filtered to latest FAAC allocation month: July 2026 / June 2026 revenue):**
  1. `Federation Gross Revenue` (July 2026: ₦4.50 trillion)
  2. `FGN Gross Allocation` (July 2026: ₦1.06 trillion)
  3. `States Gross Allocation` (July 2026: ₦905.01 billion)
  4. `LGCs Gross Allocation` (July 2026: ₦642.89 billion)
  5. `FAAC MoM %` & `FAAC YoY %` (37 states + FCT net allocation trend)
- **Main Visual 1 (Stacked Column Chart):** Monthly Federation Gross Revenue split by tier (`FGN Gross Allocation`, `States Gross Allocation`, `LGCs Gross Allocation`, `Derivation 13% Fund`) across `dim_date[month_start_date]` (August 2024 – July 2026, visibly leaving October 2024 blank for the missing NBS catalog file).
- **Main Visual 2 (Line Chart):** Monthly 37-State & FCT Net Allocation (`FAAC Total`) with data callout for the missing October 2024 allocation month.
- **Slicers:** `dim_date[year]`, `dim_date[allocation_month]`.

---

## Page 2: State Profile
**Question answered:** How does one state's FAAC allocation, IGR, domestic debt, and dependence look over time?

- **Primary Slicer:** Single-select dropdown on `dim_state[state]` (plus optional `dim_date[year]` slicer defaulting to 2025 for annual comparisons).
- **KPI Cards (row of 6):**
  1. `FAAC Total` (annual or selected period)
  2. `IGR Total for Selected Year`
  3. `Dependence Ratio` (%) & `Dependence Rank` (out of 37)
  4. `FAAC Per Person` (₦)
  5. `IGR Per Person` (₦)
  6. `Debt Total` (latest quarter: June 30, 2026) & `Debt Per Person` (₦)
- **Visual 1 (Area / Line Chart):** Monthly FAAC net allocation (`FAAC Total`) by `dim_date[month_start_date]`, with tooltip showing `FAAC Statutory Total`, `FAAC VAT Total`, and `FAAC Derivation Total`.
- **Visual 2 (Clustered Column Chart):** Annual IGR (`IGR Total`) from 2019 to 2025 by `fact_igr_yearly[year]`.
- **Visual 3 (Line Chart):** Quarterly Domestic Debt Stock (`Debt Total`) from Q1 2019 to Q2 2026 by `fact_debt_quarterly[quarter_end_date]`.
- **Visual 4 (Donut / Card):** `Derivation Share of FAAC` (%) for the selected state.

---

## Page 3: Who Pays Their Way
**Question answered:** Which states depend most on Abuja's money, and which raise most of their own?

- **Page Filter:** `dim_date[year] = 2025` (latest complete overlapping year with 12 FAAC months + full-year 2025 IGR). Do not filter `fact_igr_yearly[year]` by itself.
- **Visual 1 (Horizontal Ranked Bar Chart):** All 37 states/FCT ranked by `Dependence Ratio` descending (Bayelsa 90.66% and Yobe 90.65% at the top; Enugu 28.92% and Lagos 22.53% at the bottom), colour-coded by `dim_state[zone]`.
- **Visual 2 (Filled Map / Shape Map by Zone or State):** `dim_state[state_code]` / `dim_state[zone]` shaded by `Dependence Ratio`, with tooltips for `FAAC Total`, `IGR Total for Selected Year`, and `Dependence Rank`.
- **Visual 3 (Scatter Chart):**
  - X-axis: `FAAC Per Person` (₦)
  - Y-axis: `IGR Per Person` (₦)
  - Details: `dim_state[state]`
  - Legend: `dim_state[zone]`
  - Size: `Population Total`
  - Reference lines: National median `FAAC Per Person` and `IGR Per Person`.

---

## Page 4: Debt and People
**Question answered:** How much does each state receive and owe per person, and how many years of own revenue would it take to clear its domestic debt?

- **Page Filter:** Debt as at `2026-06-30` (latest DMO quarter), `dim_date[year] = 2025` for Annual FAAC and IGR.
- **KPI Cards:** Total Sub-National Domestic Debt (June 30, 2026: ₦4.59 trillion), National Average `Debt Per Person`, National `Debt as Years of IGR`.
- **Visual 1 (Scatter Chart):**
  - X-axis: `FAAC Per Person` (₦, 2025)
  - Y-axis: `Debt Per Person` (₦, June 30, 2026)
  - Details: `dim_state[state]`, Legend: `dim_state[zone]`, Size: `Debt Total`.
- **Visual 2 (Ranked Horizontal Bar Chart):** `Debt as Years of IGR` (`Debt Total / 2025 IGR`) across all 37 states/FCT, sorted descending.
- **Visual 3 (Summary Table):** State, Zone, Population (2023), 2025 FAAC Net Allocation, 2025 IGR, June 2026 Domestic Debt, `FAAC Per Person`, `Debt Per Person`, `Debt as Years of IGR`.

---

## Page 5: Notes
**Mandatory transparency and source record:**

Display a clean text/table card containing:
1. **Required disclaimer (verbatim):**
   `amounts are as published and are not spending.`
2. **Official Sources & Release Dates:**
   - **FAAC Monthly Disbursements:** National Bureau of Statistics (NBS) Microdata Catalog 156 (`https://microdata.nigerianstat.gov.ng/index.php/catalog/156/related-materials`), originally compiled by the Office of the Accountant-General of the Federation (OAGF). 23 monthly disbursements loaded: August 2024 – July 2026 (July 2024 – June 2026 revenue months).
   - **State Internally Generated Revenue (IGR):** NBS Microdata Catalog 170 (`https://microdata.nigerianstat.gov.ng/index.php/catalog/170/related-materials`), `IGR_2025.zip` (`IGR_DATA_2019_2025.xlsx` & `IGR_2025.pdf`), covering 2019–2025.
   - **State & FCT Domestic Debt Stock:** Debt Management Office (DMO) Sub-National Debts (`https://www.dmo.gov.ng/debt-profile/sub-national-debts`), 31 official PDFs covering Q4 2016 and Q1 2019 – Q2 2026 (latest: June 30, 2026).
   - **State Population Figures:** National Population Commission (NPC) projected population for **2023** (Total: 221,250,127 across 36 states + FCT), published in NBS Demographic Bulletin 2023 (`https://microdata.nigerianstat.gov.ng/index.php/catalog/182/related-materials`, datasheet `download/1395`).
3. **Missing Months & Data Notes:**
   - **October 2024 allocation month (September 2024 revenue month)** is missing from NBS Catalog 156 and has **not** been estimated or filled.
   - NBS Catalog 156 begins with the August 2024 disbursement; earlier years (2021–July 2024) are not published in Catalog 156.
   - SOKU oil well escrow rows in August & September 2024 and all month-specific extra FAAC columns (EMTL, Exchange Gain, Augmentations, Solid Mineral Derivation) are preserved in `fact_faac_extra_columns.csv`.
   - Population year used for all per-person metrics: **2023** (single uniform official year for all 37 jurisdictions).
