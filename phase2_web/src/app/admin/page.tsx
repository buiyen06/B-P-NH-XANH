"use client";

import { useCallback, useRef, useState } from "react";
import {
  AdminDashboard,
  type AdminFilterStatus,
} from "@/components/AdminDashboard";
import { AdminLoginCard } from "@/components/AdminLoginCard";
import type { BookingRecord, BookingStatus } from "@/types";

export default function AdminPage() {
  const [adminPin, setAdminPin] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [counts, setCounts] = useState<Record<AdminFilterStatus, number>>({
    all: 0,
    new: 0,
    confirmed: 0,
    cancelled: 0,
  });
  const [activeFilter, setActiveFilter] = useState<AdminFilterStatus>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const latestRequestIdRef = useRef(0);

  const computeCounts = useCallback((rows: BookingRecord[]) => {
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
  }, []);

  const fetchBookings = useCallback(
    async (pin: string, status: AdminFilterStatus = "all") => {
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
        return { ok: false as const, status: 401, error: "Mã PIN không đúng." };
      }
      if (!response.ok || !payload?.bookings) {
        return {
          ok: false as const,
          status: response.status,
          error: payload?.error || "Không thể tải dữ liệu đặt bàn.",
        };
      }
      return { ok: true as const, bookings: payload.bookings };
    },
    []
  );

  const loadForFilter = useCallback(
    async (pin: string, targetFilter: AdminFilterStatus) => {
      const requestId = ++latestRequestIdRef.current;
      setIsLoading(true);
      setDashboardError(null);
      try {
        const [filteredResult, allResult] = await Promise.all([
          fetchBookings(pin, targetFilter),
          targetFilter === "all"
            ? Promise.resolve(null)
            : fetchBookings(pin, "all"),
        ]);

        if (requestId !== latestRequestIdRef.current) {
          return false;
        }

        if (!filteredResult.ok) {
          if (filteredResult.status === 401) {
            setAdminPin(null);
            setAuthError("Phiên đăng nhập không hợp lệ, vui lòng nhập lại PIN.");
          } else {
            setDashboardError(filteredResult.error);
          }
          return false;
        }

        setBookings(filteredResult.bookings);
        const countSource =
          allResult && allResult.ok
            ? allResult.bookings
            : targetFilter === "all"
              ? filteredResult.bookings
              : null;
        if (countSource) {
          setCounts(computeCounts(countSource));
        }
        return true;
      } catch {
        if (requestId !== latestRequestIdRef.current) {
          return false;
        }
        setDashboardError("Mất kết nối máy chủ khi tải dữ liệu.");
        return false;
      } finally {
        if (requestId === latestRequestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [computeCounts, fetchBookings]
  );

  const handleAuthenticate = async (pin: string): Promise<boolean> => {
    setAuthError(null);
    latestRequestIdRef.current += 1;
    try {
      const result = await fetchBookings(pin, "all");
      if (!result.ok) {
        setAuthError(result.error);
        return false;
      }
      setAdminPin(pin);
      setActiveFilter("all");
      setBookings(result.bookings);
      setCounts(computeCounts(result.bookings));
      setDashboardError(null);
      return true;
    } catch {
      setAuthError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
      return false;
    }
  };

  const handleFilterChange = (nextFilter: AdminFilterStatus) => {
    setActiveFilter(nextFilter);
    if (adminPin) {
      void loadForFilter(adminPin, nextFilter);
    }
  };

  const handleRefresh = async () => {
    if (adminPin) {
      await loadForFilter(adminPin, activeFilter);
    }
  };

  const handleStatusUpdate = async (id: number, nextStatus: BookingStatus) => {
    if (!adminPin) return;
    setUpdatingId(id);
    setDashboardError(null);
    try {
      const response = await fetch("/api/admin/bookings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": adminPin,
        },
        body: JSON.stringify({ id, status: nextStatus }),
      });

      const payload = (await response.json().catch(() => null)) as {
        booking?: BookingRecord;
        error?: string;
      } | null;

      if (response.status === 401) {
        latestRequestIdRef.current += 1;
        setAdminPin(null);
        setAuthError("Phiên đăng nhập không hợp lệ, vui lòng nhập lại PIN.");
        return;
      }

      if (!response.ok || !payload?.booking) {
        setDashboardError(
          payload?.error || "Không thể cập nhật trạng thái đơn."
        );
        return;
      }

      await loadForFilter(adminPin, activeFilter);
    } catch {
      setDashboardError("Mất kết nối khi cập nhật trạng thái vào Supabase.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLogout = () => {
    latestRequestIdRef.current += 1;
    setIsLoading(false);
    setAdminPin(null);
    setBookings([]);
    setCounts({ all: 0, new: 0, confirmed: 0, cancelled: 0 });
    setAuthError(null);
    setDashboardError(null);
  };

  if (!adminPin) {
    return (
      <AdminLoginCard
        onAuthenticated={handleAuthenticate}
        authError={authError}
      />
    );
  }

  return (
    <AdminDashboard
      bookings={bookings}
      allCounts={counts}
      activeFilter={activeFilter}
      onFilterChange={handleFilterChange}
      onStatusUpdate={handleStatusUpdate}
      onRefresh={handleRefresh}
      onLogout={handleLogout}
      isLoading={isLoading}
      updatingId={updatingId}
      errorMessage={dashboardError}
    />
  );
}
