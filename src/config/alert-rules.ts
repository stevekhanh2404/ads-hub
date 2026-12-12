/** Ngưỡng cảnh báo – sửa tại đây rồi commit/deploy lại. */
export const ALERT_RULES = {
  /** Pacing tháng: chi tiêu MTD so với kế hoạch đã chia theo ngày */
  pacingOver: 1.15,
  pacingUnder: 0.7,
  /** Prepaid: cảnh báo khi số dư đủ chạy ít hơn N ngày (theo chi tiêu TB 7 ngày) */
  balanceDaysLeft: 3,
  /** Spending limit: cảnh báo khi đã dùng >= tỷ lệ này */
  spendCapUsed: 0.9,
  /** Chiến dịch tiêu vượt ngân sách ngày (hôm qua) */
  dailyOverspend: 1.25,
  /** ROAS 3 ngày < mục tiêu x hệ số */
  roasBelowTarget: 0.8,
  /** CPA 3 ngày > CPA 14 ngày trước đó x hệ số */
  cpaSpike: 1.3,
  /** Bỏ qua nhóm có chi tiêu 3 ngày nhỏ hơn mức này (tránh nhiễu) */
  minSpend3d: 1_000_000,
} as const;
