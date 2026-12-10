"use client";

import {
  BOOKING_STATUS_LABEL,
  formatBookingTime,
  formatPhoneDisplay,
} from "@/lib/format";
import type { BookingRecord, BookingStatus } from "@/types";

interface AdminBookingsTableProps {
  bookings: BookingRecord[];
  updatingIds: number[];
  onStatusUpdate: (id: number, nextStatus: BookingStatus) => Promise<void>;
}

const STATUS_BADGE_STYLES: Record<BookingStatus, string> = {
  new: "border-amber-300 bg-amber-50 text-amber-900",
  confirmed: "border-emerald-300 bg-emerald-50 text-emerald-900",
  cancelled: "border-slate-300 bg-slate-100 text-slate-700",
};

export function AdminBookingsTable({
  bookings,
  updatingIds,
  onStatusUpdate,
}: AdminBookingsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#EFEAE0] bg-[#FAF8F2] text-xs font-semibold uppercase tracking-wider text-[#526258] whitespace-nowrap">
            <th className="px-4 py-3.5">Mã đơn</th>
            <th className="px-4 py-3.5">Khách hàng</th>
            <th className="px-4 py-3.5">SĐT</th>
            <th className="px-4 py-3.5">Số khách</th>
            <th className="px-4 py-3.5">Giờ đến</th>
            <th className="px-4 py-3.5">Ghi chú</th>
            <th className="px-4 py-3.5">Trạng thái</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EFEAE0]">
          {bookings.map((booking) => (
            <tr
              key={booking.id}
              className="transition-colors hover:bg-[#FAF8F2]/60"
            >
              <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-[#173D2B]">
                {booking.booking_code}
              </td>
              <td className="px-4 py-3.5 font-medium text-[#17271E]">
                {booking.customer_name}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[#526258]">
                {formatPhoneDisplay(booking.phone)}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[#17271E]">
                {booking.guest_count} khách
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[#526258]">
                {formatBookingTime(booking.booking_time)}
              </td>
              <td className="max-w-[220px] px-4 py-3.5 text-[#526258]">
                <span className="line-clamp-2">{booking.note || "—"}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[booking.status]}`}
                  >
                    {BOOKING_STATUS_LABEL[booking.status]}
                  </span>
                  <select
                    aria-label={`Đổi trạng thái đơn ${booking.booking_code}`}
                    value={booking.status}
                    disabled={updatingIds.includes(booking.id)}
                    onChange={(event) =>
                      void onStatusUpdate(
                        booking.id,
                        event.target.value as BookingStatus
                      )
                    }
                    className="min-h-[40px] cursor-pointer rounded-lg border border-[#D8D0C1] bg-white px-2.5 py-1 text-base text-[#17271E] focus:border-[#173D2B] focus:outline-none disabled:opacity-60"
                  >
                    <option value="new">Mới</option>
                    <option value="confirmed">Đã xác nhận</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
