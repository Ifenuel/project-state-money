#!/usr/bin/env python3
"""
01_download.py — Download official Nigerian public finance & demographic files
for Project: State Money, and record raw/manifest.csv (file, source_url, release_date, sha256).

Sources:
  1. NBS Catalog 156: FAAC monthly disbursement (microdata.nigerianstat.gov.ng)
  2. NBS Catalog 170: State Internally Generated Revenue (IGR)
  3. NBS Catalog 182: Demographic Bulletin 2023 (state population projections)
  4. DMO Sub-national Debts: States and FCT Domestic Debt Stock quarterly PDFs (2019–2026)
"""

import csv
import hashlib
import os
import re
import subprocess
import time
from pathlib import Path
from bs4 import BeautifulSoup

BASE_DIR = Path(__file__).resolve().parents[1]  # repository root
RAW_DIR = BASE_DIR / "raw"
MANIFEST_PATH = RAW_DIR / "manifest.csv"

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def curl_download(url: str, dest: Path, extra_args=None, retries=5, timeout=120) -> str:
    """Download URL with curl, returning Last-Modified header if present."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    hdr_file = dest.with_suffix(dest.suffix + ".hdr")
    extra_args = extra_args or []

    if dest.exists() and dest.stat().st_size > 1000:
        # Already downloaded; read cached header if present
        lm = ""
        if hdr_file.exists():
            for line in hdr_file.read_text(errors="ignore").splitlines():
                if line.lower().startswith("last-modified:"):
                    lm = line.split(":", 1)[1].strip()
        return lm

    for attempt in range(1, retries + 1):
        cmd = [
            "curl", "-sS", "-L",
            "--max-time", str(timeout),
            "-A", UA,
            "-D", str(hdr_file),
            "-o", str(dest),
            *extra_args,
            url,
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode == 0 and dest.exists() and dest.stat().st_size > 1000:
            # Verify not an HTML error page when expecting binary
            head = dest.read_bytes()[:32]
            if dest.suffix.lower() in {".pdf", ".zip", ".xlsx"} and head.lstrip().startswith(b"<"):
                print(f"  [attempt {attempt}] Got HTML instead of {dest.suffix} for {url}")
                dest.unlink(missing_ok=True)
            else:
                lm = ""
                if hdr_file.exists():
                    for line in hdr_file.read_text(errors="ignore").splitlines():
                        if line.lower().startswith("last-modified:"):
                            lm = line.split(":", 1)[1].strip()
                return lm
        else:
            print(f"  [attempt {attempt}] curl failed ({res.returncode}): {res.stderr.strip()[:120]}")
            dest.unlink(missing_ok=True)
        time.sleep(min(2 * attempt, 8))

    raise RuntimeError(f"Failed to download {url} after {retries} attempts")


def fetch_html(url: str, extra_args=None) -> str:
    extra_args = extra_args or []
    for attempt in range(1, 6):
        cmd = ["curl", "-sS", "-L", "--max-time", "35", "-A", UA, *extra_args, url]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode == 0 and len(res.stdout) > 500:
            return res.stdout
        time.sleep(2 * attempt)
    raise RuntimeError(f"Failed to fetch HTML {url}")


def scrape_nbs_catalog(cat_id: int) -> list[dict]:
    url = f"https://microdata.nigerianstat.gov.ng/index.php/catalog/{cat_id}/related-materials"
    html = fetch_html(url, ["--ciphers", "DEFAULT@SECLEVEL=1"])
    soup = BeautifulSoup(html, "html.parser")
    items = []
    seen = set()
    for a in soup.find_all("a", href=True):
        href = a["href"]
        if f"/catalog/{cat_id}/download/" not in href:
            continue
        if href in seen:
            continue
        seen.add(href)
        title = a.get("title", "").strip()
        if not title:
            title = href.rstrip("/").split("/")[-1]
        # Clean filename
        safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", title).strip("_")
        # Try to find release date in parent container
        release_date = ""
        parent = a.find_parent("div", class_=re.compile("resource|row|item"))
        if parent:
            m = re.search(r"\b(20\d{2}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]+\s+20\d{2})\b", parent.get_text(" "))
            if m:
                release_date = m.group(1)
        items.append({
            "cat_id": cat_id,
            "url": href,
            "filename": safe_name,
            "release_date": release_date,
        })
    return items


def scrape_dmo_domestic_debt() -> list[dict]:
    """Scrape all quarterly States & FCT Domestic Debt PDFs (2019–2026) from DMO."""
    items = []
    seen = set()
    for start in [0, 20, 40, 60]:
        url = f"https://www.dmo.gov.ng/debt-profile/sub-national-debts?limit=20&limitstart={start}"
        html = fetch_html(url)
        for m in re.finditer(r'href="(/\d+-[^"]*/file)"', html, re.I):
            href = m.group(1)
            if href in seen:
                continue
            seen.add(href)
            if not (re.search(r"domestic-debt", href, re.I) and re.search(r"(state|fct)", href, re.I)):
                continue
            # Keep 2019–2026 quarterly files (skip duplicate 3412 sept 2020 since 3413-1 is the updated file, keep both if distinct? Actually check year)
            ym = re.search(r"(20\d{2})", href)
            if not ym:
                continue
            yr = int(ym.group(1))
            if yr < 2019:
                continue
            # Skip older duplicate 3412 if 3413 already seen
            if href.startswith("/3412-"):
                continue
            slug = href.strip("/").replace("/file", "")
            items.append({
                "url": f"https://www.dmo.gov.ng{href}",
                "filename": f"{slug}.pdf",
                "release_date": "",
            })
    return items


def main():
    manifest_rows = []

    print("=== 1. Scraping NBS Catalogs (156 FAAC, 170 IGR, 182 Population) ===")
    nbs_plan = [
        (156, RAW_DIR / "nbs_faac"),
        (170, RAW_DIR / "nbs_igr"),
        (182, RAW_DIR / "nbs_population"),
    ]
    for cat_id, subdir in nbs_plan:
        items = scrape_nbs_catalog(cat_id)
        print(f"Catalog {cat_id}: found {len(items)} files")
        for it in items:
            dest = subdir / it["filename"]
            print(f"  Downloading {it['filename']} ...")
            lm = curl_download(
                it["url"],
                dest,
                extra_args=["--ciphers", "DEFAULT@SECLEVEL=1"],
                retries=5,
                timeout=180,
            )
            rel_path = dest.relative_to(RAW_DIR).as_posix()
            manifest_rows.append({
                "file": rel_path,
                "source_url": it["url"],
                "release_date": it["release_date"] or lm,
                "sha256": sha256_file(dest),
            })

    print("\n=== 2. Scraping DMO Sub-National Domestic Debt (2019–2026) ===")
    dmo_items = scrape_dmo_domestic_debt()
    print(f"DMO: found {len(dmo_items)} quarterly domestic debt PDFs (2019–2026)")
    for it in dmo_items:
        dest = RAW_DIR / "dmo" / it["filename"]
        print(f"  Downloading {it['filename']} ...")
        lm = curl_download(
            it["url"],
            dest,
            extra_args=["-e", "https://www.dmo.gov.ng/debt-profile/sub-national-debts"],
            retries=4,
            timeout=90,
        )
        rel_path = dest.relative_to(RAW_DIR).as_posix()
        manifest_rows.append({
            "file": rel_path,
            "source_url": it["url"],
            "release_date": it["release_date"] or lm,
            "sha256": sha256_file(dest),
        })

    # Clean up temporary .hdr files
    for hdr in RAW_DIR.rglob("*.hdr"):
        hdr.unlink(missing_ok=True)

    # Write manifest.csv
    with open(MANIFEST_PATH, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["file", "source_url", "release_date", "sha256"])
        w.writeheader()
        w.writerows(manifest_rows)

    print(f"\nDONE! Recorded {len(manifest_rows)} files in {MANIFEST_PATH}")


if __name__ == "__main__":
    main()
