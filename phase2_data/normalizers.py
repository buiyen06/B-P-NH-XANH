"""Pure normalization helpers for Bếp Nhà Xanh menu data cleaning."""

from __future__ import annotations

import re
from typing import Optional

CATEGORY_MAP: dict[str, str] = {
    "món chính": "Món chính",
    "combo": "Combo",
    "khai vị": "Khai vị",
    "đồ uống": "Đồ uống",
}

AVAILABLE_TOKENS = {"còn", "còn hàng", "available"}
OUT_OF_STOCK_TOKENS = {"hết", "hết hàng", "out_of_stock"}


def clean_text(value: Optional[str]) -> str:
    """Trim outer whitespace and collapse repeated internal spaces."""
    if value is None:
        return ""
    return re.sub(r"\s+", " ", value.strip())


def normalize_item_code(value: Optional[str]) -> str:
    """Normalize an item code by removing all spaces and uppercasing."""
    return re.sub(r"\s+", "", clean_text(value)).upper()


def normalize_item_name(value: Optional[str]) -> str:
    """Clean whitespace and title-case Vietnamese dish names while keeping acronyms."""
    cleaned = clean_text(value)
    if not cleaned:
        return ""

    entire_upper = cleaned.isupper()
    words = cleaned.split(" ")
    normalized_words: list[str] = []
    for word in words:
        if len(word) >= 2 and word.isupper() and not entire_upper:
            normalized_words.append(word)
        else:
            normalized_words.append(word[0].upper() + word[1:].lower())
    return " ".join(normalized_words)


def normalize_category(value: Optional[str]) -> Optional[str]:
    """Map category variants to one of the 4 canonical Vietnamese labels."""
    cleaned = clean_text(value).lower()
    return CATEGORY_MAP.get(cleaned)


def normalize_price(value: Optional[str]) -> Optional[int]:
    """Parse Vietnamese currency expressions into a positive integer in VND."""
    cleaned = clean_text(value).lower()
    if not cleaned:
        return None

    # Strip currency suffixes before checking unit multipliers.
    cleaned = re.sub(r"(vnđ|vnd|đồng|đ)\s*$", "", cleaned).strip()
    if not cleaned:
        return None

    multiplier = 1
    if re.search(r"(triệu|tr)\s*$", cleaned):
        multiplier = 1_000_000
        cleaned = re.sub(r"(triệu|tr)\s*$", "", cleaned).strip()
    elif re.search(r"(nghìn|ngàn|k)\s*$", cleaned):
        multiplier = 1_000
        cleaned = re.sub(r"(nghìn|ngàn|k)\s*$", "", cleaned).strip()

    cleaned = re.sub(r"\s+", "", cleaned)
    if not cleaned or not re.fullmatch(r"[\d.,]+", cleaned) or not re.search(r"\d", cleaned):
        return None

    # Treat exact 3-digit grouping (e.g. 285.000, 1.250, or 1,250k) as thousands separators.
    # For triệu/tr (multiplier=1_000_000), a single comma like "1,250 triệu" stays decimal (1.25 triệu).
    if re.fullmatch(r"\d{1,3}(\.\d{3})+", cleaned):
        numeric_value = int(cleaned.replace(".", "")) * multiplier
    elif re.fullmatch(r"\d{1,3}(,\d{3})+", cleaned) and multiplier <= 1_000:
        numeric_value = int(cleaned.replace(",", "")) * multiplier
    elif re.fullmatch(r"\d+[.,]\d+", cleaned):
        numeric_value = round(float(cleaned.replace(",", ".")) * multiplier)
    elif cleaned.isdigit():
        numeric_value = int(cleaned) * multiplier
    else:
        return None

    return numeric_value if numeric_value > 0 else None


def normalize_phone(value: Optional[str]) -> Optional[str]:
    """Normalize Vietnamese phone numbers to 10 digits starting with 0."""
    cleaned = clean_text(value)
    if not cleaned:
        return None

    compact = re.sub(r"[\s.\-()]+", "", cleaned)
    if compact.startswith("+"):
        compact = compact[1:]
        if not compact.startswith("84"):
            return None
        compact = "0" + compact[2:]
    elif compact.startswith("84"):
        compact = "0" + compact[2:]

    if not re.fullmatch(r"0\d{9}", compact):
        return None
    return compact


def normalize_status(value: Optional[str]) -> Optional[str]:
    """Map raw availability strings to 'available' or 'out_of_stock'."""
    cleaned = clean_text(value).lower()
    if cleaned in AVAILABLE_TOKENS:
        return "available"
    if cleaned in OUT_OF_STOCK_TOKENS:
        return "out_of_stock"
    return None


def normalize_url(value: Optional[str]) -> str:
    """Prepend https:// when protocol is missing; keep empty string if blank."""
    cleaned = clean_text(value)
    if not cleaned:
        return ""
    if not re.match(r"^https?://", cleaned, flags=re.IGNORECASE):
        return f"https://{cleaned}"
    return cleaned
