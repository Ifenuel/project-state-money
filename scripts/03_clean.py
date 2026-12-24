#!/usr/bin/env python3
"""
03_clean.py — Clean and harmonise official NBS (FAAC, IGR, Population) and DMO
(Sub-National Domestic Debt) files into a star schema under data/
and export state_money_model.xlsx for direct Power BI import.

Rules:
- Never invent, estimate, or fill missing months.
- Standardise all 36 states + FCT; print any unmatched name.
- Preserve exact Naira values as published.
- Keep extra/varying FAAC columns in fact_faac_extra_columns.csv (never drop silently).
- Every row carries source_file.
"""

import calendar
import re
from datetime import date
from pathlib import Path

import openpyxl
import pandas as pd
import pdfplumber

BASE_DIR = Path(__file__).resolve().parents[1]  # repository root
RAW_DIR = BASE_DIR / "raw"
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# 1. Canonical 36 States + FCT Reference Table
# ---------------------------------------------------------------------------
STATES_META = [
    ("Abia", "South East", "NG-AB"),
    ("Adamawa", "North East", "NG-AD"),
    ("Akwa Ibom", "South South", "NG-AK"),
    ("Anambra", "South East", "NG-AN"),
    ("Bauchi", "North East", "NG-BA"),
    ("Bayelsa", "South South", "NG-BY"),
    ("Benue", "North Central", "NG-BE"),
    ("Borno", "North East", "NG-BO"),
    ("Cross River", "South South", "NG-CR"),
    ("Delta", "South South", "NG-DE"),
    ("Ebonyi", "South East", "NG-EB"),
    ("Edo", "South South", "NG-ED"),
    ("Ekiti", "South West", "NG-EK"),
    ("Enugu", "South East", "NG-EN"),
    ("FCT", "North Central", "NG-FC"),
    ("Gombe", "North East", "NG-GO"),
    ("Imo", "South East", "NG-IM"),
    ("Jigawa", "North West", "NG-JI"),
    ("Kaduna", "North West", "NG-KD"),
    ("Kano", "North West", "NG-KN"),
    ("Katsina", "North West", "NG-KT"),
    ("Kebbi", "North West", "NG-KE"),
    ("Kogi", "North Central", "NG-KO"),
    ("Kwara", "North Central", "NG-KW"),
    ("Lagos", "South West", "NG-LA"),
    ("Nasarawa", "North Central", "NG-NA"),
    ("Niger", "North Central", "NG-NI"),
    ("Ogun", "South West", "NG-OG"),
    ("Ondo", "South West", "NG-ON"),
    ("Osun", "South West", "NG-OS"),
    ("Oyo", "South West", "NG-OY"),
    ("Plateau", "North Central", "NG-PL"),
    ("Rivers", "South South", "NG-RI"),
    ("Sokoto", "North West", "NG-SO"),
    ("Taraba", "North East", "NG-TA"),
    ("Yobe", "North East", "NG-YO"),
    ("Zamfara", "North West", "NG-ZA"),
]

CANONICAL_STATES = {s for s, _, _ in STATES_META}
UNMATCHED_NAMES = set()

ALIASES = {
    "ABIA": "Abia",
    "ADAMAWA": "Adamawa",
    "AKWA IBOM": "Akwa Ibom",
    "AKWA-IBOM": "Akwa Ibom",
    "AKWAIBOM": "Akwa Ibom",
    "ANAMBRA": "Anambra",
    "BAUCHI": "Bauchi",
    "BAYELSA": "Bayelsa",
    "BENUE": "Benue",
    "BORNO": "Borno",
    "CROSS RIVER": "Cross River",
    "CROSS-RIVER": "Cross River",
    "CROSSRIVER": "Cross River",
    "DELTA": "Delta",
    "EBONYI": "Ebonyi",
    "EDO": "Edo",
    "EKITI": "Ekiti",
    "ENUGU": "Enugu",
    "FCT": "FCT",
    "F.C.T": "FCT",
    "F.C.T.": "FCT",
    "FCT ABUJA": "FCT",
    "FCT-ABUJA": "FCT",
    "FCT - ABUJA": "FCT",
    "ABUJA": "FCT",
    "ABUJA FCT": "FCT",
    "FEDERAL CAPITAL TERRITORY": "FCT",
    "FEDERAL CAPITAL TERRITORY (FCT)": "FCT",
    "GOMBE": "Gombe",
    "IMO": "Imo",
    "JIGAWA": "Jigawa",
    "KADUNA": "Kaduna",
    "KANO": "Kano",
    "KATSINA": "Katsina",
    "KEBBI": "Kebbi",
    "KOGI": "Kogi",
    "KWARA": "Kwara",
    "LAGOS": "Lagos",
    "NASARAWA": "Nasarawa",
    "NASSARAWA": "Nasarawa",
    "NIGER": "Niger",
    "OGUN": "Ogun",
    "ONDO": "Ondo",
    "OSUN": "Osun",
    "OYO": "Oyo",
    "PLATEAU": "Plateau",
    "RIVERS": "Rivers",
    "P/HARCOURT": "Rivers",
    "PORT HARCOURT": "Rivers",
    "SOKOTO": "Sokoto",
    "TARABA": "Taraba",
    "YOBE": "Yobe",
    "ZAMFARA": "Zamfara",
}


def std_state(raw_name: str, context: str = "") -> str | None:
    if raw_name is None:
        return None
    s = str(raw_name).strip()
    s = re.sub(r"\*+", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\bSTATE\b$", "", s, flags=re.I).strip()
    key = s.upper()
    if key in ALIASES:
        return ALIASES[key]
    # Try removing punctuation/extra tokens
    key2 = re.sub(r"[^A-Z/ ]", "", key).strip()
    if key2 in ALIASES:
        return ALIASES[key2]
    UNMATCHED_NAMES.add((raw_name, context))
    return None


def to_float(v) -> float:
    if v is None:
        return 0.0
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip()
    if s in {"", "-", "—", "–", "N/A", "NA", "nil", "NIL"}:
        return 0.0
    # Handle parentheses for negative numbers
    neg = False
    if s.startswith("(") and s.endswith(")"):
        neg = True
        s = s[1:-1]
    s = s.replace("₦", "").replace(",", "").replace(" ", "")
    try:
        val = float(s)
        return -val if neg else val
    except ValueError:
        return 0.0


def to_float_or_none(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip()
    if s in {"", "-", "—", "–", "N/A", "NA"}:
        return None
    return to_float(v)


MONTH_MAP = {
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9, "sept": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
}


def parse_faac_months_from_title(title: str) -> tuple[str, str]:
    """
    Parse 'for the month of <RevMonth>, <RevYear> Shared in <AllocMonth>, <AllocYear>'
    Returns (revenue_month 'YYYY-MM', allocation_month 'YYYY-MM').
    """
    m = re.search(
        r"for\s+the\s+month\s+of\s+([A-Za-z]+),?\s*(20\d{2})\s+shared\s+in\s+([A-Za-z]+),?\s*(20\d{2})",
        title,
        re.I,
    )
    if not m:
        raise ValueError(f"Could not parse revenue/allocation months from title: {title!r}")
    rm, ry, am, ay = m.group(1).lower(), int(m.group(2)), m.group(3).lower(), int(m.group(4))
    rev = f"{ry:04d}-{MONTH_MAP[rm]:02d}"
    alloc = f"{ay:04d}-{MONTH_MAP[am]:02d}"
    return rev, alloc


# ---------------------------------------------------------------------------
# 2. Build dim_state
# ---------------------------------------------------------------------------
def build_dim_state() -> pd.DataFrame:
    df = pd.DataFrame(STATES_META, columns=["state", "zone", "state_code"])
    df.to_csv(DATA_DIR / "dim_state.csv", index=False)
    print(f"dim_state.csv: {len(df)} rows")
    return df


# ---------------------------------------------------------------------------
# 3. Build dim_population (NBS Demographic Bulletin 2023 Datasheet Annex 3)
# ---------------------------------------------------------------------------
def build_dim_population() -> pd.DataFrame:
    pop_xlsx = RAW_DIR / "nbs_population" / "Demographic_Bulletin_Datasheet.xlsx"
    wb = openpyxl.load_workbook(pop_xlsx, data_only=True)
    ws = wb["Annex 3"]
    rows = []
    source_str = (
        "National Population Commission (NPC) via NBS Demographic Bulletin 2023 "
        "(https://microdata.nigerianstat.gov.ng/index.php/catalog/182/download/1395)"
    )
    for r in range(4, ws.max_row + 1):
        raw_st = ws.cell(r, 1).value
        if raw_st is None:
            continue
        s_clean = str(raw_st).strip()
        if not s_clean or s_clean.lower() in {"nigeria", "total"} or s_clean.lower().startswith("source"):
            continue
        st = std_state(s_clean, "dim_population")
        if not st:
            continue
        males = int(round(to_float(ws.cell(r, 2).value)))
        females = int(round(to_float(ws.cell(r, 3).value)))
        total = int(round(to_float(ws.cell(r, 4).value)))
        rows.append({
            "state": st,
            "year": 2023,
            "population": total,
            "males": males,
            "females": females,
            "source": source_str,
            "source_file": pop_xlsx.name,
        })
    wb.close()
    df = pd.DataFrame(rows).sort_values("state").reset_index(drop=True)
    df.to_csv(DATA_DIR / "dim_population.csv", index=False)
    print(f"dim_population.csv: {len(df)} rows | total pop={df['population'].sum():,}")
    return df


# ---------------------------------------------------------------------------
# 4. Build fact_igr_yearly (NBS IGR_DATA_2019_2025.xlsx)
# ---------------------------------------------------------------------------
def build_fact_igr_yearly() -> pd.DataFrame:
    igr_xlsx = RAW_DIR / "extracted" / "nbs_igr" / "IGR_2025" / "IGR_DATA_2019_2025.xlsx"
    wb = openpyxl.load_workbook(igr_xlsx, data_only=True)
    rows = []

    # Sheet 2019-2021
    ws = wb["2019-2021"]
    # Columns: 1=S/N, 2=State, 3=2019 Tax, 4=2019 Others, 5=2019 Total,
    #          6=2020 Tax, 7=2020 Others, 8=2020 Total, 9=2021 Tax, 10=2021 Others, 11=2021 Total
    for r in range(3, ws.max_row + 1):
        sn = ws.cell(r, 1).value
        raw_st = ws.cell(r, 2).value
        if raw_st is None or str(raw_st).strip().upper() in {"TOTAL", "GRAND TOTAL"}:
            continue
        if sn is None or not str(sn).strip().isdigit():
            continue
        st = std_state(str(raw_st), "IGR 2019-2021")
        if not st:
            continue
        for yr, c_tax, c_oth, c_tot in [(2019, 3, 4, 5), (2020, 6, 7, 8), (2021, 9, 10, 11)]:
            rows.append({
                "state": st,
                "year": yr,
                "igr_naira": round(to_float(ws.cell(r, c_tot).value), 2),
                "tax_revenue_naira": round(to_float(ws.cell(r, c_tax).value), 2),
                "mdas_or_other_revenue_naira": round(to_float(ws.cell(r, c_oth).value), 2),
                "paye_naira": None,
                "direct_assessment_naira": None,
                "road_tax_naira": None,
                "stamp_duties_naira": None,
                "capital_gains_tax_naira": None,
                "withholding_tax_naira": None,
                "other_taxes_naira": None,
                "lga_revenue_naira": None,
                "source_file": igr_xlsx.name,
            })

    # Sheets 2022, 2023, 2024, 2025
    sheet_specs = [
        ("2022", 2022, 3),
        ("2023", 2023, 6),
        ("2024", 2024, 6),
        ("2025", 2025, 7),
    ]
    for sh_name, yr, start_row in sheet_specs:
        ws = wb[sh_name]
        for r in range(start_row, ws.max_row + 1):
            sn = ws.cell(r, 1).value
            raw_st = ws.cell(r, 2).value
            if raw_st is None or str(raw_st).strip().upper() in {"TOTAL", "GRAND TOTAL"}:
                continue
            if sn is None or not str(sn).strip().isdigit():
                continue
            st = std_state(str(raw_st), f"IGR {yr}")
            if not st:
                continue
            rows.append({
                "state": st,
                "year": yr,
                "igr_naira": round(to_float(ws.cell(r, 13).value), 2),
                "tax_revenue_naira": round(to_float(ws.cell(r, 11).value), 2),
                "mdas_or_other_revenue_naira": round(to_float(ws.cell(r, 12).value), 2),
                "paye_naira": to_float_or_none(ws.cell(r, 3).value),
                "direct_assessment_naira": to_float_or_none(ws.cell(r, 4).value),
                "road_tax_naira": to_float_or_none(ws.cell(r, 5).value),
                "stamp_duties_naira": to_float_or_none(ws.cell(r, 6).value),
                "capital_gains_tax_naira": to_float_or_none(ws.cell(r, 7).value),
                "withholding_tax_naira": to_float_or_none(ws.cell(r, 8).value),
                "other_taxes_naira": to_float_or_none(ws.cell(r, 9).value),
                "lga_revenue_naira": to_float_or_none(ws.cell(r, 10).value),
                "source_file": igr_xlsx.name,
            })

    wb.close()
    df = pd.DataFrame(rows).sort_values(["year", "state"]).reset_index(drop=True)
    df.to_csv(DATA_DIR / "fact_igr_yearly.csv", index=False)
    print(f"fact_igr_yearly.csv: {len(df)} rows | years={sorted(df['year'].unique().tolist())}")
    return df


# ---------------------------------------------------------------------------
# 5. Build fact_debt_quarterly (All 31 DMO PDFs)
# ---------------------------------------------------------------------------
def parse_quarter_end_from_filename(name: str) -> date:
    s = name.lower()
    m = re.search(r"(march|june|september|december)-(\d{1,2})-(20\d{2})", s)
    if m:
        mo = MONTH_MAP[m.group(1)]
        dy = int(m.group(2))
        yr = int(m.group(3))
        return date(yr, mo, dy)
    m2 = re.search(r"q([1-4])-(20\d{2})", s)
    if m2:
        q = int(m2.group(1))
        yr = int(m2.group(2))
        mo = q * 3
        dy = calendar.monthrange(yr, mo)[1]
        return date(yr, mo, dy)
    raise ValueError(f"Cannot parse quarter end date from {name}")


def build_fact_debt_quarterly() -> pd.DataFrame:
    dmo_files = sorted((RAW_DIR / "dmo").glob("*.pdf"))
    rows = []
    for dp in dmo_files:
        qend = parse_quarter_end_from_filename(dp.name)
        q_label = f"Q{(qend.month - 1) // 3 + 1}"
        with pdfplumber.open(dp) as pdf:
            txt = "\n".join((p.extract_text() or "") for p in pdf.pages)

        found_states = {}
        for line in txt.splitlines():
            line_s = line.strip()
            if not line_s:
                continue
            if re.match(r"^total\s+[\d, ]+\.\d{2}", line_s, re.I):
                break
            # Match lines like: "1 ABIA 48,625,030,731.14" or "15 FCT 123,456.78"
            # Note some numbers have stray spaces like "1 ,234,567.89"
            m = re.match(r"^(\d{1,2})\s+([A-Za-z .\-/*()]+?)\s+([\d, ]+(?:\.\d{2})?)\s*$", line_s)
            if not m:
                continue
            sn = int(m.group(1))
            if not (1 <= sn <= 37):
                continue
            raw_st = m.group(2).strip()
            amt_str = m.group(3).replace(" ", "").replace(",", "")
            st = std_state(raw_st, f"DMO {dp.name}")
            if not st:
                continue
            found_states[st] = round(float(amt_str), 2)

        if len(found_states) != 37:
            print(f"  WARN DMO {dp.name}: parsed {len(found_states)} states (expected 37)")
        for st, amt in sorted(found_states.items()):
            rows.append({
                "state": st,
                "quarter_end_date": qend.isoformat(),
                "year": qend.year,
                "quarter": q_label,
                "domestic_debt_naira": amt,
                "source_file": dp.name,
            })

    df = pd.DataFrame(rows).sort_values(["quarter_end_date", "state"]).reset_index(drop=True)
    df.to_csv(DATA_DIR / "fact_debt_quarterly.csv", index=False)
    print(f"fact_debt_quarterly.csv: {len(df)} rows | {df['quarter_end_date'].nunique()} quarters ({df['quarter_end_date'].min()} to {df['quarter_end_date'].max()})")
    return df


# ---------------------------------------------------------------------------
# 6. Build fact_faac_monthly, fact_faac_extra_columns, fact_faac_federation_monthly
# ---------------------------------------------------------------------------
def classify_state_col(hdr: str) -> str | None:
    """Map known core column headers on State Details sheet to canonical column keys.
    Return None if it's a month-specific extra column (goes to fact_faac_extra_columns)."""
    h = " ".join(hdr.lower().split())
    h_clean = h.replace(" / ₦", "").replace("/ ₦", "").replace("₦", "").strip()

    if h_clean in {"s/n", "beneficiaries", "no. of lgcs", ""}:
        return "_SKIP_"
    if h_clean == "statutory allocation":
        return "statutory_naira"
    if "13% share of derivation" in h_clean and "solid" not in h_clean and "soild" not in h_clean and "exchange" not in h_clean:
        return "derivation_naira"
    if h_clean == "gross total":
        return "gross_statutory_total_naira"
    if "external debt" in h_clean:
        return "deductions_external_debt_naira"
    if "contractual obligation" in h_clean or "ispo" in h_clean:
        return "deductions_ispo_naira"
    if h_clean == "other deductions":
        return "deductions_other_naira"
    if h_clean == "net statutory allocation":
        return "net_statutory_naira"
    if "electronic money transfer levy" in h_clean or h_clean == "emtl":
        return "emtl_naira"
    if h_clean == "total exchange gain allocation":
        return "exchange_gain_total_naira"
    if h_clean in {"exchange gain allocation", "13% derivation on exchange gain allocation"}:
        return None  # Keep detailed components in extra_columns so nothing is lost
    if h_clean == "net share of ecology":
        return "net_ecology_naira"
    if "share of ecology" in h_clean or "nddc/hyppadec" in h_clean:
        return None  # Keep Gross Ecology & NDDC/HYPPADEC transfer in extra_columns
    if h_clean == "gross vat allocation":
        return "gross_vat_naira"
    if h_clean == "vat deduction":
        return "vat_deduction_naira"
    if h_clean == "net vat allocation":
        return "vat_naira"
    # January 2025 workbook labels these "Total Gross Allocation" / "Total Net Allocation"
    # instead of "Total Gross Amount" / "Total Net Amount" (all other months).
    if h_clean in {"total gross amount", "total gross allocation"}:
        return "gross_allocation_naira"
    if h_clean in {"total net amount", "total net allocation"}:
        return "net_allocation_naira"
    return None


def parse_faac_all():
    faac_files = sorted((RAW_DIR / "extracted" / "nbs_faac").rglob("*.xlsx"))
    state_rows = []
    extra_rows = []
    fed_rows = []
    month_meta = {}

    for fp in faac_files:
        wb = openpyxl.load_workbook(fp, data_only=True)
        st_sheet_name = next(s for s in wb.sheetnames if s.lower().strip() in {"state details", "states details"})
        ws = wb[st_sheet_name]

        # Find title row for revenue & allocation months
        title_str = ""
        for r in range(1, 8):
            for c in range(1, 5):
                v = ws.cell(r, c).value
                if v and "shared in" in str(v).lower():
                    title_str = " ".join(str(v).split())
                    break
            if title_str:
                break
        rev_month, alloc_month = parse_faac_months_from_title(title_str)
        month_start = f"{alloc_month}-01"
        month_meta[alloc_month] = rev_month

        # Locate ABIA row
        abia_row, name_col = None, None
        for r in range(1, 25):
            for c in range(1, 5):
                v = ws.cell(r, c).value
                if v and str(v).strip().upper() == "ABIA":
                    abia_row, name_col = r, c
                    break
            if abia_row:
                break

        # Build column headers from abia_row-3 .. abia_row-1
        col_headers = {}
        for c in range(1, ws.max_column + 1):
            parts = []
            for r in range(max(1, abia_row - 3), abia_row):
                v = ws.cell(r, c).value
                if v is not None and str(v).strip():
                    s = " ".join(str(v).split())
                    if s not in parts:
                        parts.append(s)
            hdr = " / ".join(parts)
            has_val = any(ws.cell(r, c).value not in (None, "") for r in range(abia_row, abia_row + 36))
            if hdr or has_val:
                col_headers[c] = hdr

        # Parse 36 states
        for r in range(abia_row, abia_row + 40):
            raw_st = ws.cell(r, name_col).value
            if raw_st is None:
                continue
            s_up = str(raw_st).strip().upper()
            if s_up in {"TOTAL", "GRAND TOTAL"} or s_up.startswith("TOTAL"):
                break
            if s_up == "SOKU":
                for c, hdr in col_headers.items():
                    if c <= name_col:
                        continue
                    val = ws.cell(r, c).value
                    clean_hdr = hdr.replace(" / ₦", "").replace("/ ₦", "").strip()
                    if clean_hdr and val is not None and str(val).strip() != "" and to_float(val) != 0:
                        extra_rows.append({
                            "month": month_start,
                            "allocation_month": alloc_month,
                            "revenue_month": rev_month,
                            "state": "SOKU_ESCROW",
                            "column_name": clean_hdr,
                            "amount_naira": round(to_float(val), 2),
                            "source_file": fp.name,
                        })
                continue
            st = std_state(str(raw_st), f"FAAC {fp.name}")
            if not st:
                continue

            rec = {
                "month": month_start,
                "allocation_month": alloc_month,
                "revenue_month": rev_month,
                "state": st,
                "statutory_naira": 0.0,
                "derivation_naira": 0.0,
                "gross_statutory_total_naira": 0.0,
                "deductions_external_debt_naira": 0.0,
                "deductions_ispo_naira": 0.0,
                "deductions_other_naira": 0.0,
                "total_deductions_naira": 0.0,
                "net_statutory_naira": 0.0,
                "emtl_naira": 0.0,
                "exchange_gain_total_naira": 0.0,
                "net_ecology_naira": 0.0,
                "gross_vat_naira": 0.0,
                "vat_deduction_naira": 0.0,
                "vat_naira": 0.0,
                "gross_allocation_naira": 0.0,
                "net_allocation_naira": 0.0,
                "source_file": fp.name,
                "source_sheet": st_sheet_name,
            }

            for c, hdr in col_headers.items():
                if c <= name_col:
                    continue
                val = ws.cell(r, c).value
                cls = classify_state_col(hdr)
                if cls == "_SKIP_":
                    continue
                num = round(to_float(val), 2)
                if cls is not None:
                    rec[cls] = num
                else:
                    # Store non-empty extra column in side table
                    clean_hdr = hdr.replace(" / ₦", "").replace("/ ₦", "").strip()
                    if clean_hdr and val is not None and str(val).strip() != "":
                        extra_rows.append({
                            "month": month_start,
                            "allocation_month": alloc_month,
                            "revenue_month": rev_month,
                            "state": st,
                            "column_name": clean_hdr,
                            "amount_naira": num,
                            "source_file": fp.name,
                        })

            rec["total_deductions_naira"] = round(
                rec["deductions_external_debt_naira"]
                + rec["deductions_ispo_naira"]
                + rec["deductions_other_naira"],
                2,
            )
            state_rows.append(rec)

        # Parse Sum & FG sheet: Table I (Federation Gross Summary) AND Table II Row 5 (FCT-Abuja)
        ws_fg = wb["Sum & FG"]

        # --- Table I ---
        t1_hdr_row = None
        for r in range(1, 20):
            v = ws_fg.cell(r, 2).value
            if v and "beneficiaries" in str(v).strip().lower():
                t1_hdr_row = r
                break
        t1_cols = {}
        for c in range(3, ws_fg.max_column + 1):
            v = ws_fg.cell(t1_hdr_row, c).value
            if v is not None and str(v).strip():
                t1_cols[c] = " ".join(str(v).split())

        t1_total_col = next((c for c, h in t1_cols.items() if h.lower() == "total"), max(t1_cols))
        t1_stat_col = next((c for c, h in t1_cols.items() if "statutory" in h.lower()), None)
        t1_vat_col = next((c for c, h in t1_cols.items() if "vat" in h.lower() or "value added" in h.lower()), None)

        fed_rec = {
            "month": month_start,
            "allocation_month": alloc_month,
            "revenue_month": rev_month,
            "federation_gross_total_naira": 0.0,
            "fgn_gross_naira": 0.0,
            "states_gross_naira": 0.0,
            "lgcs_gross_naira": 0.0,
            "derivation_13pct_fund_naira": 0.0,
            "other_federation_items_naira": 0.0,
            "statutory_total_naira": 0.0,
            "vat_total_naira": 0.0,
            "source_file": fp.name,
        }
        t1_end_row = t1_hdr_row + 1
        for r in range(t1_hdr_row + 1, ws_fg.max_row + 1):
            lbl = ws_fg.cell(r, 2).value
            if lbl is None:
                continue
            l_low = " ".join(str(lbl).strip().lower().split())
            tot_val = round(to_float(ws_fg.cell(r, t1_total_col).value), 2)
            if l_low.startswith("fgn"):
                fed_rec["fgn_gross_naira"] = tot_val
            elif l_low.startswith("state"):
                fed_rec["states_gross_naira"] = tot_val
            elif l_low.startswith("lgc"):
                fed_rec["lgcs_gross_naira"] = tot_val
            elif "13%" in l_low and "derivation" in l_low and "refund" not in l_low:
                fed_rec["derivation_13pct_fund_naira"] = tot_val
            elif l_low == "total":
                fed_rec["federation_gross_total_naira"] = tot_val
                if t1_stat_col:
                    fed_rec["statutory_total_naira"] = round(to_float(ws_fg.cell(r, t1_stat_col).value), 2)
                if t1_vat_col:
                    fed_rec["vat_total_naira"] = round(to_float(ws_fg.cell(r, t1_vat_col).value), 2)
                t1_end_row = r
                break

        fed_rec["other_federation_items_naira"] = round(
            fed_rec["federation_gross_total_naira"]
            - fed_rec["fgn_gross_naira"]
            - fed_rec["states_gross_naira"]
            - fed_rec["lgcs_gross_naira"]
            - fed_rec["derivation_13pct_fund_naira"],
            2,
        )
        fed_rows.append(fed_rec)

        # --- Table II: FCT-Abuja ---
        t2_hdr_row = None
        for r in range(t1_end_row + 1, ws_fg.max_row + 1):
            v = ws_fg.cell(r, 2).value
            if v and "beneficiaries" in str(v).strip().lower():
                t2_hdr_row = r
                break
        t2_cols = {}
        for c in range(3, ws_fg.max_column + 1):
            v = ws_fg.cell(t2_hdr_row, c).value
            if v is not None and str(v).strip():
                t2_cols[c] = " ".join(str(v).split())

        fct_row = None
        for r in range(t2_hdr_row + 1, ws_fg.max_row + 1):
            v = ws_fg.cell(r, 2).value
            if v and "fct" in str(v).strip().lower():
                fct_row = r
                break

        if fct_row is None:
            raise ValueError(f"FCT-Abuja row not found in Sum & FG Table II of {fp.name}")

        fct_rec = {
            "month": month_start,
            "allocation_month": alloc_month,
            "revenue_month": rev_month,
            "state": "FCT",
            "statutory_naira": 0.0,
            "derivation_naira": 0.0,
            "gross_statutory_total_naira": 0.0,
            "deductions_external_debt_naira": 0.0,
            "deductions_ispo_naira": 0.0,
            "deductions_other_naira": 0.0,
            "total_deductions_naira": 0.0,
            "net_statutory_naira": 0.0,
            "emtl_naira": 0.0,
            "exchange_gain_total_naira": 0.0,
            "net_ecology_naira": 0.0,
            "gross_vat_naira": 0.0,
            "vat_deduction_naira": 0.0,
            "vat_naira": 0.0,
            "gross_allocation_naira": 0.0,
            "net_allocation_naira": 0.0,
            "source_file": fp.name,
            "source_sheet": "Sum & FG (Table II)",
        }

        fct_extra_sum = 0.0
        for c, hdr in t2_cols.items():
            hl = hdr.lower()
            num = round(to_float(ws_fg.cell(fct_row, c).value), 2)
            if "gross statutory" in hl:
                fct_rec["statutory_naira"] = num
                fct_rec["gross_statutory_total_naira"] = num
            elif "deduction" in hl:
                # FCT table sometimes stores deduction as negative
                fct_rec["total_deductions_naira"] = abs(num)
                fct_rec["deductions_other_naira"] = abs(num)
            elif "net statutory" in hl:
                fct_rec["net_statutory_naira"] = num
            elif "value added tax" in hl or hl == "vat":
                fct_rec["gross_vat_naira"] = num
                fct_rec["vat_naira"] = num
            elif "electronic money transfer" in hl or "emtl" in hl:
                fct_rec["emtl_naira"] = num
            elif "exchange gain" in hl:
                fct_rec["exchange_gain_total_naira"] = num
            elif hl == "total":
                fct_rec["net_allocation_naira"] = num
            else:
                fct_extra_sum += num
                extra_rows.append({
                    "month": month_start,
                    "allocation_month": alloc_month,
                    "revenue_month": rev_month,
                    "state": "FCT",
                    "column_name": hdr,
                    "amount_naira": num,
                    "source_file": fp.name,
                })

        fct_rec["gross_allocation_naira"] = round(
            fct_rec["net_allocation_naira"] + fct_rec["total_deductions_naira"], 2
        )
        # If FCT also appeared on State Details in this month (e.g. VAT or solid mineral derivation split), combine cleanly
        existing_fct = next((x for x in state_rows if x["month"] == month_start and x["state"] == "FCT"), None)
        if existing_fct is not None:
            num_cols = [
                "statutory_naira", "derivation_naira", "gross_statutory_total_naira",
                "deductions_external_debt_naira", "deductions_ispo_naira", "deductions_other_naira",
                "total_deductions_naira", "net_statutory_naira", "emtl_naira",
                "exchange_gain_total_naira", "net_ecology_naira", "gross_vat_naira",
                "vat_deduction_naira", "vat_naira", "gross_allocation_naira", "net_allocation_naira"
            ]
            for k in num_cols:
                existing_fct[k] = round(existing_fct[k] + fct_rec[k], 2)
            existing_fct["source_sheet"] = f"Sum & FG (Table II) + {st_sheet_name}"
        else:
            state_rows.append(fct_rec)
        wb.close()

    df_faac = pd.DataFrame(state_rows).sort_values(["month", "state"]).reset_index(drop=True)
    df_extra = pd.DataFrame(extra_rows).sort_values(["month", "state", "column_name"]).reset_index(drop=True)
    df_fed = pd.DataFrame(fed_rows).sort_values(["month"]).reset_index(drop=True)

    df_faac.to_csv(DATA_DIR / "fact_faac_monthly.csv", index=False)
    df_extra.to_csv(DATA_DIR / "fact_faac_extra_columns.csv", index=False)
    df_fed.to_csv(DATA_DIR / "fact_faac_federation_monthly.csv", index=False)

    print(f"fact_faac_monthly.csv: {len(df_faac)} rows | {df_faac['month'].nunique()} months")
    print(f"fact_faac_extra_columns.csv: {len(df_extra)} rows | {df_extra['column_name'].nunique()} unique extra columns")
    print(f"fact_faac_federation_monthly.csv: {len(df_fed)} rows")
    return df_faac, df_extra, df_fed, month_meta


# ---------------------------------------------------------------------------
# 7. Build dim_date (Jan 2019 – Jul 2026)
# ---------------------------------------------------------------------------
def build_dim_date(month_meta: dict[str, str]) -> pd.DataFrame:
    rows = []
    for yr in range(2019, 2027):
        for mo in range(1, 13):
            if yr == 2026 and mo > 7:
                break
            alloc_str = f"{yr:04d}-{mo:02d}"
            # Standard FAAC convention: revenue month is previous calendar month
            prev_yr, prev_mo = (yr - 1, 12) if mo == 1 else (yr, mo - 1)
            default_rev = f"{prev_yr:04d}-{prev_mo:02d}"
            rev_str = month_meta.get(alloc_str, default_rev)
            rows.append({
                "month_start_date": f"{alloc_str}-01",
                "year": yr,
                "quarter": f"Q{(mo - 1) // 3 + 1}",
                "month_number": mo,
                "month_name": calendar.month_name[mo],
                "allocation_month": alloc_str,
                "revenue_month": rev_str,
                "has_faac_file": alloc_str in month_meta,
            })
    df = pd.DataFrame(rows)
    df.to_csv(DATA_DIR / "dim_date.csv", index=False)
    print(f"dim_date.csv: {len(df)} rows ({df['month_start_date'].min()} to {df['month_start_date'].max()})")
    return df


# ---------------------------------------------------------------------------
# 8. Export combined Excel workbook for Power BI Web Service upload
# ---------------------------------------------------------------------------
def export_excel_model(tables: dict[str, pd.DataFrame]):
    out_xlsx = DATA_DIR / "state_money_model.xlsx"
    with pd.ExcelWriter(out_xlsx, engine="openpyxl") as writer:
        for sheet_name, df in tables.items():
            df.to_excel(writer, sheet_name=sheet_name[:31], index=False)
    print(f"Exported Power BI workbook: {out_xlsx} ({out_xlsx.stat().st_size / 1024:.1f} KB)")


def main():
    dim_state = build_dim_state()
    dim_pop = build_dim_population()
    fact_igr = build_fact_igr_yearly()
    fact_debt = build_fact_debt_quarterly()
    fact_faac, fact_extra, fact_fed, month_meta = parse_faac_all()
    dim_date = build_dim_date(month_meta)

    if UNMATCHED_NAMES:
        print("\n!!! UNMATCHED STATE NAMES !!!")
        for nm, ctx in sorted(UNMATCHED_NAMES):
            print(f"  {nm!r} in {ctx}")
    else:
        print("\nState standardisation: 0 unmatched names across all datasets!")

    export_excel_model({
        "dim_state": dim_state,
        "dim_date": dim_date,
        "dim_population": dim_pop,
        "fact_faac_monthly": fact_faac,
        "fact_faac_federation": fact_fed,
        "fact_faac_extra_cols": fact_extra,
        "fact_igr_yearly": fact_igr,
        "fact_debt_quarterly": fact_debt,
    })


if __name__ == "__main__":
    main()
