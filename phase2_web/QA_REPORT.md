# Báo cáo Kiểm thử QA UI/UX & Bảo mật — Bếp Nhà Xanh (`phase2_web`)

- **Ngày kiểm thử:** 2026-12-09
- **Môi trường kiểm thử:** Next.js `16.5.1` (`npm run build` + `npm run start`), Chrome Headless CDP (`1440×900` Desktop & `390×844` Mobile)
- **Phạm vi:** Trang chủ `/`, Hệ thống thực đơn SSOT (`menu_ssot.json`), `BookingModal`, Trang quản trị `/admin`, API `/api/bookings` & `/api/admin/bookings`

---

## 1. Kết quả Bộ Checklist QA 10 điểm (Phụ lục 3)

| STT | Hạng mục | Mức độ | Kết quả | Chi tiết đo thực tế trên Chrome (F12 / CDP) |
| --- | --- | --- | --- | --- |
| 1 | Tràn khung ngang Mobile (`390×844`) | **P0** | **ĐẠT** | `scrollWidth = 390`, `innerWidth = 390` trên cả `/` và `/admin`; Desktop `1440×900` không tràn (`1425 ≤ 1440`). |
| 2 | Nút bấm bị che khuất | **P0** | **ĐẠT** | Toàn bộ nút CTA `"Đặt bàn ngay"`, `"Chọn món đặt bàn"`, nút lọc danh mục và nút Đóng (`X`) hiển thị trọn vẹn, vùng chạm ≥ 40–48px. |
| 3 | Lỗi Console / Network | **P0** | **ĐẠT** | `0` lỗi JS trong Console; `0` HTTP response `>= 400` khi tải trang và toàn bộ ảnh thực đơn; `GET /favicon.ico` trả `200`. |
| 4 | Chống bấm đúp (`BookingModal`) | **P0** | **ĐẠT** | Khóa nút (`disabled={isSubmitting}`) kết hợp cờ đồng bộ `submittingRef.current`: click 3 lần liên tiếp trong cùng tick JS chỉ phát đi đúng `1` request `POST /api/bookings`. |
| 5 | Chống thành công giả (`Offline`) | **P0** | **ĐẠT** | Bật chế độ Network Offline khi gửi form: hiển thị hộp báo lỗi đỏ `role="alert"`, không hiện mã thành công giả và giữ nguyên toàn bộ 5 trường người dùng đã nhập. |
| 6 | Chữ ô nhập `>= 16px` | **P1** | **ĐẠT** | Kiểm tra `getComputedStyle(el).fontSize` trên ô tìm kiếm (`16px`), toàn bộ 5 ô trong `BookingModal` (`16px`), ô PIN `/admin` (`16px`), và `<select>` trạng thái (`16px`). |
| 7 | Tiếng Việt & SĐT Việt Nam | **P1** | **ĐẠT** | Hiển thị đầy đủ dấu tiếng Việt (`Be Vietnam Pro` + `Playfair Display`), không cắt dấu; chấp nhận `+84 912 345 678` và chặn `091234` với HTTP `400` cùng thông báo tiếng Việt rõ ràng. |
| 8 | Trạng thái trống (Empty State) | **P1** | **ĐẠT** | Tìm `"Món Không Tồn Tại XYZ"` hiển thị thông báo `"Không tìm thấy món phù hợp"` và nút `"Xóa bộ lọc"` khôi phục lại đủ `15` món. |
| 9 | Ảnh & tỷ lệ khung `16:9` | **P1** | **ĐẠT** | Toàn bộ 15 món trong `menu_ssot.json` + ảnh Hero/About tải thành công (`complete: true`, `naturalWidth >= 900`), khung thẻ món giữ đúng tỷ lệ `16:9` (`350×196.88` desktop, `356×200.25` mobile) với `object-cover`. |
| 10 | Đóng/mở `BookingModal` | **P2** | **ĐẠT** | Đóng mượt bằng cả 3 cách: nút `X`, phím `Esc`, click ra nền tối; modal cuộn dọc mượt trong `max-h-[90vh] overflow-y-auto` trên `390×844`. |

---

## 2. Các lỗi & vấn đề đã phát hiện và xử lý trong quá trình làm

| Mức | Vấn đề phát hiện | Nguyên nhân gốc | Cách đã xử lý |
| --- | --- | --- | --- |
| **P1** | `BookingModal.tsx` (360 dòng, sau rút xuống 294 dòng) và `AdminDashboard.tsx` (304 dòng) tiệm cận/vượt ngưỡng 250–300 dòng | Gộp phần hiển thị thành công, biểu mẫu nhập liệu và bảng quản trị trong component cha | Tách thành [BookingSuccessView.tsx](src/components/BookingSuccessView.tsx) (81 dòng), [BookingForm.tsx](src/components/BookingForm.tsx) (196 dòng) và [AdminBookingsTable.tsx](src/components/AdminBookingsTable.tsx) (96 dòng), giúp `BookingModal.tsx` còn 159 dòng và toàn bộ file nguồn ≤ 239 dòng. |
| **P1** | Nút `"Xuất CSV"` trên `/admin` vẫn bấm được khi đang tải bộ lọc mới và phản hồi cũ có thể ghi đè bộ lọc mới hơn | Thiếu `isLoading` trên `disabled` của nút `"Xuất CSV"` và thiếu bộ đếm phiên bản request trong `loadForFilter()` | Khóa `"Xuất CSV"` khi `isLoading \|\| updatingId !== null \|\| bookings.length === 0` trong `AdminDashboard.tsx`, hiển thị `"Đang tải danh sách đơn..."` khi đang tải và thêm `latestRequestIdRef` trong `admin/page.tsx` để bỏ qua phản hồi đến trễ. |
| **P1** | `formatBookingTime()` thay `"T"` bằng khoảng trắng khiến Safari/WebKit trả về `Invalid Date` | JavaScriptCore không chuẩn hóa chuỗi `"YYYY-MM-DD HH:mm"` khi truyền thẳng vào `new Date()` | Phân tách trực tiếp thành phần ngày/giờ cho định dạng `YYYY-MM-DD[T ]HH:mm` kèm kiểm tra lịch hợp lệ, và giữ `"T"` theo chuẩn ISO-8601 cho chuỗi có múi giờ trong [format.ts](src/lib/format.ts). |
| **P1** | `normalize_price("1,250k")` trong `phase2_data/normalizers.py` trả về `1250` thay vì `1250000` | Điều kiện nhóm 3 chữ số sau dấu phẩy chỉ bật khi `multiplier == 1` nên `"1,250k"` rơi xuống nhánh số thập phân | Mở rộng nhóm 3 chữ số dấu phẩy cho `multiplier <= 1_000` (giữ `"1,250 triệu"` ở nhánh thập phân = `1.250.000`) và bổ sung 8 test case trong `test_pipeline.py` (`23/23` test đạt). |
| **P2** | Còn 5 nhãn tiếng Anh phụ trên giao diện (`Navbar`, `Footer`, `layout.tsx`, `AdminLoginCard`, `AdminDashboard`) | Nội dung phụ từ giai đoạn thiết kế khung ban đầu | Việt hóa đồng bộ 100% nhãn giao diện sang tiếng Việt (`"Ẩm thực Việt đương đại"`, `"Vận hành Bếp Nhà Xanh"`, tiêu đề & chân trang), giữ nguyên JSON `{"error": "Unauthorized"}` ở API `/api/admin/bookings`. |
| **P1** | Cảnh báo ESLint `@next/next/no-img-element` ở 3 component ảnh | Dùng thẻ `<img>` thuần thay vì `next/image` | Chuyển sang `<Image fill ... />` kèm `images: { unoptimized: true }` trong `next.config.ts` và giữ cơ chế `onError` fallback: `npm run lint` đạt 0 lỗi, 0 cảnh báo. |
| **P2** | Thanh điều hướng `sticky top-0` có nguy cơ che phần nhãn đầu mục khi cuộn neo `#thuc-don` / `#gioi-thieu` | Thiếu `scroll-margin-top` trên các `<section>` mục tiêu | Thêm `scroll-mt-20` cho `#gioi-thieu` và `#thuc-don` để tiêu đề luôn nằm gọn dưới thanh điều hướng. |
| **P1** | Nguy cơ xung đột peer `eslint-config-next@16` với TypeScript 7 và flat config ESLint 9 | Cài TypeScript quá mới hoặc dùng `FlatCompat` không tương thích exports của Next 16 | Ghim `"typescript": "^5.9.3"` và import trực tiếp `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript`. |

---

## 3. Kiểm tra API Contract & Bảo mật (Cổng 4 cục bộ)

- **`POST /api/bookings` với SĐT sai (`091234`):** Trả về HTTP `400` với JSON `{ "error": "Số điện thoại Việt Nam không hợp lệ..." }`.
- **`GET /api/admin/bookings` không có `x-admin-pin` hoặc sai PIN:** Trả về ngay HTTP `401` `{ "error": "Unauthorized" }`, `0` ký tự dữ liệu khách hàng.
- **`PATCH /api/admin/bookings` với PIN đúng nhưng `status: "hacked"`:** Trả về HTTP `400` từ Server validation.
- **Quét bundle `.next/static`:** `0` file chứa chuỗi `SERVICE_ROLE`, `sb_secret_` hoặc giá trị `ADMIN_PIN`.
- **Kiểm chứng End-to-End với Supabase thật (`demo_bookings`):**
  - Truy vấn trực tiếp bảng `demo_bookings` bằng `NEXT_PUBLIC_SUPABASE_ANON_KEY` trả về `[]` (RLS chặn đọc trái phép từ trình duyệt).
  - Đặt thật 2 đơn qua giao diện trên Chrome `390×844` → API trả `201` kèm mã đơn thật (`BNX-20261209-B32R`, `BNX-20261209-SQUC`).
  - Đăng nhập `/admin` với PIN sai bị chặn (`Mã PIN không đúng.`), đăng nhập PIN đúng hiển thị đủ 7 cột, cập nhật trạng thái sang `confirmed`, tải lại trang (F5) và đăng nhập lại giữ nguyên trạng thái `confirmed` từ Supabase.
  - Đã đẩy mã nguồn lên GitHub Public (`buiyen06/B-P-NH-XANH`), deploy production lên Vercel (`https://b-p-nh-xanh.vercel.app`) và lưu đầy đủ ảnh minh chứng tại `docs/supabase_proof.png` & `docs/admin_proof.png`.
  - Đã kiểm thử lại sau bản vá cuối trên Chrome CDP thật (`localhost` + bản build production): test cả race condition nút `"Xuất CSV"`, phản hồi lệch thứ tự khi chuyển tab lọc `/admin`, format ngày Safari/WebKit, và dọn sạch bản ghi test tạm trên Supabase.
  - **Lưu ý đồng bộ cấu hình ngoài mã nguồn:** cần đảm bảo giá trị `ADMIN_PIN` trên Vercel *Environment Variables* khớp với mã PIN ghi trong `SUBMISSION.md` (tránh dùng chuỗi trùng dữ liệu mẫu trong bundle như `12345678`).
