import type { AdminFilterStatus } from "@/components/AdminDashboard";
import type { BookingRecord, BookingStatus } from "@/types";

export function computeBookingCounts(
  rows: BookingRecord[]
): Record<AdminFilterStatus, number> {
  const next: Record<AdminFilterStatus, number> = {
    all: rows.length,
    new: 0,
    confirmed: 0,
    cancelled: 0,
  };
  for (const item of rows) {
    next[item.status] += 1;
  }
  return next;
}

export async function fetchAdminBookings(
  pin: string,
  status: AdminFilterStatus = "all"
): Promise<
  | { ok: true; bookings: BookingRecord[] }
  | { ok: false; status: number; error: string }
> {
  const query = status !== "all" ? `?status=${status}` : "";
  const response = await fetch(`/api/admin/bookings${query}`, {
    headers: { "x-admin-pin": pin },
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as {
    bookings?: BookingRecord[];
    error?: string;
  } | null;

  if (response.status === 401) {
    return { ok: false, status: 401, error: "Mã PIN không đúng." };
  }
  if (!response.ok || !payload?.bookings) {
    return {
      ok: false,
      status: response.status,
      error: payload?.error || "Không thể tải dữ liệu đặt bàn.",
    };
  }
  return { ok: true, bookings: payload.bookings };
}

export async function patchAdminBookingStatus(
  pin: string,
  id: number,
  status: BookingStatus
): Promise<
  | { ok: true; booking: BookingRecord }
  | { ok: false; status: number; error: string }
> {
  const response = await fetch("/api/admin/bookings", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-admin-pin": pin,
    },
    body: JSON.stringify({ id, status }),
  });

  const payload = (await response.json().catch(() => null)) as {
    booking?: BookingRecord;
    error?: string;
  } | null;

  if (response.status === 401) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  if (!response.ok || !payload?.booking) {
    return {
      ok: false,
      status: response.status,
      error: payload?.error || "Không thể cập nhật trạng thái đơn.",
    };
  }
  return { ok: true, booking: payload.booking };
}
