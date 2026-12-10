import type { BookingFormPayload, BookingStatus } from "@/types";

export type BookingField =
  | "customer_name"
  | "phone"
  | "guest_count"
  | "booking_time"
  | "note";

export type BookingFieldErrors = Partial<Record<BookingField, string>>;

/** Normalize Vietnamese phone variants (+84, 84, dots, dashes, spaces) to 10-digit 0xxxxxxxxx. */
export function normalizePhoneVN(raw: string): string | null {
  const compact = raw.trim().replace(/[\s.\-()]+/g, "");
  if (!compact) {
    return null;
  }

  let normalized = compact;
  if (normalized.startsWith("+")) {
    normalized = normalized.slice(1);
    if (!normalized.startsWith("84")) {
      return null;
    }
    normalized = `0${normalized.slice(2)}`;
  } else if (normalized.startsWith("84")) {
    normalized = `0${normalized.slice(2)}`;
  }

  return /^0\d{9}$/.test(normalized) ? normalized : null;
}

function isValidBookingTime(value: string): boolean {
  if (value.length > 64) {
    return false;
  }
  const match =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)?$/.exec(
      value
    );
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ? Number(match[6]) : 0;

  const utcDate = new Date(
    Date.UTC(year, month - 1, day, hour, minute, second)
  );
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day &&
    utcDate.getUTCHours() === hour &&
    utcDate.getUTCMinutes() === minute &&
    utcDate.getUTCSeconds() === second
  );
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  fieldErrors: BookingFieldErrors;
  data?: BookingFormPayload;
}

/** Validate reservation payload identically on client and server. */
export function validateBookingInput(raw: {
  customer_name?: unknown;
  phone?: unknown;
  guest_count?: unknown;
  booking_time?: unknown;
  note?: unknown;
}): ValidationResult {
  const fieldErrors: BookingFieldErrors = {};

  const customerName =
    typeof raw.customer_name === "string" ? raw.customer_name.trim() : "";
  if (customerName.length < 2) {
    fieldErrors.customer_name = "Họ tên phải có ít nhất 2 ký tự.";
  } else if (customerName.length > 120) {
    fieldErrors.customer_name = "Họ tên tối đa 120 ký tự.";
  }

  const rawPhone = typeof raw.phone === "string" ? raw.phone.trim() : "";
  const normalizedPhone = normalizePhoneVN(rawPhone);
  if (!normalizedPhone) {
    fieldErrors.phone =
      "Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678 hoặc +84 912 345 678).";
  }

  const guestNumber =
    typeof raw.guest_count === "number"
      ? raw.guest_count
      : typeof raw.guest_count === "string" && raw.guest_count.trim() !== ""
        ? Number(raw.guest_count)
        : NaN;
  if (!Number.isInteger(guestNumber) || guestNumber < 1 || guestNumber > 50) {
    fieldErrors.guest_count = "Số lượng khách phải là số nguyên từ 1 đến 50.";
  }

  const bookingTime =
    typeof raw.booking_time === "string" ? raw.booking_time.trim() : "";
  if (!bookingTime) {
    fieldErrors.booking_time = "Vui lòng chọn ngày và giờ đến.";
  } else if (!isValidBookingTime(bookingTime)) {
    fieldErrors.booking_time = "Ngày và giờ đến không hợp lệ.";
  }

  const note = typeof raw.note === "string" ? raw.note.trim().slice(0, 500) : "";

  const firstError =
    fieldErrors.customer_name ||
    fieldErrors.phone ||
    fieldErrors.guest_count ||
    fieldErrors.booking_time;

  if (firstError || !normalizedPhone) {
    return {
      valid: false,
      error: firstError || "Thông tin đặt bàn chưa hợp lệ.",
      fieldErrors,
    };
  }

  return {
    valid: true,
    fieldErrors: {},
    data: {
      customer_name: customerName,
      phone: normalizedPhone,
      guest_count: guestNumber,
      booking_time: bookingTime,
      note,
    },
  };
}

export const ALLOWED_BOOKING_STATUSES: readonly BookingStatus[] = [
  "new",
  "confirmed",
  "cancelled",
] as const;

export function isValidBookingStatus(value: unknown): value is BookingStatus {
  return (
    typeof value === "string" &&
    (ALLOWED_BOOKING_STATUSES as readonly string[]).includes(value)
  );
}
