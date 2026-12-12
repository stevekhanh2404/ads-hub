import { ALERT_RULES as R } from "@/config/alert-rules";
import type { Dataset } from "./types";
import { platformLabel } from "./types";
import { addDays, daysInMonth, monthOf } from "./dates";
import { addSums, emptySums, metricValue, type Sums } from "./metrics";
import { fmtPct, fmtVND, fmtX } from "./format";

export type Severity = "critical" | "warning" | "info";
export interface Alert {
  id: string;
  severity: Severity;
  rule: string;
  platform: string;
  target: string;
  message: string;
  value?: string;
}

function sumRange(ds: Dataset, filter: (campaignId: string) => boolean, from: string, to: string): Sums {
  const s = emptySums();
  for (const r of ds.rows) if (r.date >= from && r.date <= to && filter(r.campaignId)) addSums(s, r);
  return s;
}

export function evaluateAlerts(ds: Dataset): Alert[] {
  const out: Alert[] = [];
  const y = addDays(ds.today, -1);
  const d3 = addDays(ds.today, -3);
  const month = monthOf(y);
  const dayOfMonth = Number(y.slice(8, 10));
  const elapsed = dayOfMonth / daysInMonth(month);
  const campOf = new Map(ds.campaigns.map((c) => [c.id, c]));

  for (const a of ds.accounts) {
    const inAcc = (id: string) => campOf.get(id)?.accountId === a.id;
    const p = platformLabel(a.platform);
    if (a.status !== "active") {
      out.push({ id: `status-${a.id}`, severity: "critical", rule: "Trạng thái tài khoản", platform: p, target: a.name, message: `Tài khoản đang ở trạng thái "${a.status}". ${a.note ?? ""}`.trim() });
    }
    // Pacing tháng
    const plan = ds.plans.find((x) => x.accountId === a.id && x.month === month);
    if (plan && plan.planned > 0) {
      const mtd = sumRange(ds, inAcc, `${month}-01`, y).spend;
      const pace = mtd / (plan.planned * elapsed);
      if (pace > R.pacingOver)
        out.push({ id: `pace-over-${a.id}`, severity: "warning", rule: "Pacing vượt kế hoạch", platform: p, target: a.name, value: fmtPct(pace, 0), message: `Đã tiêu ${fmtVND(mtd, true)} / KH tháng ${fmtVND(plan.planned, true)} – nhanh hơn kế hoạch ${fmtPct(pace - 1, 0)}. Dự phóng cuối tháng ≈ ${fmtVND(mtd / elapsed, true)}.` });
      else if (pace < R.pacingUnder)
        out.push({ id: `pace-under-${a.id}`, severity: "info", rule: "Pacing chậm", platform: p, target: a.name, value: fmtPct(pace, 0), message: `Mới tiêu ${fmtVND(mtd, true)}, chậm ${fmtPct(1 - pace, 0)} so với kế hoạch đã chia theo ngày.` });
    }
    // Số dư prepaid
    if (a.billing === "prepaid" && a.balance !== null) {
      const avg7 = sumRange(ds, inAcc, addDays(ds.today, -7), y).spend / 7;
      if (avg7 > 0) {
        const daysLeft = a.balance / avg7;
        if (daysLeft < R.balanceDaysLeft)
          out.push({ id: `bal-${a.id}`, severity: daysLeft < 1 ? "critical" : "warning", rule: "Sắp hết số dư", platform: p, target: a.name, value: `${daysLeft.toFixed(1)} ngày`, message: `Số dư ${fmtVND(a.balance, true)} chỉ đủ ≈ ${daysLeft.toFixed(1)} ngày (TB 7 ngày ${fmtVND(avg7, true)}/ngày). Cần nạp thêm.` });
      }
    }
    // Spending limit
    if (a.spendCap) {
      const used = a.spentAgainstCap / a.spendCap;
      if (used >= R.spendCapUsed)
        out.push({ id: `cap-${a.id}`, severity: used >= 0.98 ? "critical" : "warning", rule: "Sắp chạm giới hạn chi tiêu", platform: p, target: a.name, value: fmtPct(used, 0), message: `Đã dùng ${fmtVND(a.spentAgainstCap, true)} / ${fmtVND(a.spendCap, true)} spending limit. Quảng cáo sẽ dừng khi chạm 100%.` });
    }
  }

  for (const c of ds.campaigns) {
    if (c.status !== "active") continue;
    const p = platformLabel(c.platform);
    const yd = sumRange(ds, (id) => id === c.id, y, y);
    if (yd.spend === 0) {
      out.push({ id: `stop-${c.id}`, severity: "critical", rule: "Ngừng phân phối", platform: p, target: c.name, message: `Chiến dịch đang Active nhưng hôm qua (${y}) chi tiêu 0đ. Kiểm tra duyệt quảng cáo, thanh toán, lịch chạy.` });
      continue;
    }
    if (yd.spend > c.dailyBudget * R.dailyOverspend)
      out.push({ id: `over-${c.id}`, severity: "warning", rule: "Vượt ngân sách ngày", platform: p, target: c.name, value: fmtPct(yd.spend / c.dailyBudget, 0), message: `Hôm qua tiêu ${fmtVND(yd.spend, true)} so với ngân sách ngày ${fmtVND(c.dailyBudget, true)}.` });
    const s3 = sumRange(ds, (id) => id === c.id, d3, y);
    if (s3.spend < R.minSpend3d) continue;
    const roas3 = metricValue(s3, "roas");
    if (c.roasTarget && roas3 < c.roasTarget * R.roasBelowTarget)
      out.push({ id: `roas-${c.id}`, severity: "warning", rule: "ROAS dưới mục tiêu", platform: p, target: c.name, value: fmtX(roas3), message: `ROAS 3 ngày ${fmtX(roas3)} < mục tiêu ${fmtX(c.roasTarget)} (chi ${fmtVND(s3.spend, true)}). Lưu ý: doanh thu nền tảng chưa trừ hoàn/hủy.` });
    const base = sumRange(ds, (id) => id === c.id, addDays(ds.today, -17), addDays(ds.today, -4));
    const cpa3 = metricValue(s3, "cpa");
    const cpa14 = metricValue(base, "cpa");
    if (Number.isFinite(cpa3) && Number.isFinite(cpa14) && cpa3 > cpa14 * R.cpaSpike)
      out.push({ id: `cpa-${c.id}`, severity: "warning", rule: "CPA tăng đột biến", platform: p, target: c.name, value: `+${fmtPct(cpa3 / cpa14 - 1, 0)}`, message: `CPA 3 ngày ${fmtVND(cpa3, true)} so với 14 ngày trước đó ${fmtVND(cpa14, true)}.` });
  }
  const order: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}
