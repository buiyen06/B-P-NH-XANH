"""Automated pytest checks for the Bếp Nhà Xanh SSOT data pipeline."""

from __future__ import annotations

import csv
import json
import re
from pathlib import Path

import pytest

from build_ssot import SSOT_COLUMNS, deduplicate_records, run_pipeline
from normalizers import (
    clean_text,
    normalize_category,
    normalize_phone,
    normalize_price,
    normalize_status,
    normalize_url,
)

DATA_DIR = Path(__file__).resolve().parent


@pytest.fixture(scope="module")
def pipeline_outputs():
    """Execute the SSOT pipeline and return parsed JSON and rejected CSV rows."""
    run_pipeline(DATA_DIR)
    ssot_items = json.loads((DATA_DIR / "menu_ssot.json").read_text(encoding="utf-8"))
    with (DATA_DIR / "rejected_rows.csv").open("r", encoding="utf-8", newline="") as handle:
        rejected_rows = list(csv.DictReader(handle))
    with (DATA_DIR / "clean_menu.csv").open("r", encoding="utf-8", newline="") as handle:
        clean_csv_rows = list(csv.DictReader(handle))
    return ssot_items, clean_csv_rows, rejected_rows


def test_exact_counts(pipeline_outputs) -> None:
    """Pipeline must emit exactly 15 clean items and 3 specific rejected rows."""
    ssot_items, clean_csv_rows, rejected_rows = pipeline_outputs
    assert len(ssot_items) == 15
    assert len(clean_csv_rows) == 15
    assert len(rejected_rows) == 3

    reasons = {row["item_code"]: row["error_reason"] for row in rejected_rows}
    assert reasons == {
        "MN08": "invalid_price",
        "MN12": "invalid_phone",
        "MN18": "missing_item_name",
    }


def test_no_duplicate_item_codes_and_complete_schema(pipeline_outputs) -> None:
    """All clean items must have unique item_code, exact 8 keys, and prefer complete rows."""
    ssot_items, _, _ = pipeline_outputs
    codes = [item["item_code"] for item in ssot_items]
    assert len(codes) == len(set(codes))

    for item in ssot_items:
        assert list(item.keys()) == SSOT_COLUMNS

    mn01 = next(item for item in ssot_items if item["item_code"] == "MN01")
    assert mn01["description"] == "Nồi lẩu gà ta nấu lá é Phú Yên cho 2-3 người"
    assert mn01["item_name"] == "Lẩu Gà Lá É Đặc Biệt"


def test_all_prices_positive_int(pipeline_outputs) -> None:
    """100% of price_vnd values must be strictly positive integers."""
    ssot_items, _, _ = pipeline_outputs
    for item in ssot_items:
        assert type(item["price_vnd"]) is int
        assert item["price_vnd"] > 0


def test_all_phones_match_vn_10_digits(pipeline_outputs) -> None:
    """100% of branch_phone values must match ^0\\d{9}$."""
    ssot_items, _, _ = pipeline_outputs
    for item in ssot_items:
        assert re.fullmatch(r"0\d{9}", item["branch_phone"])


def test_all_statuses_and_urls_normalized(pipeline_outputs) -> None:
    """100% of status values must be in {available, out_of_stock} with valid https URLs."""
    ssot_items, _, _ = pipeline_outputs
    for item in ssot_items:
        assert item["status"] in {"available", "out_of_stock"}
        assert item["category"] in {"Món chính", "Combo", "Khai vị", "Đồ uống"}
        assert item["image_url"].startswith("https://")


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("1.250k", 1_250_000),
        ("1,250k", 1_250_000),
        ("1,250 nghìn", 1_250_000),
        ("1,5k", 1_500),
        ("1,5 triệu", 1_500_000),
        ("1,250 triệu", 1_250_000),
        ("1,8tr", 1_800_000),
        ("285.000đ", 285_000),
        ("285,000đ", 285_000),
        ("285 000 đ", 285_000),
        ("1,250,000 VNĐ", 1_250_000),
        ("650.000 VNĐ", 650_000),
        ("miễn phí", None),
        ("0đ", None),
        ("0k", None),
        ("-50000", None),
        (".", None),
        (",", None),
        (".đ", None),
        (",k", None),
        ("1.", None),
        ("1..000", None),
        ("abc", None),
        ("", None),
    ],
)
def test_normalize_price_edge_cases(raw: str, expected: int | None) -> None:
    """Verify price normalization edge cases including thousands dots and decimals."""
    assert normalize_price(raw) == expected


def test_other_normalizer_helpers() -> None:
    """Verify pure helper functions for phone, category, status, url, and whitespace."""
    assert clean_text("  lẩu   gà  lá é  ") == "lẩu gà lá é"
    assert normalize_phone("(+84) 987 654 321") == "0987654321"
    assert normalize_phone("84912345678") == "0912345678"
    assert normalize_phone("091234") is None
    assert normalize_category("  Đồ Uống ") == "Đồ uống"
    assert normalize_status("CÒN HÀNG") == "available"
    assert normalize_status("hết") == "out_of_stock"
    assert normalize_url("images.unsplash.com/photo-123") == "https://images.unsplash.com/photo-123"
    assert normalize_url("") == ""


def test_deduplicate_by_normalized_item_name_across_codes() -> None:
    """Items with different item_code but identical normalized item_name must deduplicate."""
    sparse_mn01 = {
        "item_code": "MN01",
        "item_name": "Lẩu Gà Lá É Đặc Biệt",
        "category": "Món chính",
        "price_vnd": 285000,
        "branch_phone": "0912345678",
        "status": "available",
        "image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd",
        "description": "",
    }
    rich_mn99 = {
        "item_code": "MN99",
        "item_name": "  lẩu gà lá é đặc biệt  ",
        "category": "Món chính",
        "price_vnd": 285000,
        "branch_phone": "0912345678",
        "status": "available",
        "image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd",
        "description": "Nồi lẩu gà ta nấu lá é Phú Yên cho 2-3 người",
    }

    deduped = deduplicate_records([sparse_mn01, rich_mn99])
    assert len(deduped) == 1
    assert deduped[0]["item_code"] == "MN99"
    assert deduped[0]["description"] == "Nồi lẩu gà ta nấu lá é Phú Yên cho 2-3 người"
