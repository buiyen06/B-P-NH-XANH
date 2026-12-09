import type { BookingRecord, BookingStatus } from "@/types";

const vndFormatter = new Intl.NumberFormat("vi-VN");

/** Format a positive integer amount in VND as e.g. "285.000₫". */
export function formatVnd(amount: number): string {
  return `${vndFormatter.format(amount)}₫`;
}

/** Format a 10-digit Vietnamese phone string for display (e.g. "0912 345 678"). */
export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

/** Format ISO/datetime-local strings concisely for Vietnamese dining UI. */
export function formatBookingTime(value: string): string {
  const normalized = value.trim().replace("T", " ");
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return normalized;
  }
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsed);
}

/** Optimize Unsplash image URLs for faster mobile/desktop delivery without altering SSOT JSON. */
export function buildDishImageSrc(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return "";
  }
  if (trimmed.includes("images.unsplash.com") && !trimmed.includes("?")) {
    return `${trimmed}?auto=format&fit=crop&w=900&q=80`;
  }
  return trimmed;
}

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  new: "Mới",
  confirmed: "Đã xác nhận",
  cancelled: "Đã hủy",
};

/** Escape a CSV cell value safely for Excel. */
function escapeCsvCell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Build an Excel-compatible UTF-8 BOM CSV string from filtered booking rows. */
export function buildBookingsCsv(bookings: BookingRecord[]): string {
  const headers = [
    "Mã đơn",
    "Khách hàng",
    "SĐT",
    "Số khách",
    "Giờ đến",
    "Ghi chú",
    "Trạng thái",
  ];
  const rows = bookings.map((item) => [
    item.booking_code,
    item.customer_name,
    item.phone,
    item.guest_count,
    item.booking_time,
    item.note || "",
    BOOKING_STATUS_LABEL[item.status] ?? item.status,
  ]);
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}
