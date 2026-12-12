import type { Dataset, Platform } from "./types";
import { platformLabel } from "./types";
import { isoWeek, monthOf, weekdayVN } from "./dates";
import { fmtNum, fmtPct, fmtVND, fmtX } from "./format";

export interface Sums {
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
}
export const emptySums = (): Sums => ({ spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 });
export function addSums(a: Sums, b: Sums) {
  a.spend += b.spend;
  a.impressions += b.impressions;
  a.clicks += b.clicks;
  a.conversions += b.conversions;
  a.revenue += b.revenue;
  return a;
}

/** Dòng fact đã join đủ chiều (dimension) – 1 dòng = 1 chiến dịch x 1 ngày */
export interface Fact extends Sums {
  date: string;
  month: string;
  week: string;
  weekday: string;
  platform: Platform;
  platformName: string;
  accountId: string;
  accountName: string;
  campaignId: string;
  campaignName: string;
  objective: string;
  status: string;
}

export function buildFacts(ds: Dataset): Fact[] {
  const camp = new Map(ds.campaigns.map((c) => [c.id, c]));
  const acc = new Map(ds.accounts.map((a) => [a.id, a]));
  const out: Fact[] = [];
  for (const r of ds.rows) {
    const c = camp.get(r.campaignId);
    if (!c) continue;
    const a = acc.get(c.accountId);
    out.push({
      ...r,
      month: monthOf(r.date),
      week: isoWeek(r.date),
      weekday: weekdayVN(r.date),
      platform: c.platform,
      platformName: platformLabel(c.platform),
      accountId: c.accountId,
      accountName: a?.name ?? c.accountId,
      campaignId: c.id,
      campaignName: c.name,
      objective: c.objective,
      status: c.status,
    });
  }
  return out;
}

export type MetricKey = keyof Sums | "ctr" | "cpc" | "cpm" | "cvr" | "cpa" | "roas";

export const METRICS: { key: MetricKey; label: string; derived: boolean; fmt: (n: number) => string; higherIsBetter: boolean }[] = [
  { key: "spend", label: "Chi tiêu (Spend)", derived: false, fmt: (n) => fmtVND(n), higherIsBetter: false },
  { key: "revenue", label: "Doanh thu (Revenue)", derived: false, fmt: (n) => fmtVND(n), higherIsBetter: true },
  { key: "impressions", label: "Hiển thị (Impr.)", derived: false, fmt: fmtNum, higherIsBetter: true },
  { key: "clicks", label: "Lượt nhấp (Clicks)", derived: false, fmt: fmtNum, higherIsBetter: true },
  { key: "conversions", label: "Chuyển đổi (Conv.)", derived: false, fmt: fmtNum, higherIsBetter: true },
  { key: "roas", label: "ROAS", derived: true, fmt: fmtX, higherIsBetter: true },
  { key: "cpa", label: "CPA", derived: true, fmt: (n) => fmtVND(n), higherIsBetter: false },
  { key: "ctr", label: "CTR", derived: true, fmt: (n) => fmtPct(n, 2), higherIsBetter: true },
  { key: "cpc", label: "CPC", derived: true, fmt: (n) => fmtVND(n), higherIsBetter: false },
  { key: "cpm", label: "CPM", derived: true, fmt: (n) => fmtVND(n), higherIsBetter: false },
  { key: "cvr", label: "CVR", derived: true, fmt: (n) => fmtPct(n, 2), higherIsBetter: true },
];
export const metricDef = (k: MetricKey) => METRICS.find((m) => m.key === k)!;

/** Chỉ số tỷ lệ luôn tính lại từ TỔNG, không lấy trung bình của các tỷ lệ */
export function metricValue(s: Sums, k: MetricKey): number {
  switch (k) {
    case "ctr": return s.impressions ? s.clicks / s.impressions : NaN;
    case "cpc": return s.clicks ? s.spend / s.clicks : NaN;
    case "cpm": return s.impressions ? (s.spend / s.impressions) * 1000 : NaN;
    case "cvr": return s.clicks ? s.conversions / s.clicks : NaN;
    case "cpa": return s.conversions ? s.spend / s.conversions : NaN;
    case "roas": return s.spend ? s.revenue / s.spend : NaN;
    default: return s[k];
  }
}

export function groupBy<K extends string>(facts: Fact[], key: (f: Fact) => K): Map<K, Sums> {
  const m = new Map<K, Sums>();
  for (const f of facts) {
    const k = key(f);
    let s = m.get(k);
    if (!s) m.set(k, (s = emptySums()));
    addSums(s, f);
  }
  return m;
}

export function total(facts: Fact[]): Sums {
  const s = emptySums();
  for (const f of facts) addSums(s, f);
  return s;
}
