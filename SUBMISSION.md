# Nộp bài Phase 2 — AI Data, Web & QA Ops

## 1. Thông tin sản phẩm
- **GitHub Repo (Public):** https://github.com/buiyen06/B-P-NH-XANH
- **Web Live (Vercel):** https://b-p-nh-xanh.vercel.app
- **Trang Admin:** https://b-p-nh-xanh.vercel.app/admin
- **Mã PIN test Sandbox (`/admin`):** <điền mã PIN dùng riêng cho bản lab để hệ thống chấm tự động>
- **Ảnh chụp Supabase:** `docs/supabase_proof.png`

## 2. Trả lời ngắn 5 câu hỏi hiểu bản chất (bằng lời của mình, mỗi câu 2–4 dòng)
1. **SSOT & Python:** Tại sao cần tách `menu_ssot.json` thay vì viết cứng dữ liệu trong UI? Hàm/đoạn nào trong code của bạn đang xử lý khử trùng?
   Tách `menu_ssot.json` giúp quản lý dữ liệu tập trung, dễ cập nhật và tránh sai lệch. Hàm `deduplicate_records()` trong `build_ssot.py` loại bỏ món trùng mã và ưu tiên bản ghi đầy đủ hơn.
2. **Kiến trúc Web:** Mô tả luồng đi từ lúc bấm nút "Chọn món đặt bàn" trên `MenuCard` đến khi `BookingModal` mở ra với tên món được điền sẵn.
   `MenuCard` gọi `onSelectDish(item)`. Hàm `openDishBooking()` lưu tên món vào `selectedDishName`, mở `BookingModal` và truyền tên món qua `initialNote`.
3. **QA Mobile (`390×844`):** Nếu giao diện bị trượt ngang trên iPhone, bạn dùng Chrome `F12` tìm chính xác thẻ HTML gây tràn bằng cách nào?
   Nhấn `F12`, bật chế độ Mobile `390×844`. Vào tab `Elements` kiểm tra chiều rộng, CSS và vị trí của các thẻ HTML để tìm phần tử vượt quá màn hình.
4. **Chống bấm đúp & Thành công giả:** Đoạn code nào đang chặn gửi 2 đơn khi bấm đúp nhanh, và giao diện xử lý thế nào khi mất mạng?
   Trong `BookingModal.tsx`, `submittingRef` chặn gửi trùng và `isSubmitting` khóa nút gửi. Khi mất mạng, khối `catch` báo lỗi và giữ nguyên dữ liệu đã nhập. Chỉ báo thành công khi nhận HTTP `201` cùng dữ liệu đơn hợp lệ.
5. **Bảo mật:** Phân biệt `NEXT_PUBLIC_SUPABASE_ANON_KEY` và `SUPABASE_SERVICE_ROLE_KEY`. Nếu lỡ `git push` file `.env.local` lên GitHub thì 2 việc bắt buộc phải làm ngay là gì?
   `ANON_KEY` là khóa công khai chịu giới hạn RLS, còn `SERVICE_ROLE_KEY` là khóa bí mật có thể vượt qua RLS. Nếu lộ `.env.local`, cần đổi khóa ngay và xóa thông tin bí mật khỏi toàn bộ lịch sử Git.

## 3. Lỗi khó nhất đã gặp & cách tự xử lý (2–3 gạch đầu dòng)
- Gặp lỗi `Error: No organizations found` khi cấp quyền Supabase do tài khoản chưa có Organization; đã tự tạo Organization và Project `bepnhaxanh`, chạy SQL tạo bảng `demo_bookings` kèm bật RLS và cấp quyền cho `service_role`.
- Khi vừa deploy lên Vercel, form đặt bàn báo lỗi kết nối cơ sở dữ liệu và `/api/admin/bookings` trả `401` do chưa thêm 4 biến môi trường trên Vercel; đã cấu hình đủ 4 biến trong *Environment Variables* và Redeploy để Vercel nhận cấu hình thật.
- Kiểm thử Mobile `390×844` phát hiện 3 ảnh cuối thực đơn tải trễ khi cuộn nhanh và 2 component vượt 300 dòng; đã thêm `loading="eager"` cho `MenuCard` và tách nhỏ `BookingSuccessView.tsx`, `AdminBookingsTable.tsx`.
