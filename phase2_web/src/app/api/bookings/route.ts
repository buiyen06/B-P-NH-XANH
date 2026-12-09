import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { validateBookingInput } from "@/lib/validation";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateBookingCode(): string {
  const vnDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .replace(/-/g, "");

  const bytes = crypto.randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `BNX-${vnDate}-${suffix}`;
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không đúng định dạng JSON." },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json(
      { error: "Thiếu dữ liệu đặt bàn." },
      { status: 400 }
    );
  }

  const validation = validateBookingInput(
    rawBody as Record<string, unknown>
  );
  if (!validation.valid || !validation.data) {
    return NextResponse.json(
      { error: validation.error ?? "Thông tin đặt bàn không hợp lệ." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseAdminClient();
    const bookingCode = generateBookingCode();

    const { data, error } = await supabase
      .from("demo_bookings")
      .insert({
        booking_code: bookingCode,
        customer_name: validation.data.customer_name,
        phone: validation.data.phone,
        guest_count: validation.data.guest_count,
        booking_time: validation.data.booking_time,
        note: validation.data.note,
        status: "new",
      })
      .select("*")
      .single();

    if (error || !data) {
      console.error("Supabase insert demo_bookings error:", error?.message);
      return NextResponse.json(
        {
          error:
            "Không thể lưu đơn đặt bàn vào cơ sở dữ liệu. Vui lòng thử lại sau.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        booking_code: data.booking_code,
        booking: data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/bookings server error:", err);
    return NextResponse.json(
      {
        error:
          "Lỗi kết nối máy chủ cơ sở dữ liệu. Vui lòng kiểm tra cấu hình Supabase.",
      },
      { status: 500 }
    );
  }
}
