# Bếp Nhà Xanh — Modern Vietnamese Dining & Reservation

Hệ thống Thực đơn chuẩn (SSOT), Đặt bàn trực tuyến & Trang quản trị đơn đặt bàn theo quy trình khép kín **Python Data Cleaning → Next.js App Router → Supabase PostgreSQL (RLS) → Vercel**.

## Link triển khai

- **GitHub Repo (Public):** https://github.com/buiyen06/B-P-NH-XANH
- **Web Live (Vercel):** https://b-p-nh-xanh.vercel.app
- **Trang Quản trị (`/admin`):** https://b-p-nh-xanh.vercel.app/admin

## Kiến trúc & Luồng dữ liệu

```text
phase2_data/raw_menu_leads.csv (20 dòng thô)
   │  normalizers.py + build_ssot.py + pytest
   ▼
phase2_data/menu_ssot.json (15 món sạch) + rejected_rows.csv (3 dòng lỗi)
   │  đồng bộ sang phase2_web/src/data/menu_ssot.json
   ▼
phase2_web/ (Next.js App Router + Tailwind CSS)
   ├── /                     Thực đơn SSOT + Tìm kiếm/Lọc + BookingModal
   ├── POST /api/bookings    Validate Server + Sinh booking_code + Lưu Supabase
   └── /admin + /api/admin/bookings
                             Xác thực header x-admin-pin + Cập nhật + Xuất CSV (UTF-8 BOM)
```

## Cấu trúc thư mục

```text
BEP_NHA_XANH/
├── GEMINI.md
├── .gitignore
├── .env.example
├── README.md
├── SUBMISSION.md
├── docs/
│   ├── admin_proof.png
│   └── supabase_proof.png
├── phase2_data/
│   ├── raw_menu_leads.csv
│   ├── normalizers.py
│   ├── build_ssot.py
│   ├── test_pipeline.py
│   ├── menu_ssot.json
│   ├── clean_menu.csv
│   └── rejected_rows.csv
└── phase2_web/
    ├── QA_REPORT.md
    └── src/
        ├── app/
        ├── components/
        ├── data/menu_ssot.json
        └── lib/
```

## Hướng dẫn chạy cục bộ

### 1. Pipeline dữ liệu Python (`phase2_data/`)

```bash
cd phase2_data
python build_ssot.py
pytest -v
```

### 2. Khởi tạo cơ sở dữ liệu Supabase

Chạy câu lệnh SQL sau trong **Supabase SQL Editor** để tạo bảng `public.demo_bookings` và bật RLS:

```sql
CREATE TABLE IF NOT EXISTS public.demo_bookings (
  id BIGSERIAL PRIMARY KEY,
  booking_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  guest_count INTEGER NOT NULL CHECK (guest_count BETWEEN 1 AND 50),
  booking_time TEXT NOT NULL,
  note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'cancelled')),
  booking_date_vn DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.demo_bookings ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.demo_bookings TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.demo_bookings_id_seq TO service_role;
```

### 3. Ứng dụng Web Next.js (`phase2_web/`)

Sao chép `.env.example` thành `phase2_web/.env.local` và điền các biến môi trường thực tế (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PIN`), sau đó chạy:

```bash
cd phase2_web
npm install
npm run dev
```
