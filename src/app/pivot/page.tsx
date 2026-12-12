"use client";
import { useMemo, useState } from "react";
import { Download, Info } from "lucide-react";
import { useFiltered, useIsDark } from "@/components/providers";
import { Card, PageTitle, btn, selectCls } from "@/components/ui";
import { addSums, emptySums, METRICS, metricDef, metricValue, type Fact, type MetricKey, type Sums } from "@/lib/metrics";
import { SEQ_BLUE } from "@/lib/palette";
import { fmtPct } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";

const DIMS = [
  { key: "platformName", label: "Nền tảng" },
  { key: "accountName", label: "Tài khoản" },
  { key: "campaignName", label: "Chiến dịch" },
  { key: "objective", label: "Mục tiêu (objective)" },
  { key: "status", label: "Trạng thái" },
  { key: "month", label: "Tháng" },
  { key: "week", label: "Tuần (ISO)" },
  { key: "date", label: "Ngày" },
  { key: "weekday", label: "Thứ trong tuần" },
] as const;
type DimKey = (typeof DIMS)[number]["key"] | "";
type ShowAs = "value" | "row" | "col" | "total";
const WD_ORDER = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const SEP = " › ";

const PRESETS: { name: string; r1: DimKey; r2: DimKey; col: DimKey; metric: MetricKey; metrics: MetricKey[] }[] = [
  { name: "Nền tảng × Tháng · Chi tiêu", r1: "platformName", r2: "", col: "month", metric: "spend", metrics: [] },
  { name: "Tài khoản × Tuần · ROAS", r1: "accountName", r2: "", col: "week", metric: "roas", metrics: [] },
  { name: "Thứ × Nền tảng · CPA", r1: "weekday", r2: "", col: "platformName", metric: "cpa", metrics: [] },
  { name: "Nền tảng › Chiến dịch · đa chỉ số", r1: "platformName", r2: "campaignName", col: "", metric: "spend", metrics: ["spend", "revenue", "roas", "conversions", "cpa", "ctr"] },
  { name: "Objective · hiệu quả", r1: "objective", r2: "", col: "", metric: "spend", metrics: ["spend", "impressions", "clicks", "ctr", "cpc", "conversions", "cpa", "roas"] },
];

const sortKeys = (keys: string[], dim: DimKey) => (dim === "weekday" ? keys.sort((a, b) => WD_ORDER.indexOf(a) - WD_ORDER.indexOf(b)) : keys.sort((a, b) => a.localeCompare(b, "vi")));

export default function Pivot() {
  const { cur } = useFiltered();
  const dark = useIsDark();
  const [r1, setR1] = useState<DimKey>("platformName");
  const [r2, setR2] = useState<DimKey>("");
  const [col, setCol] = useState<DimKey>("month");
  const [metric, setMetric] = useState<MetricKey>("spend");
  const [metrics, setMetrics] = useState<MetricKey[]>(["spend", "revenue", "roas", "conversions", "cpa"]);
  const [showAs, setShowAs] = useState<ShowAs>("value");
  const [heat, setHeat] = useState(true);
  const [sortBy, setSortBy] = useState<"label" | "total">("total");
  const [limit, setLimit] = useState(50);

  const pv = useMemo(() => {
    const rowOf = (f: Fact) => (r1 ? String(f[r1]) : "Tổng") + (r2 ? SEP + String(f[r2]) : "");
    const colOf = (f: Fact) => (col ? String(f[col]) : "__all");
    const cells = new Map<string, Map<string, Sums>>(), rowT = new Map<string, Sums>(), colT = new Map<string, Sums>();
    const grand = emptySums();
    for (const f of cur) {
      const rk = rowOf(f), ck = colOf(f);
      let rm = cells.get(rk);
      if (!rm) cells.set(rk, (rm = new Map()));
      addSums(rm.get(ck) ?? (rm.set(ck, emptySums()), rm.get(ck)!), f);
      addSums(rowT.get(rk) ?? (rowT.set(rk, emptySums()), rowT.get(rk)!), f);
      addSums(colT.get(ck) ?? (colT.set(ck, emptySums()), colT.get(ck)!), f);
      addSums(grand, f);
    }
    const cols = sortKeys([...colT.keys()], col);
    return { cells, rowT, colT, grand, cols };
  }, [cur, r1, r2, col]);

  const multi = !col; // không có chiều cột -> nhiều chỉ số làm cột
  const valueCols: { id: string; label: string; m: MetricKey }[] = multi ? metrics.map((m) => ({ id: m, label: metricDef(m).label, m })) : pv.cols.map((c) => ({ id: c, label: c, m: metric }));
  const sortMetric = multi ? metrics[0] ?? "spend" : metric;
  let rowKeys = [...pv.rowT.keys()];
  if (sortBy === "label") rowKeys = r2 ? rowKeys.sort((a, b) => a.localeCompare(b, "vi")) : sortKeys(rowKeys, r1);
  else rowKeys.sort((a, b) => (metricValue(pv.rowT.get(b)!, sortMetric) || -Infinity) - (metricValue(pv.rowT.get(a)!, sortMetric) || -Infinity));
  const hiddenRows = Math.max(0, rowKeys.length - limit);
  rowKeys = rowKeys.slice(0, limit);

  const additive = (m: MetricKey) => !metricDef(m).derived;
  const effectiveShowAs = (m: MetricKey): ShowAs => (additive(m) ? showAs : "value");

  const cellSums = (rk: string, vc: (typeof valueCols)[number]) => (multi ? pv.rowT.get(rk) : pv.cells.get(rk)?.get(vc.id));
  const display = (s: Sums | undefined, vc: (typeof valueCols)[number], rk: string | null): number => {
    if (!s) return NaN;
    const v = metricValue(s, vc.m);
    const mode = effectiveShowAs(vc.m);
    if (mode === "value") return v;
    const denom = mode === "total" ? metricValue(pv.grand, vc.m) : mode === "row" ? (rk ? metricValue(pv.rowT.get(rk)!, vc.m) : metricValue(pv.grand, vc.m)) : metricValue(multi || !pv.colT.has(vc.id) ? pv.grand : pv.colT.get(vc.id)!, vc.m);
    return denom ? v / denom : NaN;
  };
  const fmt = (v: number, m: MetricKey) => (effectiveShowAs(m) === "value" ? metricDef(m).fmt(v) : fmtPct(v, 1));

  // thang màu heatmap: theo từng cột (nhiều chỉ số) hoặc chung toàn bảng (1 chỉ số)
  const ranges = new Map<string, [number, number]>();
  for (const vc of valueCols) {
    const key = multi ? vc.id : "all";
    for (const rk of rowKeys) {
      const v = display(cellSums(rk, vc), vc, rk);
      if (!Number.isFinite(v)) continue;
      const r = ranges.get(key) ?? [Infinity, -Infinity];
      ranges.set(key, [Math.min(r[0], v), Math.max(r[1], v)]);
    }
  }
  const heatStyle = (v: number, vc: (typeof valueCols)[number]) => {
    if (!heat || !Number.isFinite(v)) return undefined;
    const [lo, hi] = ranges.get(multi ? vc.id : "all") ?? [0, 0];
    const t = hi > lo ? (v - lo) / (hi - lo) : 0.5;
    const idx = Math.round(t * (SEQ_BLUE.length - 1));
    const bg = SEQ_BLUE[idx];
    return { background: dark ? `color-mix(in oklab, ${bg} ${25 + t * 60}%, #191919)` : bg, color: !dark && idx >= 7 ? "#fff" : undefined };
  };

  const exportCsv = () => {
    const head = [[DIMS.find((d) => d.key === r1)?.label ?? "", r2 ? DIMS.find((d) => d.key === r2)?.label ?? "" : ""].filter(Boolean).join(SEP), ...valueCols.map((v) => v.label), ...(multi ? [] : ["Tổng"])];
    const body = rowKeys.map((rk) => [rk, ...valueCols.map((vc) => display(cellSums(rk, vc), vc, rk)), ...(multi ? [] : [display(pv.rowT.get(rk), { id: "t", label: "", m: metric }, null)])]);
    downloadCsv("pivot.csv", [head, ...body.map((r) => r.map((x) => (typeof x === "number" ? (Number.isFinite(x) ? +x.toFixed(4) : "") : x)))]);
  };
  const dimSelect = (v: DimKey, set: (d: DimKey) => void, allowNone: boolean, label: string) => (
    <label className="flex flex-col gap-1 text-xs text-muted">{label}
      <select className={selectCls} value={v} onChange={(e) => set(e.target.value as DimKey)}>
        {allowNone && <option value="">— Không —</option>}
        {DIMS.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
      </select>
    </label>
  );
  const totalLabel = <td className="sticky left-0 z-10 bg-card-2 px-3 py-2 font-semibold">Tổng cộng</td>;

  return (
    <>
      <PageTitle title="Pivot – kiểm tra chéo" desc="Kéo chiều dữ liệu vào Dòng / Cột, chọn chỉ số. Áp dụng bộ lọc kỳ, nền tảng, tài khoản ở thanh trên cùng." right={<button className={btn} onClick={exportCsv}><Download size={15} /> Xuất CSV</button>} />
      <Card>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p.name} className="rounded-full border border-line px-3 py-1 text-xs hover:bg-card-2" onClick={() => { setR1(p.r1); setR2(p.r2); setCol(p.col); setMetric(p.metric); if (p.metrics.length) setMetrics(p.metrics); setShowAs("value"); }}>{p.name}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
          {dimSelect(r1, setR1, false, "Dòng 1")}
          {dimSelect(r2, setR2, true, "Dòng 2 (lồng)")}
          {dimSelect(col, setCol, true, "Cột")}
          {!multi && (
            <label className="flex flex-col gap-1 text-xs text-muted">Chỉ số
              <select className={selectCls} value={metric} onChange={(e) => setMetric(e.target.value as MetricKey)}>{METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
            </label>
          )}
          <label className="flex flex-col gap-1 text-xs text-muted">Hiển thị
            <select className={selectCls} value={showAs} onChange={(e) => setShowAs(e.target.value as ShowAs)}>
              <option value="value">Giá trị</option><option value="row">% theo dòng</option><option value="col">% theo cột</option><option value="total">% tổng</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">Sắp xếp dòng
            <select className={selectCls} value={sortBy} onChange={(e) => setSortBy(e.target.value as "label" | "total")}><option value="total">Theo {metricDef(sortMetric).label} ↓</option><option value="label">Theo tên A→Z</option></select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">Số dòng
            <select className={selectCls} value={limit} onChange={(e) => setLimit(Number(e.target.value))}><option value={20}>20</option><option value={50}>50</option><option value={200}>200</option><option value={100000}>Tất cả</option></select>
          </label>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} /> Heatmap</label>
        </div>
        {multi && (
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Chọn chỉ số">
            {METRICS.map((m) => {
              const on = metrics.includes(m.key);
              return <button key={m.key} aria-pressed={on} onClick={() => setMetrics(on ? metrics.filter((x) => x !== m.key) : [...metrics, m.key])} className={`rounded-full border px-2.5 py-1 text-xs ${on ? "border-accent bg-accent/12 text-accent" : "border-line text-muted"}`}>{m.label}</button>;
            })}
          </div>
        )}
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted"><Info size={14} className="mt-0.5 shrink-0" />ROAS, CPA, CTR, CPC, CPM, CVR được tính lại từ tổng (VD ROAS = ΣDoanh thu ÷ ΣChi tiêu), không lấy trung bình các tỷ lệ – nên dòng Tổng luôn khớp. Chế độ “%” chỉ áp dụng cho chỉ số cộng dồn được.</p>
      </Card>

      <Card className="mt-4" title={`${rowKeys.length} dòng × ${valueCols.length} cột`} subtitle={hiddenRows ? `Ẩn ${hiddenRows} dòng – tăng “Số dòng” để xem hết` : `${cur.length.toLocaleString("vi-VN")} dòng dữ liệu gốc (chiến dịch × ngày)`}>
        <div className="max-h-[70vh] overflow-auto rounded-lg border border-line">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-20 bg-card-2 text-xs text-muted">
              <tr>
                <th className="sticky left-0 z-30 bg-card-2 px-3 py-2 text-left font-medium">{[r1, r2].filter(Boolean).map((d) => DIMS.find((x) => x.key === d)?.label).join(SEP)}{!multi && <span className="font-normal"> / {DIMS.find((d) => d.key === col)?.label} · {metricDef(metric).label}</span>}</th>
                {valueCols.map((vc) => <th key={vc.id} className="whitespace-nowrap px-3 py-2 text-right font-medium">{vc.label}</th>)}
                {!multi && <th className="px-3 py-2 text-right font-semibold text-ink">Tổng</th>}
              </tr>
            </thead>
            <tbody>
              {rowKeys.map((rk) => (
                <tr key={rk} className="border-t border-line/60">
                  <td className="sticky left-0 z-10 max-w-[340px] truncate bg-card px-3 py-1.5" title={rk}>{rk}</td>
                  {valueCols.map((vc) => {
                    const v = display(cellSums(rk, vc), vc, rk);
                    return <td key={vc.id} className="tabular whitespace-nowrap px-3 py-1.5 text-right" style={heatStyle(v, vc)}>{Number.isFinite(v) ? fmt(v, vc.m) : <span className="text-muted">–</span>}</td>;
                  })}
                  {!multi && <td className="tabular whitespace-nowrap bg-card-2/60 px-3 py-1.5 text-right font-medium">{fmt(display(pv.rowT.get(rk), { id: "t", label: "", m: metric }, rk), metric)}</td>}
                </tr>
              ))}
            </tbody>
            <tfoot className="sticky bottom-0 z-20 border-t-2 border-line bg-card-2">
              <tr>
                {totalLabel}
                {valueCols.map((vc) => <td key={vc.id} className="tabular whitespace-nowrap px-3 py-2 text-right font-semibold">{fmt(display(multi ? pv.grand : pv.colT.get(vc.id), vc, null), vc.m)}</td>)}
                {!multi && <td className="tabular whitespace-nowrap px-3 py-2 text-right font-bold">{fmt(display(pv.grand, { id: "t", label: "", m: metric }, null), metric)}</td>}
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </>
  );
}
