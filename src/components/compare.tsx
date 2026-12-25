"use client";
import { useMemo } from "react";
import { useIsDark, useSlice } from "./providers";
import { Card, Delta } from "./ui";
import { ComboChart } from "./charts";
import { accent, PLATFORMS } from "@/lib/palette";
import { channelLabel, COST_ROWS, groupBy, metricLabel, monthLabel, ratio, sum, unitCost, type Fact } from "@/lib/kpi";
import { fmtCost, fmtNum, fmtPct, fmtVND } from "@/lib/format";

/** Xếp hai kỳ cạnh nhau theo thứ tự tháng: cùng tháng thì ghi T3, khác tháng thì ghi rõ cả hai */
export function alignMonths(a: string[], b: string[]) {
  const n = Math.max(a.length, b.length);
  const same = a.length === b.length && a.every((t, i) => t.slice(5) === b[i].slice(5));
  return Array.from({ length: n }, (_, i) => ({ a: a[i], b: b[i], x: same ? `T${Number(a[i].slice(5))}` : `${a[i] ? monthLabel(a[i]) : "–"} | ${b[i] ? monthLabel(b[i]) : "–"}` }));
}
export const cmpColors = (dark: boolean) => ({ a: accent(dark), b: dark ? "#6b6f77" : "#aab1bb" });

export function PairChart({ get, fmt, height = 280 }: { get: (t: string) => number | null | undefined; fmt?: (n: number) => string; height?: number }) {
  const { pair } = useSlice();
  const c = cmpColors(useIsDark());
  const data = alignMonths(pair.a, pair.b).map((r) => ({ x: r.x, a: r.a ? get(r.a) ?? null : null, b: r.b ? get(r.b) ?? null : null }));
  return <ComboChart data={data} xKey="x" height={height} fmt={fmt} yWidth={fmt ? 80 : undefined} labels={data.length <= 3} series={[{ key: "a", label: pair.labelA, color: c.a }, { key: "b", label: pair.labelB, color: c.b }]} />;
}

type Line = { k: string; a: number; b: number; f: (n: number) => string; up?: boolean; neutral?: boolean; add?: boolean; pt?: boolean; head?: string };
/** Bảng đối chiếu hai kỳ. Chỉ hiện khi bật So sánh. */
export function ComparePanel() {
  const { on, A, B, pair } = useSlice();
  const lines = useMemo(() => {
    const a = sum(A), b = sum(B), out: Line[] = [];
    const vnd = (n: number) => fmtVND(n, true);
    out.push({ head: "Tổng", k: "Ngân sách", a: a.budget, b: b.budget, f: vnd, neutral: true, add: true }, { k: "Thực chi", a: a.spend, b: b.spend, f: vnd, neutral: true, add: true }, { k: "Giải ngân", a: ratio(a.spend, a.budget), b: ratio(b.spend, b.budget), f: fmtPct, neutral: true, pt: true }, { k: "Tỷ lệ hạng mục đạt KPI", a: ratio(a.hit, a.items), b: ratio(b.hit, b.items), f: fmtPct, up: true, pt: true });
    const pa = groupBy(A, (f) => f.platform), pb = groupBy(B, (f) => f.platform);
    PLATFORMS.filter((p) => pa.get(p)?.spend || pb.get(p)?.spend).forEach((p, i) => out.push({ head: i ? undefined : "Chi theo nền tảng", k: p, a: pa.get(p)?.spend ?? 0, b: pb.get(p)?.spend ?? 0, f: vnd, neutral: true, add: true }));
    const cost = COST_ROWS.map((r) => ({ r, x: unitCost(A, r.channel, r.metric), y: unitCost(B, r.channel, r.metric) })).filter((q) => q.x.actual || q.y.actual);
    cost.forEach((q, i) => out.push({ head: i ? undefined : "Kết quả đạt được", k: `${channelLabel[q.r.channel]} · ${metricLabel[q.r.metric]}`, a: q.x.actual, b: q.y.actual, f: fmtNum, up: true, add: true }));
    cost.forEach((q, i) => out.push({ head: i ? undefined : "Đơn giá", k: `${channelLabel[q.r.channel]} · ${metricLabel[q.r.metric]}`, a: q.x.actual ? q.x.cost : NaN, b: q.y.actual ? q.y.cost : NaN, f: fmtCost, up: false }));
    return out;
  }, [A, B]);
  if (!on || !pair.a.length || !pair.b.length) return null;
  const na = pair.a.length, nb = pair.b.length, avg = na !== nb;
  return (
    <Card className="mt-4 first:mt-0" title={`${pair.labelA} so với ${pair.labelB}`} subtitle={avg ? "Hai kỳ dài khác nhau nên phần trăm tính trên bình quân mỗi tháng." : "Đơn giá: xanh là rẻ hơn. Kết quả: xanh là nhiều hơn."}>
      <div className="gap-x-8 lg:columns-2 2xl:columns-3">
        {split(lines).map((half, h) => (
          <div key={h} className="mb-3 break-inside-avoid overflow-x-auto"><table className="w-full text-xs sm:text-sm">
            <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium" /><th className="whitespace-nowrap px-1 font-medium sm:px-2 text-accent">{pair.labelA}{avg && " (BQ tháng)"}</th><th className="whitespace-nowrap px-1 font-medium sm:px-2">{pair.labelB}{avg && " (BQ tháng)"}</th><th className="font-medium">Thay đổi</th></tr></thead>
            <tbody>{half.map((l, i) => { const x = l.add && avg ? l.a / na : l.a, y = l.add && avg ? l.b / nb : l.b; return [
              l.head && <tr key={`h${i}`}><td colSpan={4} className="pb-1 pt-3 text-xs font-semibold text-muted">{l.head}</td></tr>,
              <tr key={i} className="border-t border-line/70 text-right"><td className="py-1.5 text-left">{l.k}</td><td className="tabular whitespace-nowrap px-1 font-medium sm:px-2">{l.f(x)}</td><td className="tabular whitespace-nowrap px-1 text-muted sm:px-2">{l.f(y)}</td><td className="whitespace-nowrap">{l.pt ? <Points a={x} b={y} neutral={l.neutral} /> : x && !y ? <span className="text-xs text-muted">kỳ kia không có</span> : !x && y ? <span className="text-xs text-muted">kỳ này không có</span> : <Delta cur={x} prev={y} higherIsBetter={l.up !== false} neutral={l.neutral} />}</td></tr>]; })}</tbody>
          </table></div>))}
      </div>
    </Card>
  );
}
/** Ba khối: tổng và nền tảng, kết quả, đơn giá */
const split = (l: Line[]) => { const at = ["Kết quả đạt được", "Đơn giá"].map((h) => l.findIndex((x) => x.head === h)).filter((i) => i > 0); return [0, ...at].map((i, k, a) => l.slice(i, a[k + 1])); };

/** Chênh của tỷ lệ phần trăm tính bằng điểm, không phải % của % */
export function Points({ a, b, neutral }: { a: number; b: number; neutral?: boolean }) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return <span className="text-xs text-muted">–</span>;
  const d = (a - b) * 100;
  return <span className={`tabular text-xs font-medium ${neutral ? "text-ink" : d >= 0 ? "text-good" : "text-bad"}`}>{d >= 0 ? "+" : "−"}{Math.abs(d).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} điểm</span>;
}
export const sumOf = <T,>(rows: T[], f: (r: T) => number | null | undefined) => rows.reduce((s, r) => s + (f(r) ?? 0), 0);
export type { Fact };
