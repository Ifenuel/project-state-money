#!/usr/bin/env python3
"""
05_build_outputs.py — Regenerate derived 2025 summary tables, the Power BI v2 workbook
(10 formal Excel Tables) and the web dashboard JSON bundle from the validated CSVs in data/.
Never invents or estimates values; every figure is a sum/ratio of published values.
"""
import json
import math
from pathlib import Path

import pandas as pd
from openpyxl import Workbook
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo

BASE = Path(__file__).resolve().parents[1]  # repository root
DATA = BASE / "data"

dim_state = pd.read_csv(DATA / "dim_state.csv")
dim_date = pd.read_csv(DATA / "dim_date.csv")
dim_pop = pd.read_csv(DATA / "dim_population.csv")
faac = pd.read_csv(DATA / "fact_faac_monthly.csv")
fed = pd.read_csv(DATA / "fact_faac_federation_monthly.csv")
extra = pd.read_csv(DATA / "fact_faac_extra_columns.csv")
igr = pd.read_csv(DATA / "fact_igr_yearly.csv")
debt = pd.read_csv(DATA / "fact_debt_quarterly.csv")
validation = json.loads((DATA / "validation_summary.json").read_text())

zone_map = dim_state.set_index("state")["zone"]

# ---------------------------------------------------------------- state summary 2025
f25 = faac[faac["allocation_month"].str.startswith("2025")]
assert f25["allocation_month"].nunique() == 12
g = f25.groupby("state")[["net_allocation_naira", "gross_allocation_naira", "derivation_naira",
                          "vat_naira", "total_deductions_naira"]].sum()
ss = dim_state.copy()
ss["faac_2025_net_naira"] = ss["state"].map(g["net_allocation_naira"])
ss["faac_2025_gross_naira"] = ss["state"].map(g["gross_allocation_naira"])
ss["faac_2025_derivation_naira"] = ss["state"].map(g["derivation_naira"])
ss["faac_2025_vat_naira"] = ss["state"].map(g["vat_naira"])
ss["faac_2025_deductions_naira"] = ss["state"].map(g["total_deductions_naira"])
ss["igr_2025_naira"] = ss["state"].map(igr[igr.year == 2025].set_index("state")["igr_naira"])
ss["igr_2024_naira"] = ss["state"].map(igr[igr.year == 2024].set_index("state")["igr_naira"])
latest_q = debt["quarter_end_date"].max()
ss["debt_q2_2026_naira"] = ss["state"].map(debt[debt.quarter_end_date == latest_q].set_index("state")["domestic_debt_naira"])
ss["population_2023"] = ss["state"].map(dim_pop.set_index("state")["population"])
ss["total_revenue_2025_naira"] = ss["faac_2025_net_naira"] + ss["igr_2025_naira"]
ss["dependence_ratio"] = ss["faac_2025_net_naira"] / ss["total_revenue_2025_naira"]
ss["igr_share_ratio"] = ss["igr_2025_naira"] / ss["total_revenue_2025_naira"]
ss["derivation_share_of_faac"] = ss["faac_2025_derivation_naira"] / ss["faac_2025_net_naira"]
ss["faac_per_person_naira"] = ss["faac_2025_net_naira"] / ss["population_2023"]
ss["igr_per_person_naira"] = ss["igr_2025_naira"] / ss["population_2023"]
ss["debt_per_person_naira"] = ss["debt_q2_2026_naira"] / ss["population_2023"]
ss["debt_as_years_of_igr"] = ss["debt_q2_2026_naira"] / ss["igr_2025_naira"]
ss["igr_yoy_growth"] = ss["igr_2025_naira"] / ss["igr_2024_naira"] - 1
ss["dependence_rank"] = ss["dependence_ratio"].rank(ascending=False, method="min").astype(int)
ss = ss.sort_values("dependence_rank").reset_index(drop=True)
assert ss.notna().all().all()
ss.to_csv(DATA / "state_summary_2025.csv", index=False)

# ---------------------------------------------------------------- zone summary 2025
zs = ss.groupby("zone").agg(
    state_count=("state", "count"),
    population_2023=("population_2023", "sum"),
    faac_2025_net_naira=("faac_2025_net_naira", "sum"),
    faac_2025_derivation_naira=("faac_2025_derivation_naira", "sum"),
    igr_2025_naira=("igr_2025_naira", "sum"),
    debt_q2_2026_naira=("debt_q2_2026_naira", "sum"),
).reset_index()
zs["dependence_ratio"] = zs["faac_2025_net_naira"] / (zs["faac_2025_net_naira"] + zs["igr_2025_naira"])
zs["faac_per_person_naira"] = zs["faac_2025_net_naira"] / zs["population_2023"]
zs["igr_per_person_naira"] = zs["igr_2025_naira"] / zs["population_2023"]
zs["debt_per_person_naira"] = zs["debt_q2_2026_naira"] / zs["population_2023"]
zs["debt_as_years_of_igr"] = zs["debt_q2_2026_naira"] / zs["igr_2025_naira"]
zs = zs.sort_values("faac_2025_net_naira", ascending=False).reset_index(drop=True)
zs.to_csv(DATA / "zone_summary_2025.csv", index=False)

# ---------------------------------------------------------------- v2 workbook (10 tables)
def with_zone(df):
    df = df.copy()
    if "zone" not in df.columns:
        df["zone"] = df["state"].map(zone_map)
    return df

sheets = [
    ("state_summary_2025", ss),
    ("zone_summary_2025", zs),
    ("dim_state", dim_state),
    ("dim_date", dim_date),
    ("dim_population", dim_pop),
    ("fact_faac_monthly", with_zone(faac)),
    ("fact_faac_federation", fed),
    ("fact_igr_yearly", with_zone(igr)),
    ("fact_debt_quarterly", with_zone(debt)),
    ("fact_faac_extra_cols", extra),
]

wb = Workbook()
wb.remove(wb.active)
nan_strings = 0
for name, df in sheets:
    ws = wb.create_sheet(name)
    ws.append(list(df.columns))
    for row in df.itertuples(index=False):
        out = []
        for v in row:
            if v is None or (isinstance(v, float) and math.isnan(v)) or v is pd.NA:
                out.append(None)
            elif hasattr(v, "item"):
                v = v.item()
                out.append(v)
            else:
                out.append(v)
            if isinstance(out[-1], str) and out[-1].strip().lower() in {"nan", "none", "null"}:
                nan_strings += 1
        ws.append(out)
    ref = f"A1:{get_column_letter(df.shape[1])}{df.shape[0] + 1}"
    tbl = Table(displayName=f"tbl_{name}", ref=ref)
    tbl.tableStyleInfo = TableStyleInfo(name="TableStyleLight1", showRowStripes=True)
    ws.add_table(tbl)
wb.save(DATA / "state_money_model_v2.xlsx")

# ---------------------------------------------------------------- web JSON bundle
def records(df):
    out = []
    for rec in df.to_dict(orient="records"):
        clean = {}
        for k, v in rec.items():
            if v is None or (isinstance(v, float) and math.isnan(v)) or v is pd.NA:
                clean[k] = None
            elif hasattr(v, "item"):
                clean[k] = v.item()
            else:
                clean[k] = v
        out.append(clean)
    return out

faac_state = with_zone(faac).sort_values(["allocation_month", "state"])
nat = faac.groupby(["month", "allocation_month", "revenue_month"]).agg(
    states_and_fct_count=("state", "nunique"),
    gross_allocation_naira=("gross_allocation_naira", "sum"),
    net_allocation_naira=("net_allocation_naira", "sum"),
    total_deductions_naira=("total_deductions_naira", "sum"),
    derivation_naira=("derivation_naira", "sum"),
    vat_naira=("vat_naira", "sum"),
).reset_index()
nat = nat.merge(fed[["allocation_month", "federation_gross_total_naira", "fgn_gross_naira", "states_gross_naira",
                     "lgcs_gross_naira", "derivation_13pct_fund_naira"]], on="allocation_month", how="left")
for c in ["gross_allocation_naira", "net_allocation_naira", "total_deductions_naira", "derivation_naira", "vat_naira"]:
    nat[c] = nat[c].round(2)

manifest = pd.read_csv(BASE / "raw" / "manifest.csv")
sources = {
    "faac": {"publisher": "Office of the Accountant-General of the Federation (OAGF) via NBS",
             "catalog_url": "https://microdata.nigerianstat.gov.ng/index.php/catalog/156",
             "files": records(manifest[manifest.file.str.startswith("nbs_faac")][["file", "source_url"]])},
    "igr": {"publisher": "National Bureau of Statistics (NBS)",
            "catalog_url": "https://microdata.nigerianstat.gov.ng/index.php/catalog/170",
            "files": records(manifest[manifest.file.str.startswith("nbs_igr")][["file", "source_url"]])},
    "population": {"publisher": "National Population Commission (NPC) via NBS Demographic Bulletin 2023",
                   "catalog_url": "https://microdata.nigerianstat.gov.ng/index.php/catalog/182",
                   "files": records(manifest[manifest.file.str.startswith("nbs_population")][["file", "source_url"]])},
    "debt": {"publisher": "Debt Management Office (DMO)",
             "catalog_url": "https://www.dmo.gov.ng/debt-profile/sub-national-debts",
             "files": records(manifest[manifest.file.str.startswith("dmo")][["file", "source_url"]])},
}

metadata = {
    "project": "Project State Money",
    "disclaimer": "Amounts are as published and are not spending.",
    "currency": "NGN",
    "states_covered": 37,
    "geopolitical_zones": sorted(dim_state["zone"].unique().tolist()),
    "faac": {
        "allocation_months_loaded": sorted(faac["allocation_month"].unique().tolist()),
        "allocation_month_range": [faac["allocation_month"].min(), faac["allocation_month"].max()],
        "revenue_month_range": [faac["revenue_month"].min(), faac["revenue_month"].max()],
        "months_loaded": int(faac["allocation_month"].nunique()),
        "missing_months_note": "October 2024 allocation month (September 2024 revenue month) is missing from NBS Catalog 156, and September 2026 FAAC was not published. Both are left blank and are not estimated or filled. The August 2026 and October 2026 months come from OAGF disbursement PDFs.",
    },
    "igr": {"years": sorted(int(y) for y in igr["year"].unique()), "year_range": [int(igr["year"].min()), int(igr["year"].max())]},
    "debt": {"quarters_loaded": int(debt["quarter_end_date"].nunique()),
             "quarter_end_range": [debt["quarter_end_date"].min(), debt["quarter_end_date"].max()],
             "latest_quarter_end": latest_q},
    "population": {"year": 2023,
                   "source": "National Population Commission (NPC) via NBS Demographic Bulletin 2023, Annex 3",
                   "source_url": "https://microdata.nigerianstat.gov.ng/index.php/catalog/182/download/1395",
                   "total": int(dim_pop["population"].sum())},
    "summary_year": 2025,
    "summary_year_note": "2025 is the latest complete overlapping year: 12 FAAC allocation months plus full-year 2025 IGR.",
    "dependence_formula": "Dependence Ratio = 2025 Net FAAC / (2025 Net FAAC + 2025 IGR)",
    "variance_notes": validation["notes"],
    "validation_errors": validation["errors"],
    "sources": sources,
}

bundle = {
    "metadata": metadata,
    "state_summary_2025": records(ss),
    "zone_summary_2025": records(zs),
    "faac_monthly": {"state_level": records(faac_state), "national_monthly_totals": records(nat)},
    "igr_yearly": records(with_zone(igr).sort_values(["year", "state"])),
    "debt_quarterly": records(with_zone(debt).sort_values(["quarter_end_date", "state"])),
}
(DATA / "state_money_web_data.json").write_text(json.dumps(bundle, ensure_ascii=False, indent=1, allow_nan=False), encoding="utf-8")

print(f"state_summary_2025.csv: {len(ss)} rows")
print(f"zone_summary_2025.csv: {len(zs)} rows")
print(f"state_money_model_v2.xlsx: {len(sheets)} sheets/tables; 'nan' strings: {nan_strings}")
print(f"state_money_web_data.json: state {len(ss)}, zone {len(zs)}, faac state {len(faac_state)}, national {len(nat)}, igr {len(igr)}, debt {len(debt)}")
