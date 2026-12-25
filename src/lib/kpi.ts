import type { Platform } from "./palette";

export type Channel = "Facebook" | "Search" | "GDN" | "Trueview" | "Bumper" | "TikTok" | "Zalo";
export type Metric = "Reach" | "Engagement" | "Click" | "Likepage" | "Impression" | "View" | "Follow";
/** 0 = nguyên bản · 1 = nằm trong dòng khác (không cộng tiền) · 2 = tiền chia theo tỷ lệ của file năm · 3 = đã đính chính */
export type Flag = 0 | 1 | 2 | 3;
type RawFact = [string, string, Channel, Metric, number | null, number | null, number | null, number | null, Flag, number | null];

export interface CoreRaw {
  updated: string;
  brands: string[];
  facts: RawFact[];
  notes: Record<string, string[]>;
  vat: [string, number, number][];
  plan: [string, string, Channel | "TOTAL", Metric | "", number | null, number | null][];
  shopee: [string, string, number | null, number, number, number][];
  tts: [string, number, number, number, number][];
  ttsAds: [string, number, number | null][];
  orders: [string, number, number, number, number, number, number | null, number | null][];
  web: [string, number | null, number | null, number | null, number | null, number | null, number | null, number | null][];
  src: [string, string, number][];
  /** tháng, nền tảng, chi theo báo cáo KPI, chi cộng từ chiến dịch */
  recon?: [string, Platform, number, number][];
  quality?: ["fix" | "ask" | "note", string, string][];
}

export interface Fact {
  t: string; year: string; month: number; quarter: string;
  brand: string; group: string; channel: Channel; platform: Platform; metric: Metric;
  kpi: number; actual: number; budget: number; spend: number;
  /** ngân sách / chi của riêng dòng, kể cả dòng "trong đó" (dùng tính đơn giá, không dùng để cộng) */
  ownBudget: number | null; ownSpend: number | null;
  flag: Flag; prevCost: number | null;
}

export const GROUPS: Record<string, string[]> = {
  "Barona": ["Gia Vị", "Lẩu", "Món Sáng", "Sa Tế", "Kim Chi", "Sa Tế + Kim Chi", "Xốt Mì Ý Bò Bằm"],
  "Nước mắm": ["Vị Xưa", "Đại Nhất", "Hương Xưa"],
  "Xuất khẩu": ["Gia Vị USA", "Lẩu USA", "Vị Xưa USA", "Gia Vị JP", "Lẩu JP"],
};
export const groupOf = (b: string) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(b)) ?? "Khác";
export const platformOf = (c: Channel): Platform => (c === "Facebook" || c === "TikTok" || c === "Zalo" ? c : "Google");
export const channelLabel: Record<Channel, string> = { Facebook: "Facebook", Search: "Google Search", GDN: "Google Display (GDN)", Trueview: "YouTube Trueview", Bumper: "YouTube Bumper", TikTok: "TikTok", Zalo: "Zalo" };
export const metricLabel: Record<Metric, string> = { Reach: "Reach", Engagement: "Tương tác", Click: "Click", Likepage: "Like page", Impression: "Hiển thị", View: "Lượt xem", Follow: "Follow" };

export function decode(raw: CoreRaw): Fact[] {
  return raw.facts.map(([t, brand, channel, metric, k, a, bg, sp, flag, pu]) => ({
    t, year: t.slice(0, 4), month: Number(t.slice(5)), quarter: `Q${Math.ceil(Number(t.slice(5)) / 3)}`,
    brand, group: groupOf(brand), channel, platform: platformOf(channel), metric,
    kpi: k ?? 0, actual: a ?? 0, budget: flag === 1 ? 0 : bg ?? 0, spend: flag === 1 ? 0 : sp ?? 0,
    ownBudget: bg, ownSpend: sp, flag, prevCost: pu,
  }));
}

export interface Sums { kpi: number; actual: number; budget: number; spend: number; items: number; hit: number }
export const emptySums = (): Sums => ({ kpi: 0, actual: 0, budget: 0, spend: 0, items: 0, hit: 0 });
export function add(s: Sums, f: Fact) {
  s.kpi += f.kpi; s.actual += f.actual; s.budget += f.budget; s.spend += f.spend;
  if (f.kpi > 0) { s.items++; if (f.actual >= f.kpi * 0.9995) s.hit++; }
  return s;
}
export const sum = (fs: Iterable<Fact>) => { const s = emptySums(); for (const f of fs) add(s, f); return s; };
export function groupBy(fs: Iterable<Fact>, key: (f: Fact) => string) {
  const m = new Map<string, Sums>();
  for (const f of fs) { const k = key(f); let s = m.get(k); if (!s) m.set(k, (s = emptySums())); add(s, f); }
  return m;
}
export const ratio = (a: number, b: number) => (b ? a / b : NaN);

/** Hạng mục có đơn giá riêng, đúng thứ tự trong báo cáo Excel */
export const COST_ROWS: { channel: Channel; metric: Metric; unit: string }[] = [
  { channel: "Facebook", metric: "Reach", unit: "đ/reach" },
  { channel: "Facebook", metric: "Engagement", unit: "đ/tương tác" },
  { channel: "Facebook", metric: "Click", unit: "đ/click" },
  { channel: "Facebook", metric: "Likepage", unit: "đ/like" },
  { channel: "Search", metric: "Click", unit: "đ/click" },
  { channel: "GDN", metric: "Impression", unit: "đ/hiển thị" },
  { channel: "Trueview", metric: "View", unit: "đ/view" },
  { channel: "Bumper", metric: "View", unit: "đ/view" },
  { channel: "TikTok", metric: "Click", unit: "đ/click" },
  { channel: "TikTok", metric: "Reach", unit: "đ/reach" },
  { channel: "TikTok", metric: "Follow", unit: "đ/follow" },
  { channel: "Zalo", metric: "Click", unit: "đ/click" },
  { channel: "Zalo", metric: "Follow", unit: "đ/follow" },
];

/**
 * Đơn giá theo đúng cách tính của file: chi của kênh ÷ kết quả từng chỉ số.
 * Facebook dùng chung một ngân sách cho Reach, Tương tác và Click (Like page có ngân sách riêng).
 */
export function unitCost(fs: Fact[], channel: Channel, metric: Metric) {
  let actual = 0, kpi = 0, spend = 0, budget = 0;
  for (const f of fs) {
    if (f.channel !== channel) continue;
    if (f.metric === metric) { actual += f.actual; kpi += f.kpi; }
    const shared = channel === "Facebook" && metric !== "Likepage" ? f.metric !== "Likepage" : f.metric === metric;
    if (shared) { spend += f.ownSpend ?? 0; budget += f.ownBudget ?? 0; }
  }
  return { actual, kpi, spend, budget, cost: ratio(spend, actual), planCost: ratio(budget, kpi) };
}

export const monthLabel = (t: string) => `T${Number(t.slice(5))}/${t.slice(2, 4)}`;
export const YEARS = ["2024", "2025", "2026"];
