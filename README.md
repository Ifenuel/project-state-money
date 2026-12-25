# Project State Money

An end-to-end public-finance data engineering, Power BI, and interactive web analytics project tracking how Nigeria's Federation Account allocations (FAAC), state Internally Generated Revenue (IGR), and sub-national domestic debt stack up across all 36 states and the FCT.

**Live Dashboard:** [project-state-money.vercel.app](https://project-state-money.vercel.app)

> **Amounts are as published and are not spending.** FAAC allocations and IGR are receipts as published, and domestic debt is a published stock — none of these figures represents a state budget or actual expenditure.

---

## Latest Release (October 2026)

The latest FAAC release is **October 2026**, which shares revenue from September 2026. I added it from the OAGF `Disbursement-October-2026.pdf` release. September 2026 FAAC was not published and is left blank.

| Metric | October 2026 |
|---|---:|
| **Net FAAC to 36 States + FCT** | ₦998,385,369,047.29 (**₦998.39B**) |
| **Net FAAC to 36 States** | ₦969,300,027,064.59 (**₦969.30B**) |
| **Gross FAAC to 36 States + FCT** | ₦1,097,205,372,200.04 (**₦1.10T**) |
| **13% Mineral Derivation** | ₦236,049,426,705.95 (**₦236.05B**) |
| **Federation Gross Total** | ₦4,006,103,177,611.94 (**₦4.01T**) |

So far in 2026, nine published months (January to August and October) give ₦7,805,865,608,239.25 (**₦7.81T**) in net FAAC to the 36 states and the FCT. September 2026 is blank.

---

## The Problem

Every month, Nigeria's Federation Account Allocation Committee (FAAC) distributes trillions of Naira to the 36 states and the FCT. Alongside this, states publish annual Internally Generated Revenue (IGR) and quarterly domestic debt figures.

In practice, comparing states accurately is difficult:
- Official figures are scattered across dozens of separate monthly Excel workbooks and quarterly PDF tables.
- Sheet layouts, column headers, and state naming conventions shift between releases (such as `CROSS-RIVER`, `P/HARCOURT`, or changed header labels across months).
- Raw totals alone hide scale — without population-adjusted per-capita figures and geopolitical zone rollups, it is hard to see which states can actually pay their own way and which depend heavily on federal transfers.

## Why I Built This

I built **Project State Money** to turn fragmented official public-finance releases into one clean, validated analytical dataset and make it immediately accessible to citizens, analysts, journalists, and researchers.

The project answers three core questions across all 36 states, the FCT, and Nigeria's 6 official geopolitical zones:
1. **How much does the federation share each month**, and how much reaches each state and zone?
2. **Which states pay their own way**, and which depend most heavily on federal allocations (`Dependence Ratio = FAAC / (FAAC + IGR)`)?
3. **What does each state receive and owe per person**, using a consistent population baseline?

## Tools & Tech Stack

| Layer | Tools & Technologies | Role |
|---|---|---|
| **Data Engineering** | Python 3, `pandas`, `openpyxl`, `pdfplumber`, `requests` | Automated extraction from Excel workbooks and PDF tables, state-name standardisation, star-schema generation, and cross-total reconciliation |
| **BI & Semantic Modelling** | Power BI, DAX, Custom JSON Theme | 8-page published report and DAX measures over a star schema (`dim_state`, `dim_date`, `dim_population`, and 3 fact tables). The published report backs the live web dashboard. Build steps are in `powerbi/POWERBI_GUIDE.md` |
| **Web Dashboard** | React, TypeScript, Vite, Tailwind CSS, Recharts | Responsive 8-tab public web app optimised for desktop and mobile |
| **Hosting & CI** | GitHub, Vercel | Automated production builds and deployments from `main` |

---

## Key Findings (2025 Complete Overlapping Year)

| Metric | Published Total |
|---|---:|
| **2025 Net FAAC (36 States + FCT)** | ₦8,173,508,811,970.23 (**₦8.17T**) |
| **2025 Gross FAAC (36 States + FCT)** | ₦9,136,870,675,144.41 (**₦9.14T**) |
| **2025 State IGR (36 States + FCT)** | ₦5,149,040,235,770.32 (**₦5.15T**) |
| **Sub-National Domestic Debt (Jun 30, 2026)** | ₦4,591,280,684,032.60 (**₦4.59T**) |
| **Population Baseline (2023 Projections)** | **221,250,127** (221.25M) |

Across all 37 jurisdictions, federal allocations accounted for **61.35%** of combined 2025 FAAC and IGR.

### Geopolitical Zone Comparison (2025)

| Zone | States | 2025 Net FAAC | FAAC / Person | 2025 IGR | IGR / Person | Dependence | Debt (Jun 2026) | Debt / Person |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **South South** | 6 | ₦2.48T | ₦81,860 | ₦0.97T | ₦32,057 | 71.86% | ₦1.19T | ₦39,341 |
| **North West** | 7 | ₦1.34T | ₦21,827 | ₦0.40T | ₦6,536 | 76.95% | ₦0.25T | ₦4,126 |
| **South West** | 6 | ₦1.33T | ₦31,624 | ₦2.30T | ₦54,824 | 36.58% | ₦1.58T | ₦37,576 |
| **North Central** (incl. FCT) | 7 | ₦1.19T | ₦36,683 | ₦0.67T | ₦20,695 | 63.93% | ₦0.77T | ₦23,953 |
| **North East** | 6 | ₦0.96T | ₦30,828 | ₦0.21T | ₦6,757 | 82.02% | ₦0.57T | ₦18,243 |
| **South East** | 5 | ₦0.87T | ₦36,459 | ₦0.60T | ₦24,870 | 59.45% | ₦0.22T | ₦9,347 |

- **South South** received the highest total and per-person FAAC due to 13% mineral derivation.
- **South West** is the only zone that generated more IGR (₦2.30T) than it received from FAAC (₦1.33T), driven largely by Lagos.
- **North East** had the highest zone-level dependence on FAAC (82.02%), while **North West** received the lowest FAAC per person (₦21,827).

### Fiscal Dependence Extremes (2025)

- **Most dependent on FAAC:** Bayelsa (90.66%), Yobe (90.65%), Sokoto (89.50%), Ebonyi (89.01%), Benue (86.42%)
- **Least dependent on FAAC:** Lagos (22.53%), Enugu (28.92%), Ogun (32.98%), FCT (35.79%), Rivers (55.13%)
- **Largest Net FAAC recipients:** Delta (₦649.67B), Rivers (₦526.30B), Lagos (₦514.56B), Akwa Ibom (₦494.23B), Bayelsa (₦488.08B)
- **Smallest Net FAAC recipients:** Ogun (₦124.19B), Ekiti (₦130.30B), Cross River (₦130.84B), Gombe (₦136.44B), Ebonyi (₦139.10B)

<details>
<summary><strong>View full 2025 state-by-state table (all 36 states + FCT)</strong></summary>

| Rank | State | Zone | Net FAAC (₦B) | IGR (₦B) | Dependence | Debt Jun 2026 (₦B) | Pop (2023) | FAAC/Person | IGR/Person | Debt/Person |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Bayelsa | South South | 488.08 | 50.30 | 90.66% | 43.49 | 2,583,352 | ₦188,933 | ₦19,472 | ₦16,835 |
| 2 | Yobe | North East | 155.20 | 16.01 | 90.65% | 96.48 | 3,728,525 | ₦41,624 | ₦4,293 | ₦25,877 |
| 3 | Sokoto | North West | 174.56 | 20.48 | 89.50% | 40.82 | 6,501,265 | ₦26,851 | ₦3,150 | ₦6,278 |
| 4 | Ebonyi | South East | 139.10 | 17.18 | 89.01% | 11.38 | 3,315,180 | ₦41,960 | ₦5,183 | ₦3,434 |
| 5 | Benue | North Central | 188.14 | 29.57 | 86.42% | 112.32 | 6,259,867 | ₦30,055 | ₦4,723 | ₦17,942 |
| 6 | Kebbi | North West | 170.88 | 31.23 | 84.55% | 14.44 | 5,711,801 | ₦29,916 | ₦5,468 | ₦2,528 |
| 7 | Borno | North East | 198.75 | 36.36 | 84.53% | 72.71 | 6,207,654 | ₦32,018 | ₦5,858 | ₦11,713 |
| 8 | Taraba | North East | 153.33 | 28.16 | 84.48% | 75.90 | 3,689,513 | ₦41,558 | ₦7,632 | ₦20,571 |
| 9 | Zamfara | North West | 161.47 | 30.07 | 84.30% | 45.14 | 5,990,131 | ₦26,956 | ₦5,020 | ₦7,536 |
| 10 | Akwa Ibom | South South | 494.23 | 100.80 | 83.06% | 81.53 | 5,044,286 | ₦97,979 | ₦19,984 | ₦16,162 |
| 11 | Adamawa | North East | 162.48 | 33.76 | 82.80% | 102.38 | 5,017,720 | ₦32,382 | ₦6,728 | ₦20,403 |
| 12 | Nasarawa | North Central | 149.67 | 32.57 | 82.13% | 27.67 | 2,948,849 | ₦50,756 | ₦11,044 | ₦9,383 |
| 13 | Imo | South East | 191.72 | 43.65 | 81.45% | 79.50 | 5,548,808 | ₦34,551 | ₦7,867 | ₦14,328 |
| 14 | Kogi | North Central | 170.96 | 43.94 | 79.55% | 25.39 | 4,557,686 | ₦37,511 | ₦9,641 | ₦5,571 |
| 15 | Anambra | South East | 199.88 | 57.03 | 77.80% | 9.62 | 6,061,011 | ₦32,978 | ₦9,409 | ₦1,587 |
| 16 | Plateau | North Central | 155.85 | 45.10 | 77.56% | 59.37 | 4,807,502 | ₦32,419 | ₦9,382 | ₦12,350 |
| 17 | Ondo | South West | 198.42 | 60.32 | 76.69% | 6.16 | 5,422,399 | ₦36,593 | ₦11,124 | ₦1,136 |
| 18 | Delta | South South | 649.67 | 202.49 | 76.24% | 369.30 | 5,737,314 | ₦113,236 | ₦35,293 | ₦64,368 |
| 19 | Gombe | North East | 136.44 | 43.96 | 75.63% | 64.92 | 4,058,199 | ₦33,622 | ₦10,833 | ₦15,997 |
| 20 | Katsina | North West | 197.00 | 64.29 | 75.39% | 13.78 | 10,661,373 | ₦18,478 | ₦6,030 | ₦1,292 |
| 21 | Bauchi | North East | 156.59 | 52.79 | 74.79% | 157.35 | 8,529,872 | ₦18,358 | ₦6,189 | ₦18,447 |
| 22 | Jigawa | North West | 192.27 | 66.73 | 74.24% | 1.04 | 7,687,056 | ₦25,012 | ₦8,680 | ₦136 |
| 23 | Niger | North Central | 177.07 | 66.37 | 72.74% | 140.00 | 6,965,970 | ₦25,419 | ₦9,528 | ₦20,097 |
| 24 | Kano | North West | 270.86 | 102.26 | 72.59% | 51.17 | 15,671,491 | ₦17,284 | ₦6,525 | ₦3,265 |
| 25 | Osun | South West | 144.94 | 56.84 | 71.83% | 78.07 | 4,494,970 | ₦32,246 | ₦12,646 | ₦17,368 |
| 26 | Abia | South East | 176.07 | 70.41 | 71.44% | 48.63 | 4,232,255 | ₦41,603 | ₦16,636 | ₦11,489 |
| 27 | Ekiti | South West | 130.30 | 57.09 | 69.53% | 40.78 | 3,667,047 | ₦35,533 | ₦15,569 | ₦11,122 |
| 28 | Cross River | South South | 130.84 | 58.64 | 69.05% | 130.01 | 4,490,963 | ₦29,133 | ₦13,057 | ₦28,949 |
| 29 | Oyo | South West | 213.75 | 103.25 | 67.43% | 66.40 | 8,127,483 | ₦26,299 | ₦12,703 | ₦8,170 |
| 30 | Kaduna | North West | 174.69 | 86.75 | 66.82% | 87.25 | 9,249,537 | ₦18,887 | ₦9,379 | ₦9,433 |
| 31 | Kwara | North Central | 145.93 | 95.36 | 60.48% | 51.06 | 3,626,882 | ₦40,235 | ₦26,292 | ₦14,079 |
| 32 | Edo | South South | 195.13 | 132.21 | 59.61% | 214.93 | 4,874,613 | ₦40,030 | ₦27,122 | ₦44,092 |
| 33 | Rivers | South South | 526.30 | 428.42 | 55.13% | 354.64 | 7,616,859 | ₦69,096 | ₦56,246 | ₦46,560 |
| 34 | FCT | North Central | 198.63 | 356.34 | 35.79% | 358.79 | 3,171,148 | ₦62,637 | ₦112,368 | ₦113,143 |
| 35 | Ogun | South West | 124.19 | 252.36 | 32.98% | 189.05 | 6,512,195 | ₦19,070 | ₦38,751 | ₦29,031 |
| 36 | Enugu | South East | 165.52 | 406.77 | 28.92% | 74.51 | 4,768,489 | ₦34,711 | ₦85,305 | ₦15,625 |
| 37 | Lagos | South West | 514.56 | 1,769.19 | 22.53% | 1,195.29 | 13,710,862 | ₦37,530 | ₦129,036 | ₦87,178 |

</details>

---

## Data Model & Repository Structure

The cleaned dataset follows a standard **star schema** designed for direct import into Power BI or SQL:
- **Dimensions:** `dim_state` (37 rows with official geopolitical zones), `dim_date` (revenue month and allocation month tracked separately), `dim_population` (2023 projections).
- **Facts:** `fact_faac_monthly` (25 months, Aug 2024 – Oct 2026; October 2024 and September 2026 left blank because they were not published; the August 2026 and October 2026 months come from the OAGF `Disbursement-August-2026.pdf` and `Disbursement-October-2026.pdf` releases because the NBS catalogue stops at July 2026), `fact_igr_yearly` (2019–2025), `fact_debt_quarterly` (31 quarters through June 30, 2026).

```text
├── scripts/        # Reproducible Python ETL & validation pipeline (01_download.py -> 05_build_outputs.py)
├── data/           # Clean star-schema CSVs, summary tables, validation report, and web JSON
├── powerbi/        # DAX measures, page architecture, custom theme JSON, and Power BI guide
├── web/            # React + TypeScript + Vite + Tailwind + Recharts interactive dashboard
└── raw/            # Provenance manifest (SHA-256 checksums for reproducible downloads)
```

The Power BI folder holds the DAX measures, page plan and theme. It does not include a `.pbix` file. Build the desktop report from the CSVs with `powerbi/POWERBI_GUIDE.md`.

## Data Integrity Rules

- **Official agencies only:** National Bureau of Statistics (NBS), Office of the Accountant-General of the Federation, Debt Management Office (DMO), and National Population Commission (NPC).
- **Zero fabricated or interpolated numbers:** October 2024 and September 2026 FAAC are absent from official releases and are left blank across all charts and tables.
- **Automated reconciliation:** `scripts/04_validate.py` verifies 37 rows per FAAC month, reconciles 36-state sums against published Excel/PDF headline totals, and logs every published discrepancy.

## Running Locally

**Data Pipeline**
```bash
pip install -r requirements.txt
python scripts/01_download.py
python scripts/02_extract.py
python scripts/03_clean.py
python scripts/04_validate.py
python scripts/05_build_outputs.py
```

**Web Dashboard**
```bash
cd web
npm install
npm run dev
```
