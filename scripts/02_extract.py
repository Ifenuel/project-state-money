#!/usr/bin/env python3
"""
02_extract.py — Extract all downloaded ZIP archives into raw/extracted/
(preserving original raw ZIP/PDF/XLSX files untouched) and print an inventory
of all extracted Excel workbooks and PDF reports for inspection.
"""

import zipfile
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]  # repository root
RAW_DIR = BASE_DIR / "raw"
EXTRACTED_DIR = RAW_DIR / "extracted"


def extract_all_zips():
    EXTRACTED_DIR.mkdir(parents=True, exist_ok=True)
    zips = sorted(RAW_DIR.rglob("*.zip"))
    print(f"Found {len(zips)} ZIP files to extract:")
    for zpath in zips:
        rel = zpath.relative_to(RAW_DIR)
        target_dir = EXTRACTED_DIR / rel.parent / zpath.stem
        target_dir.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(zpath, "r") as zf:
            names = [n for n in zf.namelist() if not n.startswith("__MACOSX/") and not n.endswith("/")]
            for n in names:
                # Flatten any nested path safely or preserve relative
                out_path = target_dir / Path(n).name
                if not out_path.exists():
                    with zf.open(n) as src, open(out_path, "wb") as dst:
                        dst.write(src.read())
            print(f"  {rel} -> {len(names)} files: {[Path(n).name for n in names]}")

    # Also copy standalone FAAC xlsx/pdf files from raw/nbs_faac into extracted/nbs_faac/standalone
    standalone_dir = EXTRACTED_DIR / "nbs_faac" / "standalone_2024"
    standalone_dir.mkdir(parents=True, exist_ok=True)
    for p in sorted((RAW_DIR / "nbs_faac").iterdir()):
        if p.is_file() and p.suffix.lower() in {".xlsx", ".xls", ".pdf"}:
            dst = standalone_dir / p.name
            if not dst.exists():
                dst.write_bytes(p.read_bytes())
    print("\nExtraction complete.")


if __name__ == "__main__":
    extract_all_zips()
