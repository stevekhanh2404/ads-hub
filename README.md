# Ads Hub – KPI Digital 2024–2026

Webapp nội bộ đọc bộ báo cáo KPI Digital hằng tháng: ngân sách, thực chi, KPI, đơn giá, chiến dịch, đơn hàng, website.
Next.js 16 (App Router) · Tailwind 4 · Recharts · Vercel.

## Số liệu

- Repo này public nên số liệu chỉ có ở dạng mã hoá: `secure/data.enc` (AES-256-GCM). Chìa khoá là biến môi trường `DATA_KEY` trên Vercel, không nằm trong repo. Mất khoá thì không mở lại được file.
- `data/` (số đã giải mã) và `etl/` (script đọc Excel, có số thật) đã chặn trong `.gitignore`. Mở ra bằng `DATA_KEY=... node scripts/data-pack.mjs unpack`, đóng lại bằng `pack`.
- Số chỉ được gửi về trình duyệt sau khi đăng nhập. `src/proxy.ts` chặn ở ngoài, `src/lib/session.ts` kiểm tra lại trước khi đọc file. Không nạp số liệu trong `src/app/layout.tsx` vì layout đó bọc cả trang đăng nhập.
- Tên và số điện thoại khách trong sheet đơn hàng không được trích ra, chỉ có số đếm và tổng tiền.

## Thêm tháng mới

Chạy `unpack` trước để có `etl/`. Các script chạy theo thứ tự, thư mục làm việc chứa `raw/<năm>/Tháng <n>/...xlsx`:

1. `dump.py raw pkl` đọc Excel, rồi chép file cuối của từng năm thành `K24`, `K25`, `K26`.
2. `etl.py` trích và kiểm tra, ra `out.json`. Đọc kỹ phần log.
3. `build.py out.json data` và `quality.py out.json data` tạo file cho app.
4. `xlsx.py data tong-hop.xlsx` tạo file Excel tổng hợp.
5. `node scripts/data-pack.mjs pack` rồi commit `secure/data.enc`.

Khi thêm T12/2026: bỏ dòng loại tháng 12 trong `files.py`, trỏ `K26` sang file T12, và sửa mốc `<=11` trong `xlsx.py`.

## Biến môi trường

`APP_PASSWORD`, `AUTH_SECRET`, `CRON_SECRET`, `DATA_KEY` bắt buộc. `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `SMTP_USER`, `SMTP_PASS`, `ALERT_EMAIL_TO` cho cảnh báo.
Cảnh báo tự động gửi 08:00 ngày 5 hằng tháng (`vercel.json`), ngưỡng ở `src/config/alert-rules.ts`.

## Chọn kỳ và so sánh

- Bấm một năm, quý hoặc tháng để chỉ xem kỳ đó, bấm lại để bỏ chọn, giữ Ctrl/Cmd để chọn thêm. Mọi thẻ số, biểu đồ và bảng cùng đổi.
- Nút **So sánh**: cùng kỳ năm trước, kỳ liền trước hoặc tự chọn kỳ. Trang **So sánh nhiều kỳ** đặt 2 đến 6 năm, quý, tháng cạnh nhau.
- So theo ngày chỉ có cho TikTok Shop vì báo cáo KPI ghi quảng cáo theo tháng.
- Logic chọn kỳ nằm ở `src/lib/period.ts`.
