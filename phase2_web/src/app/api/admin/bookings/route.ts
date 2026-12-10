import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { isValidBookingStatus } from "@/lib/validation";

function isAuthorizedAdmin(request: Request): boolean {
  const expectedPin = process.env.ADMIN_PIN?.trim();
  const providedPin = request.headers.get("x-admin-pin")?.trim();

  if (!expectedPin || !providedPin) {
    return false;
  }

  const expectedBuffer = Buffer.from(expectedPin, "utf8");
  const providedBuffer = Buffer.from(providedPin, "utf8");
  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}

export async function GET(request: Request) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status")?.trim();

  if (
    statusFilter &&
    statusFilter !== "all" &&
    !isValidBookingStatus(statusFilter)
  ) {
    return NextResponse.json(
      { error: "Trạng thái lọc không hợp lệ." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseAdminClient();
    let query = supabase
      .from("demo_bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error) {
      console.error("Supabase GET /api/admin/bookings error:", error.message);
      return NextResponse.json(
        { error: "Không thể tải danh sách đơn đặt bàn." },
        { status: 500 }
      );
    }

    return NextResponse.json({ bookings: data ?? [] }, { status: 200 });
  } catch (err) {
    console.error("GET /api/admin/bookings server error:", err);
    return NextResponse.json(
      { error: "Lỗi kết nối máy chủ cơ sở dữ liệu." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu yêu cầu không đúng định dạng JSON." },
      { status: 400 }
    );
  }

  const bookingId =
    typeof body.id === "number"
      ? body.id
      : typeof body.id === "string" && /^\d+$/.test(body.id.trim())
        ? Number(body.id.trim())
        : NaN;
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return NextResponse.json(
      { error: "Mã định danh đơn đặt bàn (id) không hợp lệ." },
      { status: 400 }
    );
  }

  if (!isValidBookingStatus(body.status)) {
    return NextResponse.json(
      {
        error:
          "Trạng thái cập nhật không hợp lệ. Chỉ chấp nhận: new, confirmed, cancelled.",
      },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("demo_bookings")
      .update({ status: body.status })
      .eq("id", bookingId)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Supabase PATCH /api/admin/bookings error:", error.message);
      return NextResponse.json(
        { error: "Không thể cập nhật trạng thái đơn đặt bàn." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Không tìm thấy đơn đặt bàn tương ứng." },
        { status: 404 }
      );
    }

    return NextResponse.json({ booking: data }, { status: 200 });
  } catch (err) {
    console.error("PATCH /api/admin/bookings server error:", err);
    return NextResponse.json(
      { error: "Lỗi kết nối máy chủ cơ sở dữ liệu." },
      { status: 500 }
    );
  }
}
