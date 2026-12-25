/** Ngưỡng cảnh báo trên báo cáo tháng. Sửa tại đây rồi deploy lại. */
export const ALERT_RULES = {
  /** Hạng mục đạt dưới mức này của KPI thì cảnh báo; dưới mức nghiêm trọng thì báo đỏ */
  kpiWarn: 0.95,
  kpiCritical: 0.85,
  /** Chi lệch ngân sách của nhãn hàng quá mức này (hai chiều) */
  budgetDrift: 0.1,
  /** Đơn giá thực tế cao hơn đơn giá kế hoạch */
  costOverPlan: 0.15,
  /** Đơn giá thực tế cao hơn trung bình 3 tháng trước của cùng hạng mục */
  costSpike: 0.2,
  /** Bỏ qua nhãn hàng/hạng mục chi dưới mức này để tránh nhiễu */
  minSpend: 3_000_000,
} as const;
