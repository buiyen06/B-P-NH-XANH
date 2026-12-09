"""Build the single-source-of-truth menu JSON/CSV and quarantine invalid rows."""

from __future__ import annotations

import csv
import json
from pathlib import Path
from typing import Any

from normalizers import (
    clean_text,
    normalize_category,
    normalize_item_code,
    normalize_item_name,
    normalize_phone,
    normalize_price,
    normalize_status,
    normalize_url,
)

RAW_COLUMNS = [
    "item_code",
    "item_name",
    "category",
    "price_raw",
    "branch_phone",
    "status_raw",
    "image_url",
    "description",
]

SSOT_COLUMNS = [
    "item_code",
    "item_name",
    "category",
    "price_vnd",
    "branch_phone",
    "status",
    "image_url",
    "description",
]


def _completeness_score(record: dict[str, Any]) -> tuple[int, int]:
    """Score record completeness, giving extra priority to non-empty descriptions."""
    non_empty = sum(1 for key in SSOT_COLUMNS if str(record.get(key, "")).strip() != "")
    has_description = 1 if str(record.get("description", "")).strip() else 0
    return (non_empty, has_description)


def _validate_and_normalize_row(raw_row: dict[str, str]) -> tuple[dict[str, Any] | None, str | None]:
    """Validate one raw CSV row and return either a clean record or an error_reason."""
    item_code = normalize_item_code(raw_row.get("item_code"))
    if not item_code:
        return None, "missing_item_code"

    item_name = normalize_item_name(raw_row.get("item_name"))
    if not item_name:
        return None, "missing_item_name"

    category = normalize_category(raw_row.get("category"))
    if category is None:
        return None, "invalid_category"

    price_vnd = normalize_price(raw_row.get("price_raw"))
    if price_vnd is None:
        return None, "invalid_price"

    branch_phone = normalize_phone(raw_row.get("branch_phone"))
    if branch_phone is None:
        return None, "invalid_phone"

    status = normalize_status(raw_row.get("status_raw"))
    if status is None:
        return None, "invalid_status"

    image_url = normalize_url(raw_row.get("image_url"))
    description = clean_text(raw_row.get("description"))

    return (
        {
            "item_code": item_code,
            "item_name": item_name,
            "category": category,
            "price_vnd": price_vnd,
            "branch_phone": branch_phone,
            "status": status,
            "image_url": image_url,
            "description": description,
        },
        None,
    )


def deduplicate_records(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Keep a single record per item_code, preferring the most complete entry."""
    by_code: dict[str, dict[str, Any]] = {}
    order: list[str] = []

    for record in records:
        code = record["item_code"]
        if code not in by_code:
            by_code[code] = record
            order.append(code)
            continue

        if _completeness_score(record) > _completeness_score(by_code[code]):
            by_code[code] = record

    return [by_code[code] for code in order]


def run_pipeline(data_dir: Path | None = None) -> tuple[list[dict[str, Any]], list[dict[str, str]]]:
    """Read raw_menu_leads.csv and emit menu_ssot.json, clean_menu.csv, rejected_rows.csv."""
    base_dir = data_dir or Path(__file__).resolve().parent
    raw_path = base_dir / "raw_menu_leads.csv"
    ssot_json_path = base_dir / "menu_ssot.json"
    clean_csv_path = base_dir / "clean_menu.csv"
    rejected_csv_path = base_dir / "rejected_rows.csv"

    valid_records: list[dict[str, Any]] = []
    rejected_rows: list[dict[str, str]] = []

    with raw_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            cleaned, error_reason = _validate_and_normalize_row(row)
            if error_reason is not None or cleaned is None:
                rejected = {col: (row.get(col) or "") for col in RAW_COLUMNS}
                rejected["error_reason"] = error_reason or "unknown_error"
                rejected_rows.append(rejected)
            else:
                valid_records.append(cleaned)

    clean_records = deduplicate_records(valid_records)

    with ssot_json_path.open("w", encoding="utf-8") as handle:
        json.dump(clean_records, handle, ensure_ascii=False, indent=2)
        handle.write("\n")

    with clean_csv_path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=SSOT_COLUMNS)
        writer.writeheader()
        writer.writerows(clean_records)

    with rejected_csv_path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=[*RAW_COLUMNS, "error_reason"])
        writer.writeheader()
        writer.writerows(rejected_rows)

    return clean_records, rejected_rows


if __name__ == "__main__":
    cleaned_items, rejected_items = run_pipeline()
    print(f"SSOT generated: {len(cleaned_items)} clean items, {len(rejected_items)} rejected rows.")
