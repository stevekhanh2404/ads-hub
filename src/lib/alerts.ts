import { ALERT_RULES as R } from "@/config/alert-rules";
import { channelLabel, COST_ROWS, metricLabel, monthLabel, ratio, sum, unitCost, type Fact } from "./kpi";
import { fmtCost, fmtNum, fmtPct, fmtVND } from "./format";

export type Severity = "critical" | "warning" | "info";
export interface Alert { id: string; severity: Severity; rule: string; platform: string; target: string; message: string; value?: string }

const shift = (t: string, n: number) => { const d = new Date(Date.UTC(Number(t.slice(0, 4)), Number(t.slice(5)) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
export const latestMonth = (facts: Fact[]) => facts.reduce((m, f) => (f.t > m ? f.t : m), "");

/** Đánh giá một tháng báo cáo (mặc định tháng mới nhất) */
export function evaluateAlerts(facts: Fact[], t = latestMonth(facts)): Alert[] {
  const out: Alert[] = [];
  const cur = facts.filter((f) => f.t === t);
  const last3 = new Set([1, 2, 3].map((n) => shift(t, -n)));
  for (const b of new Set(cur.map((f) => f.brand))) {
    const fs = cur.filter((f) => f.brand === b);
    const s = sum(fs);
    const drift = ratio(s.spend, s.budget) - 1;
    if (s.budget >= R.minSpend && Math.abs(drift) > R.budgetDrift)
      out.push({ id: `b-${b}`, severity: drift > 0 ? "warning" : "info", rule: drift > 0 ? "Chi vượt ngân sách" : "Chi thiếu ngân sách", platform: "Mọi kênh", target: b, value: `${drift > 0 ? "+" : ""}${fmtPct(drift)}`, message: `Chi ${fmtVND(s.spend, true)} so với ngân sách ${fmtVND(s.budget, true)}.` });
    const before = facts.filter((f) => f.brand === b && last3.has(f.t));
    for (const { channel, metric } of COST_ROWS) {
      const u = unitCost(fs, channel, metric);
      const name = `${channelLabel[channel]} · ${metricLabel[metric]}`;
      if (u.kpi > 0) {
        const p = u.actual / u.kpi;
        if (p < R.kpiWarn) out.push({ id: `k-${b}-${channel}-${metric}`, severity: p < R.kpiCritical ? "critical" : "warning", rule: "Không đạt KPI", platform: channelLabel[channel], target: `${b} · ${metricLabel[metric]}`, value: fmtPct(p), message: `Thực hiện ${fmtNum(u.actual)} trên KPI ${fmtNum(u.kpi)}.` });
      }
      if (u.spend < R.minSpend || !Number.isFinite(u.cost)) continue;
      if (Number.isFinite(u.planCost) && u.cost > u.planCost * (1 + R.costOverPlan))
        out.push({ id: `c-${b}-${channel}-${metric}`, severity: "warning", rule: "Đơn giá cao hơn kế hoạch", platform: channelLabel[channel], target: `${b} · ${name}`, value: `+${fmtPct(u.cost / u.planCost - 1, 0)}`, message: `Thực tế ${fmtCost(u.cost)} so với kế hoạch ${fmtCost(u.planCost)}.` });
      const p3 = unitCost(before, channel, metric);
      if (p3.spend >= R.minSpend && u.cost > p3.cost * (1 + R.costSpike))
        out.push({ id: `s-${b}-${channel}-${metric}`, severity: "warning", rule: "Đơn giá tăng nhanh", platform: channelLabel[channel], target: `${b} · ${name}`, value: `+${fmtPct(u.cost / p3.cost - 1, 0)}`, message: `Tháng ${monthLabel(t)} là ${fmtCost(u.cost)}, ba tháng trước bình quân ${fmtCost(p3.cost)}.` });
    }
  }
  const o: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
  return out.sort((a, b) => o[a.severity] - o[b.severity]);
}
