"use client";
import { useMemo, useState } from "react";
import { Download, Info } from "lucide-react";
import { useIsDark, useSlice } from "@/components/providers";
import { btn, Card, PageTitle, selectCls } from "@/components/ui";
import { add, channelLabel, emptySums, metricLabel, monthLabel, ratio, type Fact, type Sums } from "@/lib/kpi";
import { SEQ_BLUE } from "@/lib/palette";
import { fmtNum, fmtPct, fmtVND } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";

const DIMS = [
  { key: "year", label: "Năm", of: (f: Fact) => f.year }, { key: "quarter", label: "Quý", of: (f: Fact) => f.quarter },
  { key: "yq", label: "Năm–Quý", of: (f: Fact) => `${f.year} ${f.quarter}` }, { key: "t", label: "Tháng (T/năm)", of: (f: Fact) => f.t },
  { key: "month", label: "Tháng trong năm", of: (f: Fact) => String(f.month).padStart(2, "0") }, { key: "group", label: "Nhóm nhãn hàng", of: (f: Fact) => f.group },
  { key: "brand", label: "Nhãn hàng", of: (f: Fact) => f.brand }, { key: "platform", label: "Nền tảng", of: (f: Fact) => f.platform },
  { key: "channel", label: "Kênh", of: (f: Fact) => channelLabel[f.channel] }, { key: "metric", label: "Chỉ số KPI", of: (f: Fact) => metricLabel[f.metric] },
] as const;
type DimKey = (typeof DIMS)[number]["key"] | "" | "side";
const dimLabel = (k: DimKey) => (k === "side" ? "Kỳ so sánh" : DIMS.find((d) => d.key === k)?.label ?? "");
const showDim = (k: DimKey, v: string) => (k === "t" ? monthLabel(v) : k === "month" ? `T${Number(v)}` : v);

type M = "budget" | "spend" | "burn" | "kpi" | "actual" | "ach" | "hit" | "cost";
const METRICS: { key: M; label: string; derived: boolean; mixed?: boolean; get: (s: Sums) => number; fmt: (n: number) => string }[] = [
  { key: "budget", label: "Ngân sách", derived: false, get: (s) => s.budget, fmt: (n) => fmtVND(n, true) },
  { key: "spend", label: "Thực chi", derived: false, get: (s) => s.spend, fmt: (n) => fmtVND(n, true) },
  { key: "burn", label: "Giải ngân %", derived: true, get: (s) => ratio(s.spend, s.budget), fmt: (n) => fmtPct(n) },
  { key: "kpi", label: "KPI", derived: false, mixed: true, get: (s) => s.kpi, fmt: fmtNum },
  { key: "actual", label: "Thực hiện", derived: false, mixed: true, get: (s) => s.actual, fmt: fmtNum },
  { key: "ach", label: "Thực hiện ÷ KPI", derived: true, mixed: true, get: (s) => ratio(s.actual, s.kpi), fmt: (n) => fmtPct(n) },
  { key: "hit", label: "Tỷ lệ hạng mục đạt", derived: true, get: (s) => ratio(s.hit, s.items), fmt: (n) => fmtPct(n, 0) },
  { key: "cost", label: "Chi ÷ thực hiện", derived: true, mixed: true, get: (s) => (s.spend ? ratio(s.spend, s.actual) : NaN), fmt: (n) => fmtVND(n) },
];
const md = (k: M) => METRICS.find((m) => m.key === k)!;
type ShowAs = "value" | "row" | "col" | "total" | "yoy";
const SEP = " › ";
const PRESETS: { name: string; r1: DimKey; r2: DimKey; col: DimKey; m: M; ms?: M[]; as?: ShowAs }[] = [
  { name: "Nhãn hàng × Năm · Thực chi", r1: "brand", r2: "", col: "year", m: "spend" },
  { name: "Kênh × Năm–Quý · Thực chi", r1: "channel", r2: "", col: "yq", m: "spend" },
  { name: "Nhãn hàng × Tháng · Đạt KPI", r1: "brand", r2: "", col: "t", m: "hit" },
  { name: "Tháng trong năm × Năm · Ngân sách", r1: "month", r2: "", col: "year", m: "budget" },
  { name: "Nền tảng × Năm · % cơ cấu", r1: "platform", r2: "", col: "year", m: "spend", as: "col" },
  { name: "Kênh › Chỉ số · đủ số", r1: "channel", r2: "metric", col: "", m: "spend", ms: ["kpi", "actual", "ach", "budget", "spend", "hit"] },
];

export default function Pivot() {
  const { cur: chosen, A, B, on, pair, inA } = useSlice();
  // đang so sánh: gộp hai kỳ, thêm chiều “Kỳ so sánh” (kỳ cũ đứng trước để dùng được “% so với cột trước”)
  const cur = useMemo(() => (on ? [...new Set([...B, ...A])] : chosen), [on, A, B, chosen]);
  const show = (k: DimKey, v: string) => (k === "side" ? (v === "1" ? pair.labelA : pair.labelB) : showDim(k, v));
  const dark = useIsDark();
  const [r1, setR1] = useState<DimKey>("brand"), [r2, setR2] = useState<DimKey>(""), [colPick, setCol] = useState<DimKey | null>(null);
  const col: DimKey = !on && colPick === "side" ? "year" : colPick ?? (on ? "side" : "year");
  const [m, setM] = useState<M>("spend"), [ms, setMs] = useState<M[]>(["budget", "spend", "burn", "hit"]);
  const [as, setAs] = useState<ShowAs>("value"), [heat, setHeat] = useState(true), [byLabel, setByLabel] = useState(false);
  const pv = useMemo(() => {
    const of = (k: DimKey) => (f: Fact) => (k === "side" ? (inA(f.t) ? "1" : "0") : DIMS.find((d) => d.key === k)!.of(f));
    const a = of(r1), b = r2 ? of(r2) : null, c = col ? of(col) : null;
    const cells = new Map<string, Sums>(), R = new Map<string, { s: Sums; v: [string, string] }>(), C = new Map<string, Sums>(), G = emptySums(), metrics = new Map<string, Set<string>>();
    const up = <K,>(mp: Map<K, Sums>, k: K, f: Fact) => add(mp.get(k) ?? (mp.set(k, emptySums()), mp.get(k)!), f);
    for (const f of cur) {
      const rk = a(f) + (b ? SEP + b(f) : ""), ck = c ? c(f) : "";
      if (!R.has(rk)) R.set(rk, { s: emptySums(), v: [a(f), b ? b(f) : ""] });
      add(R.get(rk)!.s, f); up(cells, `${rk}\u0000${ck}`, f); up(C, ck, f); add(G, f);
      (metrics.get(rk) ?? (metrics.set(rk, new Set()), metrics.get(rk)!)).add(f.metric);
    }
    return { cells, R, C, G, cols: [...C.keys()].sort((x, y) => x.localeCompare(y, "vi")), mixed: [...metrics.values()].some((x) => x.size > 1) };
  }, [cur, r1, r2, col, inA]);
  const rowLabel = (rk: string) => { const [x, y] = pv.R.get(rk)!.v; return show(r1, x) + (r2 ? SEP + show(r2, y) : ""); };
  const multi = !col;
  const vcs = multi ? ms.map((k) => ({ id: k as string, label: md(k).label, m: k })) : pv.cols.map((c) => ({ id: c, label: show(col, c), m }));
  const main = multi ? ms[0] ?? "spend" : m;
  const time = (k: DimKey) => ["year", "quarter", "yq", "t", "month"].includes(k);
  const keys = [...pv.R.keys()].sort((x, y) => (byLabel || time(r1) ? x.localeCompare(y, "vi") : (md(main).get(pv.R.get(y)!.s) || -1) - (md(main).get(pv.R.get(x)!.s) || -1)));
  const S = (rk: string | null, id: string) => (rk === null ? (multi ? pv.G : pv.C.get(id)) : multi ? pv.R.get(rk)!.s : pv.cells.get(`${rk}\u0000${id}`));
  const val = (rk: string | null, id: string, k: M) => {
    const s = S(rk, id); if (!s) return NaN;
    const d = md(k), v = d.get(s);
    if (as === "value") return v;
    if (as === "yoy") { const j = pv.cols.indexOf(id); const p = !multi && j > 0 ? S(rk, pv.cols[j - 1]) : undefined; return p && d.get(p) ? v / d.get(p) - 1 : NaN; }
    if (d.derived) return v;
    const den = as === "row" ? d.get(rk === null ? pv.G : pv.R.get(rk)!.s) : as === "col" && !multi ? d.get(pv.C.get(id)!) : d.get(pv.G);
    return ratio(v, den);
  };
  const fmt = (v: number, k: M) => (!Number.isFinite(v) ? "–" : as === "value" || (md(k).derived && as !== "yoy") ? md(k).fmt(v) : as === "yoy" ? `${v >= 0 ? "+" : "−"}${fmtPct(Math.abs(v))}` : fmtPct(v));
  const rng = new Map<string, [number, number]>();
  for (const vc of vcs) for (const rk of keys) { const v = val(rk, vc.id, vc.m), k = multi ? vc.id : "*"; if (!Number.isFinite(v)) continue; const r = rng.get(k) ?? [Infinity, -Infinity]; rng.set(k, [Math.min(r[0], v), Math.max(r[1], v)]); }
  const style = (v: number, id: string) => { if (!heat || !Number.isFinite(v)) return undefined; const [lo, hi] = rng.get(multi ? id : "*")!; const t = hi > lo ? (v - lo) / (hi - lo) : 0.5, i = Math.round(t * 9); return { background: dark ? `color-mix(in oklab, ${SEQ_BLUE[i]} ${15 + t * 55}%, #191919)` : SEQ_BLUE[i], color: !dark && i >= 7 ? "#fff" : undefined }; };
  const warn = pv.mixed && (multi ? ms : [m]).some((k) => md(k).mixed);
  const sel = (v: DimKey, set: (d: DimKey) => void, none: boolean, label: string) => <label className="flex flex-col gap-1 text-xs text-muted">{label}<select className={selectCls} value={v} onChange={(e) => set(e.target.value as DimKey)}>{none && <option value="">— Không —</option>}{on && <option value="side">Kỳ so sánh</option>}{DIMS.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}</select></label>;
  const head = [r1, r2].filter(Boolean).map((k) => dimLabel(k as DimKey)).join(SEP);
  const exp = () => downloadCsv("pivot.csv", [[head, ...vcs.map((v) => v.label), ...(multi ? [] : ["Tổng"])], ...keys.map((rk) => [rowLabel(rk), ...vcs.map((v) => { const x = val(rk, v.id, v.m); return Number.isFinite(x) ? +x.toFixed(4) : ""; }), ...(multi ? [] : [+(md(m).get(pv.R.get(rk)!.s) || 0).toFixed(4)])])]);
  return (
    <>
      <PageTitle title="Pivot" desc="Chọn chiều cho dòng và cột, đổi chỉ số để kiểm tra chéo. Khi bật So sánh, cột tự chuyển thành hai kỳ đang so." right={<button className={btn} onClick={exp}><Download size={15} /> Xuất CSV</button>} />
      <Card>
        <div className="mb-3 flex flex-wrap gap-1.5">{PRESETS.map((p) => <button key={p.name} className="rounded-full border border-line px-3 py-1 text-xs hover:bg-card-2" onClick={() => { setR1(p.r1); setR2(p.r2); setCol(p.col); setM(p.m); if (p.ms) setMs(p.ms); setAs(p.as ?? "value"); }}>{p.name}</button>)}</div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {sel(r1, setR1, false, "Dòng 1")}{sel(r2, setR2, true, "Dòng 2 (lồng)")}{sel(col, setCol, true, "Cột")}
          {!multi && <label className="flex flex-col gap-1 text-xs text-muted">Chỉ số<select className={selectCls} value={m} onChange={(e) => setM(e.target.value as M)}>{METRICS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>}
          <label className="flex flex-col gap-1 text-xs text-muted">Hiển thị<select className={selectCls} value={as} onChange={(e) => setAs(e.target.value as ShowAs)}><option value="value">Giá trị</option><option value="row">% theo dòng</option><option value="col">% theo cột</option><option value="total">% tổng</option>{!multi && <option value="yoy">% so với cột trước</option>}</select></label>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} /> Tô đậm nhạt</label>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={byLabel} onChange={(e) => setByLabel(e.target.checked)} /> Xếp theo tên</label>
        </div>
        {multi && <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Chọn chỉ số">{METRICS.map((x) => { const on = ms.includes(x.key); return <button key={x.key} aria-pressed={on} onClick={() => setMs(on ? ms.filter((k) => k !== x.key) : [...ms, x.key])} className={`rounded-full border px-2.5 py-1 text-xs ${on ? "border-accent bg-accent/12 text-accent" : "border-line text-muted"}`}>{x.label}</button>; })}</div>}
        {warn && <p className="mt-3 flex items-start gap-1.5 text-xs text-warn"><Info size={14} className="mt-0.5 shrink-0" />Dòng đang trộn nhiều chỉ số khác đơn vị (reach, click, view…). Muốn số có nghĩa, thêm “Chỉ số KPI” và “Kênh” vào dòng.</p>}
        {as === "yoy" && <p className="mt-2 text-xs text-muted">Năm 2026 mới có 11 tháng. Để so đúng cùng kỳ, bấm So sánh ở trên cùng.</p>}
      </Card>
      <Card className="mt-4" title={`${keys.length} dòng × ${vcs.length} cột`} subtitle={multi ? undefined : `${md(m).label} · ${cur.length.toLocaleString("vi-VN")} dòng gốc`}>
        <div className="max-h-[70vh] overflow-auto rounded-lg border border-line"><table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-20 bg-card-2 text-xs text-muted"><tr><th className="sticky left-0 z-30 bg-card-2 px-3 py-2 text-left font-medium">{head}</th>{vcs.map((v) => <th key={v.id} className="whitespace-nowrap px-3 py-2 text-right font-medium">{v.label}</th>)}{!multi && <th className="px-3 py-2 text-right font-semibold text-ink">Tổng</th>}</tr></thead>
          <tbody>{keys.map((rk) => <tr key={rk} className="border-t border-line/60"><td className="sticky left-0 z-10 whitespace-nowrap bg-card px-3 py-1.5">{rowLabel(rk)}</td>{vcs.map((v) => { const x = val(rk, v.id, v.m); return <td key={v.id} className="tabular whitespace-nowrap px-3 py-1.5 text-right" style={style(x, v.id)}>{Number.isFinite(x) ? fmt(x, v.m) : <span className="text-muted">–</span>}</td>; })}{!multi && <td className="tabular whitespace-nowrap bg-card-2/60 px-3 py-1.5 text-right font-medium">{md(m).fmt(md(m).get(pv.R.get(rk)!.s))}</td>}</tr>)}</tbody>
          <tfoot className="sticky bottom-0 z-20 border-t-2 border-line bg-card-2"><tr><td className="sticky left-0 z-10 bg-card-2 px-3 py-2 font-semibold">Tổng</td>{vcs.map((v) => <td key={v.id} className="tabular whitespace-nowrap px-3 py-2 text-right font-semibold">{fmt(val(null, v.id, v.m), v.m)}</td>)}{!multi && <td className="tabular whitespace-nowrap px-3 py-2 text-right font-bold">{md(m).fmt(md(m).get(pv.G))}</td>}</tr></tfoot>
        </table></div>
      </Card>
    </>
  );
}
