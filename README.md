# Ads Hub – Quản lý quảng cáo đa kênh (private)

Webapp nội bộ theo dõi **ngân sách, kế hoạch, tài khoản và hiệu quả** quảng cáo Meta (FB/IG), TikTok, Google, Shopee, Zalo.
Next.js 16 (App Router) · Tailwind 4 · Recharts · triển khai trên Vercel.

## Tính năng

| Trang | Nội dung |
|---|---|
| Tổng quan | 6 KPI so với kỳ trước, chi tiêu theo ngày/nền tảng, chi tiêu vs doanh thu, pacing tháng theo tài khoản, top chiến dịch |
| Chiến dịch | Bảng sắp xếp/lọc, so sánh hôm qua với ngân sách ngày, CPA/ROAS so mục tiêu, xuất CSV |
| Tài khoản | Trạng thái, thanh toán, số dư prepaid (≈ số ngày còn chạy), spending limit |
| Kế hoạch & Ngân sách | Kế hoạch vs thực chi, dự phóng cuối tháng, chênh lệch, doanh thu vs mục tiêu |
| Pivot | Dòng (2 cấp) × Cột × Chỉ số, % theo dòng/cột/tổng, heatmap, preset, xuất CSV. Tỷ lệ (ROAS, CPA, CTR…) luôn tính lại từ tổng |
| Cảnh báo | 8 quy tắc, gửi thử/gửi ngay qua Telegram & Email, lịch tự động 08:00 giờ VN |
| Nhập dữ liệu | Import CSV hiệu quả theo ngày + kế hoạch tháng (lưu trên trình duyệt) |

Light/Dark mode: nút góc phải trên (mặc định theo hệ điều hành).

## Chạy local

```bash
npm install
cp .env.example .env.local   # điền biến môi trường (để trống APP_PASSWORD thì local không cần đăng nhập)
npm run dev                  # http://localhost:3000
```

## Biến môi trường (Vercel → Project → Settings → Environment Variables)

| Biến | Bắt buộc | Ghi chú |
|---|---|---|
| `APP_PASSWORD` | ✅ | Mật khẩu vào web. Thiếu biến này, bản trên Vercel trả 503 (chặn công khai) |
| `AUTH_SECRET` | ✅ | Chuỗi ngẫu nhiên dài; đổi giá trị = đăng xuất mọi phiên |
| `CRON_SECRET` | ✅ | Vercel tự gửi `Authorization: Bearer` khi chạy lịch |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | cho Telegram | Tạo bot qua @BotFather, nhắn bot 1 tin rồi lấy `chat.id` ở `https://api.telegram.org/bot<TOKEN>/getUpdates` |
| `SMTP_USER`, `SMTP_PASS`, `ALERT_EMAIL_TO` | cho Email | Gmail: bật xác minh 2 bước → tạo **App Password** 16 ký tự làm `SMTP_PASS` |
| `SMTP_HOST`, `SMTP_PORT` | không | Mặc định `smtp.gmail.com:465` |
| `ALERT_INCLUDE_INFO` | không | `1` = gửi cả cảnh báo mức Thông tin |

Lịch gửi: `vercel.json` → `0 1 * * *` (UTC) = 08:00 giờ Việt Nam. Gói Hobby chỉ cho lịch tối đa 1 lần/ngày.

## Ngưỡng cảnh báo

Sửa trong `src/config/alert-rules.ts` rồi push lại.

## Giới hạn hiện tại (đọc trước khi tin số)

1. **Dữ liệu demo**: server đang dùng bộ dữ liệu giả lập (`src/lib/seed.ts`). Số liệu thật vào qua CSV, chỉ nằm trên trình duyệt đã import.
2. **Cảnh báo tự động chạy trên dữ liệu server** → chừng nào chưa nối DB/API, email/Telegram tự động sẽ báo theo dữ liệu demo. Dùng “Gửi thử” để kiểm tra kết nối.
3. **Doanh thu = số nền tảng tự ghi nhận** (attribution riêng từng kênh, chưa trừ hoàn/huỷ). Cộng các kênh có thể đếm trùng đơn.
4. Số dư / spending limit tài khoản chưa tự đồng bộ.

## Lộ trình giai đoạn 2

- Lưu trữ: Postgres (Neon qua Vercel Marketplace) – bảng `accounts`, `campaigns`, `daily_metrics`, `budget_plans`.
- Đồng bộ API hằng ngày: Meta Marketing API (`/insights`), TikTok Business API (`/report/integrated/get`), Google Ads API (GAQL), số dư/spend cap.
- Thay `getDataset()` trong `src/lib/data.ts` bằng truy vấn DB – các trang và cảnh báo không cần sửa.
