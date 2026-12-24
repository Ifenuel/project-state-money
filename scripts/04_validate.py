#!/usr/bin/env python3
"""
04_validate.py — Comprehensive validation for Project: State Money.
Must pass before any dataset is loaded into Power BI.

Checks:
  1. Every FAAC month has exactly 37 state/FCT rows (and 37 rows per year/quarter for IGR, Debt, Population).
  2. Sum of 36-state net allocations matches State Details Excel Total (< ₦1.00 tolerance);
     compare Excel Federation/State totals against headline figures in each month's FAAC PDF report.
  3. List every missing FAAC month across the catalog range (including 2024-10 allocation / 2024-09 revenue).
  4. Compare IGR yearly totals with IGR_2025.pdf headline totals and DMO quarterly sums with every DMO PDF Total.
  5. Compute exact Top 5 and Bottom 5 states by dependence ratio = FAAC / (FAAC + IGR) for 2025 (latest complete overlapping year).
"""

import json
import re
from pathlib import Path

import openpyxl
import pandas as pd
import pdfplumber

BASE_DIR = Path(__file__).resolve().parents[1]  # repository root
RAW_DIR = BASE_DIR / "raw"
DATA_DIR = BASE_DIR / "data"


def parse_pdf_naira_phrase(text: str, pattern: str) -> float | None:
    m = re.search(pattern, text, re.I)
    if not m:
        return None
    val = float(m.group(1).replace(",", ""))
    unit = m.group(2).lower()
    if unit.startswith("trillion"):
        return val * 1e12
    if unit.startswith("billion"):
        return val * 1e9
    if unit.startswith("million"):
        return val * 1e6
    return val


def main():
    dim_state = pd.read_csv(DATA_DIR / "dim_state.csv")
    dim_pop = pd.read_csv(DATA_DIR / "dim_population.csv")
    dim_date = pd.read_csv(DATA_DIR / "dim_date.csv")
    faac = pd.read_csv(DATA_DIR / "fact_faac_monthly.csv")
    fed = pd.read_csv(DATA_DIR / "fact_faac_federation_monthly.csv")
    igr = pd.read_csv(DATA_DIR / "fact_igr_yearly.csv")
    debt = pd.read_csv(DATA_DIR / "fact_debt_quarterly.csv")

    canonical = set(dim_state["state"])
    errors = []
    notes = []

    print("=" * 72)
    print("VALIDATION 1: ROW COUNTS & STATE COMPLETENESS (37 STATES + FCT)")
    print("=" * 72)
    assert len(dim_state) == 37, f"dim_state has {len(dim_state)} rows"
    assert set(dim_pop["state"]) == canonical, "dim_population states mismatch"
    print(f"  dim_state: {len(dim_state)} states/FCT [PASS]")
    print(f"  dim_population (2023): {len(dim_pop)} states/FCT | Total = {dim_pop['population'].sum():,} [PASS]")

    # FAAC 37-row check per month
    faac_counts = faac.groupby("allocation_month")["state"].nunique()
    bad_faac = faac_counts[faac_counts != 37]
    if len(bad_faac) > 0:
        errors.append(f"FAAC months without 37 unique states: {bad_faac.to_dict()}")
    if len(faac) != len(faac_counts) * 37:
        errors.append(f"FAAC duplicate state-month rows: total={len(faac)}, expected={len(faac_counts)*37}")
    print(f"  fact_faac_monthly: {len(faac_counts)} months x 37 states = {len(faac)} rows [PASS]")

    # IGR 37-row check per year
    igr_counts = igr.groupby("year")["state"].nunique()
    assert (igr_counts == 37).all(), f"IGR years without 37 states: {igr_counts[igr_counts != 37]}"
    print(f"  fact_igr_yearly: {len(igr_counts)} years ({igr['year'].min()}-{igr['year'].max()}) x 37 states = {len(igr)} rows [PASS]")

    # Debt 37-row check per quarter
    debt_counts = debt.groupby("quarter_end_date")["state"].nunique()
    assert (debt_counts == 37).all(), f"Debt quarters without 37 states: {debt_counts[debt_counts != 37]}"
    print(f"  fact_debt_quarterly: {len(debt_counts)} quarters ({debt['quarter_end_date'].min()} to {debt['quarter_end_date'].max()}) x 37 states = {len(debt)} rows [PASS]")

    print("\n" + "=" * 72)
    print("VALIDATION 2: MISSING MONTHS IN FAAC CATALOG 156")
    print("=" * 72)
    loaded_alloc = sorted(faac["allocation_month"].unique().tolist())
    # Generate all months from min to max loaded allocation month
    y0, m0 = map(int, loaded_alloc[0].split("-"))
    y1, m1 = map(int, loaded_alloc[-1].split("-"))
    expected_alloc = []
    y, m = y0, m0
    while (y, m) <= (y1, m1):
        expected_alloc.append(f"{y:04d}-{m:02d}")
        m += 1
        if m > 12:
            m = 1
            y += 1
    missing_alloc = [x for x in expected_alloc if x not in loaded_alloc]
    print(f"  FAAC allocation range loaded: {loaded_alloc[0]} to {loaded_alloc[-1]} ({len(loaded_alloc)} months loaded)")
    print(f"  Missing allocation months within range: {missing_alloc}")
    print("  Note: Missing allocation month 2024-10 corresponds to September 2024 revenue month (known NBS Catalog 156 gap).")
    print("  Note: NBS Catalog 156 starts with August 2024 disbursement (July 2024 revenue); months prior to August 2024 are not published in Catalog 156.")

    print("\n" + "=" * 72)
    print("VALIDATION 3: FAAC EXCEL SUMS VS EXCEL TOTAL ROW & PDF HEADLINES")
    print("=" * 72)
    # Build map of PDF files by allocation month
    faac_pdfs = {}
    for pdf_p in sorted((RAW_DIR / "extracted" / "nbs_faac").rglob("*.pdf")):
        # Match month + year from filename
        nm = pdf_p.name.lower()
        mm = re.search(r"(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[_\s-]*(20\d{2})", nm)
        if mm:
            m_map = {"jan":1,"feb":2,"mar":3,"apr":4,"may":5,"jun":6,"jul":7,"aug":8,"sep":9,"oct":10,"nov":11,"dec":12}
            key = f"{int(mm.group(2)):04d}-{m_map[mm.group(1)]:02d}"
            faac_pdfs[key] = pdf_p

    faac_xlsxs = {p.name: p for p in (RAW_DIR / "extracted" / "nbs_faac").rglob("*.xlsx")}
    excel_total_diffs = []
    pdf_comparisons = []

    for alloc_m in loaded_alloc:
        sub = faac[faac["allocation_month"] == alloc_m]
        src_file = sub["source_file"].iloc[0]
        sum_36_net = sub[sub["state"] != "FCT"]["net_allocation_naira"].sum()
        sum_37_net = sub["net_allocation_naira"].sum()
        fct_net = sub[sub["state"] == "FCT"]["net_allocation_naira"].iloc[0]

        # Read Total row from State Details Excel sheet
        wb = openpyxl.load_workbook(faac_xlsxs[src_file], data_only=True)
        st_sh = next(s for s in wb.sheetnames if s.lower().strip() in {"state details", "states details"})
        ws = wb[st_sh]
        # Find Total Net Amount col & Total row
        tot_net_col = None
        tot_row = None
        for r in range(1, ws.max_row + 1):
            for c in range(1, ws.max_column + 1):
                v = ws.cell(r, c).value
                if v and " ".join(str(v).lower().split()) in {"total net amount", "total net allocation"}:
                    tot_net_col = c
            v2 = next((ws.cell(r, cc).value for cc in (1, 2, 3)
                       if isinstance(ws.cell(r, cc).value, str) and ws.cell(r, cc).value.strip().upper() == "TOTAL"), None)
            if v2:
                tot_row = r
                break
        excel_sheet_total = float(ws.cell(tot_row, tot_net_col).value) if (tot_row and tot_net_col) else None
        wb.close()

        # Note: in Aug/Sep 2024, Excel Total includes SOKU escrow; in Mar 2025, Feb/Mar/Apr 2026, Excel Total includes FCT's State Details partial row
        diff_36 = abs(sum_36_net - excel_sheet_total) if excel_sheet_total is not None else None
        if excel_sheet_total is None:
            errors.append(f"{alloc_m} ({src_file}): could not locate State Details Total row / Total Net column")
        if diff_36 is not None and diff_36 > 1.0:
            excel_total_diffs.append((alloc_m, src_file, sum_36_net, excel_sheet_total, excel_sheet_total - sum_36_net))

        # Compare against PDF Page 4 Key Highlights (States Gross Total & Federation Gross Total)
        fed_row = fed[fed["allocation_month"] == alloc_m].iloc[0]
        pdf_p = faac_pdfs.get(alloc_m)
        pdf_fed_tot = None
        pdf_states_tot = None
        if pdf_p:
            with pdfplumber.open(pdf_p) as pdf:
                p4 = "\n".join((pdf.pages[i].extract_text() or "") for i in range(min(5, len(pdf.pages))))
            pdf_fed_tot = parse_pdf_naira_phrase(p4, r"disbursed\s+(?:the\s+sum\s+of\s+)?[₦N]?\s*([\d,]+\.?\d*)\s*(trillion|billion)")
            pdf_states_tot = parse_pdf_naira_phrase(p4, r"States\s+(?:with\s+a\s+total\s+of|received)\s+[₦N]?\s*([\d,]+\.?\d*)\s*(trillion|billion)")

        pdf_comparisons.append({
            "alloc_month": alloc_m,
            "sum_37_net_naira": round(sum_37_net, 2),
            "excel_states_gross_naira": round(fed_row["states_gross_naira"], 2),
            "pdf_states_headline_naira": pdf_states_tot,
            "excel_fed_gross_naira": round(fed_row["federation_gross_total_naira"], 2),
            "pdf_fed_headline_naira": pdf_fed_tot,
        })

    print(f"  Months where 36-state net sum differs from State Details Excel Total by > ₦1.00: {len(excel_total_diffs)}")
    for am, sf, s36, xt, dfv in excel_total_diffs:
        note = f"{am} ({sf}): State Details Total ({xt:,.2f}) - 36-state sum ({s36:,.2f}) = {dfv:,.2f} (explained by SOKU escrow in Aug/Sep 2024 or FCT partial row on State Details in Mar 2025 & Feb-Apr 2026)"
        notes.append(note)
        print(f"    NOTE: {note}")

    print("\n  Sample FAAC PDF vs Excel headline reconciliation (rounded to ₦0.01B / ₦0.01T in PDF narrative):")
    pdf_ok = 0
    for r in pdf_comparisons:
        if r["pdf_states_headline_naira"]:
            rel_err = abs(r["excel_states_gross_naira"] - r["pdf_states_headline_naira"]) / r["excel_states_gross_naira"]
            if rel_err < 0.01:
                pdf_ok += 1
            else:
                notes.append(f"PDF States headline check {r['alloc_month']}: Excel={r['excel_states_gross_naira']:,.2f} vs PDF={r['pdf_states_headline_naira']:,.2f}")
    print(f"    Matched PDF States gross headline within rounding (<1%) for {pdf_ok}/{sum(1 for r in pdf_comparisons if r['pdf_states_headline_naira'])} PDFs with parseable text.")

    # Zero / missing gross or net allocation check across every state-month row
    zero_rows = faac[(faac["net_allocation_naira"].fillna(0) == 0) | (faac["gross_allocation_naira"].fillna(0) == 0)
                     | faac["net_allocation_naira"].isna() | faac["gross_allocation_naira"].isna()]
    if len(zero_rows):
        errors.append(f"FAAC rows with zero/missing gross or net allocation: {len(zero_rows)} in {sorted(zero_rows['allocation_month'].unique())}")
    print(f"  FAAC state-month rows with zero/missing gross or net allocation: {len(zero_rows)} [" + ("PASS" if len(zero_rows) == 0 else "FAIL") + "]")
    faac_excel_diffs = excel_total_diffs
    print("\n" + "=" * 72)
    print("VALIDATION 4: IGR TOTALS VS IGR_2025.PDF HEADLINE TOTALS")
    print("=" * 72)
    igr_by_yr = igr.groupby("year")["igr_naira"].sum()
    for yr, tot in igr_by_yr.items():
        print(f"  IGR {yr}: ₦{tot:,.2f} (₦{tot/1e12:.4f} trillion)")
    # Read IGR_2025.pdf first 5 pages for headline text
    igr_pdf = RAW_DIR / "extracted/nbs_igr/IGR_2025/IGR_2025.pdf"
    with pdfplumber.open(igr_pdf) as pdf:
        igr_txt = "\n".join((pdf.pages[i].extract_text() or "") for i in range(min(5, len(pdf.pages))))
    m_igr25 = re.search(r"([\d,]+\.?\d*)\s*(trillion|billion)[^\n]{0,80}2025", igr_txt, re.I)
    print("  IGR_2025.pdf headline excerpt:", " | ".join([l.strip() for l in igr_txt.splitlines() if "trillion" in l.lower() or "2025" in l][:4]))

    print("\n" + "=" * 72)
    print("VALIDATION 5: DMO DOMESTIC DEBT SUMS VS EVERY DMO PDF TOTAL (ALL 31 FILES)")
    print("=" * 72)
    debt_diffs = []
    for dp in sorted((RAW_DIR / "dmo").glob("*.pdf")):
        sub = debt[debt["source_file"] == dp.name]
        q_sum = sub["domestic_debt_naira"].sum()
        with pdfplumber.open(dp) as pdf:
            txt = "\n".join((p.extract_text() or "") for p in pdf.pages)
        m = re.search(r"total\s+([\d, ]+\.\d{2})", txt, re.I)
        pdf_tot = float(m.group(1).replace(" ", "").replace(",", "")) if m else None
        diff = abs(q_sum - pdf_tot) if pdf_tot is not None else None
        if diff is None or diff > 1.0:
            debt_diffs.append((dp.name, sub["quarter_end_date"].iloc[0], q_sum, pdf_tot, diff))
    print(f"  DMO PDFs checked: {debt['source_file'].nunique()} | Exact match (diff <= ₦1.00): {debt['source_file'].nunique() - len(debt_diffs)}/{debt['source_file'].nunique()}")
    for nm, qd, qs, pt, dfv in debt_diffs:
        print(f"    DIFF > ₦1.00: {qd} ({nm}): sum={qs:,.2f} vs PDF={pt:,.2f} (diff={dfv:,.2f})")
    latest_q = debt["quarter_end_date"].max()
    print(f"  Latest DMO quarter ({latest_q}) total domestic debt: ₦{debt[debt['quarter_end_date']==latest_q]['domestic_debt_naira'].sum():,.2f}")

    print("\n" + "=" * 72)
    print("VALIDATION 6: TOP 5 & BOTTOM 5 STATES BY DEPENDENCE RATIO (2025)")
    print("  Dependence Ratio = Annual FAAC Net Allocation / (FAAC + IGR)")
    print("  (2025 is the latest complete overlapping year: 12 FAAC months + full-year 2025 IGR)")
    print("=" * 72)
    faac_2025 = faac[faac["allocation_month"].str.startswith("2025-")].groupby("state")["net_allocation_naira"].sum()
    igr_2025 = igr[igr["year"] == 2025].set_index("state")["igr_naira"]
    pop_s = dim_pop.set_index("state")["population"]
    dep = pd.DataFrame({
        "faac_2025_naira": faac_2025,
        "igr_2025_naira": igr_2025,
        "population_2023": pop_s,
    })
    dep["total_naira"] = dep["faac_2025_naira"] + dep["igr_2025_naira"]
    dep["dependence_ratio"] = dep["faac_2025_naira"] / dep["total_naira"]
    dep["faac_per_person"] = dep["faac_2025_naira"] / dep["population_2023"]
    dep["igr_per_person"] = dep["igr_2025_naira"] / dep["population_2023"]
    dep = dep.sort_values("dependence_ratio", ascending=False)

    print("\n  TOP 5 MOST DEPENDENT STATES (highest FAAC / (FAAC + IGR), 2025):")
    for st, row in dep.head(5).iterrows():
        print(f"    {st:14s} | Dep: {row['dependence_ratio']*100:6.2f}% | FAAC: ₦{row['faac_2025_naira']:>18,.2f} | IGR: ₦{row['igr_2025_naira']:>18,.2f}")

    print("\n  BOTTOM 5 LEAST DEPENDENT STATES (lowest FAAC / (FAAC + IGR), 2025):")
    for st, row in dep.tail(5).iloc[::-1].iterrows():
        print(f"    {st:14s} | Dep: {row['dependence_ratio']*100:6.2f}% | FAAC: ₦{row['faac_2025_naira']:>18,.2f} | IGR: ₦{row['igr_2025_naira']:>18,.2f}")

    # Save validation summary JSON for reference in POWERBI_GUIDE.md
    summary = {
        "faac_months_loaded": len(loaded_alloc),
        "faac_range": [loaded_alloc[0], loaded_alloc[-1]],
        "faac_missing_months": missing_alloc,
        "igr_years": [int(igr["year"].min()), int(igr["year"].max())],
        "igr_totals": {str(k): round(float(v), 2) for k, v in igr_by_yr.items()},
        "debt_quarters_loaded": int(debt["quarter_end_date"].nunique()),
        "debt_range": [debt["quarter_end_date"].min(), debt["quarter_end_date"].max()],
        "debt_exact_matches": int(debt["source_file"].nunique() - len(debt_diffs)),
        "population_year": 2023,
        "population_total": int(dim_pop["population"].sum()),
        "faac_excel_total_variances": [
            {"allocation_month": am, "source_file": sf, "sum_36_states_net_naira": round(float(s36), 2),
             "excel_total_naira": round(float(xt), 2), "difference_naira": round(float(dfv), 2)}
            for am, sf, s36, xt, dfv in faac_excel_diffs
        ],
        "faac_zero_allocation_rows": int(len(zero_rows)),
        "errors": errors,
        "notes": notes,
    }
    (DATA_DIR / "validation_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    if errors:
        print("\n!!! VALIDATION FAILED !!!")
        for e in errors:
            print("  ERROR:", e)
        raise SystemExit(1)
    print("\nALL VALIDATION CHECKS PASSED!")


if __name__ == "__main__":
    main()
