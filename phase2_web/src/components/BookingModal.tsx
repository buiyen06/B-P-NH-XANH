"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, CalendarCheck, Loader2, X } from "lucide-react";
import {
  validateBookingInput,
  type BookingFieldErrors,
} from "@/lib/validation";
import type { BookingRecord } from "@/types";
import { BookingSuccessView } from "./BookingSuccessView";

interface BookingModalProps {
  initialNote: string;
  onClose: () => void;
}

export function BookingModal({ initialNote, onClose }: BookingModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [guestCount, setGuestCount] = useState("2");
  const [bookingTime, setBookingTime] = useState("");
  const [note, setNote] = useState(initialNote);

  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(
    null
  );

  // Synchronous lock prevents duplicate requests when user clicks rapidly in one tick.
  const submittingRef = useRef(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    setSubmitError(null);
    const validation = validateBookingInput({
      customer_name: customerName,
      phone,
      guest_count: guestCount,
      booking_time: bookingTime,
      note,
    });

    if (!validation.valid || !validation.data) {
      setFieldErrors(validation.fieldErrors);
      setSubmitError(validation.error ?? "Vui lòng kiểm tra lại thông tin.");
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const payload = (await response.json().catch(() => null)) as {
        booking_code?: string;
        booking?: BookingRecord;
        error?: string;
      } | null;

      if (response.status === 201 && payload?.booking_code && payload?.booking) {
        setConfirmedBooking(payload.booking);
        return;
      }

      setSubmitError(
        payload?.error ||
          "Không thể ghi nhận đặt bàn lúc này. Vui lòng thử lại sau."
      );
    } catch {
      setSubmitError(
        "Mất kết nối mạng hoặc máy chủ không phản hồi. Thông tin của bạn vẫn được giữ nguyên, vui lòng thử lại."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102B1E]/65 p-4 backdrop-blur-xs"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E3DDD0] bg-[#FAF8F2] p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp thoại đặt bàn"
          className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#E3DDD0] bg-white text-[#17271E] transition-colors hover:border-[#173D2B] hover:bg-[#F3EFE4]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="pr-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#879B70]">
            Đặt bàn trực tuyến
          </p>
          <h2
            id="booking-modal-title"
            className="mt-1 font-serif text-2xl font-semibold text-[#173D2B]"
          >
            Giữ chỗ tại Bếp Nhà Xanh
          </h2>
        </div>

        {confirmedBooking ? (
          <BookingSuccessView booking={confirmedBooking} onClose={onClose} />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-900"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="booking-customer-name"
                className="mb-1.5 block text-sm font-medium text-[#17271E]"
              >
                Họ và tên <span className="text-red-700">*</span>
              </label>
              <input
                id="booking-customer-name"
                name="customer_name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nguyễn Minh Anh"
                className="min-h-[46px] w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-base text-[#17271E] placeholder:text-[#8A948D] focus:border-[#173D2B] focus:outline-none"
              />
              {fieldErrors.customer_name && (
                <p className="mt-1 text-xs text-red-700">
                  {fieldErrors.customer_name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="booking-phone"
                  className="mb-1.5 block text-sm font-medium text-[#17271E]"
                >
                  Số điện thoại <span className="text-red-700">*</span>
                </label>
                <input
                  id="booking-phone"
                  name="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912 345 678"
                  className="min-h-[46px] w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-base text-[#17271E] placeholder:text-[#8A948D] focus:border-[#173D2B] focus:outline-none"
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-700">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-guest-count"
                  className="mb-1.5 block text-sm font-medium text-[#17271E]"
                >
                  Số lượng khách <span className="text-red-700">*</span>
                </label>
                <input
                  id="booking-guest-count"
                  name="guest_count"
                  type="number"
                  min={1}
                  max={50}
                  step={1}
                  required
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-base text-[#17271E] focus:border-[#173D2B] focus:outline-none"
                />
                {fieldErrors.guest_count && (
                  <p className="mt-1 text-xs text-red-700">
                    {fieldErrors.guest_count}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-time"
                className="mb-1.5 block text-sm font-medium text-[#17271E]"
              >
                Ngày và giờ đến <span className="text-red-700">*</span>
              </label>
              <input
                id="booking-time"
                name="booking_time"
                type="datetime-local"
                required
                value={bookingTime}
                onChange={(e) => setBookingTime(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-base text-[#17271E] focus:border-[#173D2B] focus:outline-none"
              />
              {fieldErrors.booking_time && (
                <p className="mt-1 text-xs text-red-700">
                  {fieldErrors.booking_time}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-note"
                className="mb-1.5 block text-sm font-medium text-[#17271E]"
              >
                Ghi chú (tùy chọn)
              </label>
              <textarea
                id="booking-note"
                name="note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Món muốn chuẩn bị trước, khu vực bàn yên tĩnh..."
                className="w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-base text-[#17271E] placeholder:text-[#8A948D] focus:border-[#173D2B] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#173D2B] px-5 py-3 text-base font-medium text-[#FAF8F2] transition-colors hover:bg-[#102B1E] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <CalendarCheck
                    className="h-4 w-4 text-[#C5A572]"
                    aria-hidden="true"
                  />
                  <span>Xác nhận đặt bàn</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
