"use client";
import { useMemo, useState } from "react";
import { brandMatch, useData, useIsDark, useSet } from "@/components/providers";
import { Card, Delta, Loading, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { cmpColors, Points, sumOf } from "@/components/compare";
import { accent, PLATFORMS, platformColor } from "@/lib/palette";
import { channelLabel, COST_ROWS, groupBy, metricLabel, ratio, sum, unitCost, type Fact } from "@/lib/kpi";
import { periodsOf, type Grain } from "@/lib/period";
import { fmtCost, fmtNum, fmtPct, fmtVND } from "@/lib/format";

const TABS: { k: Grain | "day"; l: string }[] = [{ k: "year", l: "Năm" }, { k: "quarter", l: "Quý" }, { k: "month", l: "Tháng" }, { k: "day", l: "Ngày" }];
const START: Record<Grain, string[]> = { year: ["2024", "2025", "2026"], quarter: ["2025-Q3", "2026-Q3"], month: ["2024-11", "2025-11", "2026-11"] };
const MAX = 6;
const pill = (on: boolean) => `shrink-0 rounded-full border px-2.5 py-1 text-xs ${on ? "border-accent bg-accent/12 font-medium text-accent" : "border-line text-muted hover:bg-card-2"}`;

export default function Compare() {
  const [tab, setTab] = useState<Grain | "day">("year");
  return (
    <>
      <PageTitle title="So sánh nhiều kỳ" desc="Chọn từ 2 đến 6 kỳ bất kỳ để đặt cạnh nhau. Cột đầu tiên là mốc, các cột sau tính tăng giảm so với mốc." />
      <div className="mb-4 inline-flex rounded-xl border border-line bg-card p-1" role="group" aria-label="So theo">
        {TABS.map((t) => <button key={t.k} aria-pressed={tab === t.k} onClick={() => setTab(t.k)} className={`rounded-lg px-4 py-1.5 text-sm font-medium ${tab === t.k ? "bg-accent text-white" : "text-muted hover:text-ink"}`}>{t.l}</button>)}
      </div>
      {tab === "day" ? <Days /> : <Periods key={tab} g={tab} />}
    </>
  );
}

type Line = { k: string; head: string; v: (f: Fact[]) => number; f: (n: number) => string; add?: boolean; pt?: boolean; neutral?: boolean; low?: boolean };
const vnd = (n: number) => fmtVND(n, true);
const LINES: Line[] = [
  { head: "Tổng", k: "Ngân sách", v: (f) => sum(f).budget, f: vnd, add: true, neutral: true },
  { head: "Tổng", k: "Thực chi", v: (f) => sum(f).spend, f: vnd, add: true, neutral: true },
  { head: "Tổng", k: "Giải ngân", v: (f) => { const s = sum(f); return ratio(s.spend, s.budget); }, f: fmtPct, pt: true, neutral: true },
  { head: "Tổng", k: "Tỷ lệ hạng mục đạt KPI", v: (f) => { const s = sum(f); return ratio(s.hit, s.items); }, f: fmtPct, pt: true },
  ...PLATFORMS.map((p): Line => ({ head: "Chi theo nền tảng", k: `Chi ${p}`, v: (f) => sum(f.filter((x) => x.platform === p)).spend, f: vnd, add: true, neutral: true })),
  ...COST_ROWS.map((r): Line => ({ head: "Kết quả đạt được", k: `${channelLabel[r.channel]} · ${metricLabel[r.metric]}`, v: (f) => unitCost(f, r.channel, r.metric).actual, f: fmtNum, add: true })),
  ...COST_ROWS.map((r): Line => ({ head: "Đơn giá", k: `Đơn giá ${channelLabel[r.channel]} · ${metricLabel[r.metric]}`, v: (f) => { const u = unitCost(f, r.channel, r.metric); return u.actual ? u.cost : NaN; }, f: fmtCost, low: true })),
];

function Periods({ g }: { g: Grain }) {
  const { facts, s } = useData();
  const dark = useIsDark();
  const all = useMemo(() => periodsOf(g, [...new Set(facts.map((f) => f.t))].sort()), [facts, g]);
  const [keys, setKeys] = useState<string[]>(START[g]);
  const [same, setSame] = useState(true);
  const [avg, setAvg] = useState(false);
  const [m, setM] = useState("Thực chi");
  const span = g === "year" ? 12 : g === "quarter" ? 3 : 1;
  const pos = (t: string) => (Number(t.slice(5)) - 1) % span;
  const chosen = all.filter((p) => keys.includes(p.key));
  const common = Array.from({ length: span }, (_, i) => i).filter((i) => chosen.every((p) => p.ts.some((t) => pos(t) === i)));
  const uneven = chosen.some((p) => p.ts.length !== common.length);
  const cols = chosen.map((p) => {
    const ts = new Set(same ? p.ts.filter((t) => common.includes(pos(t))) : p.ts);
    return { key: p.key, n: ts.size, label: same ? p.label.replace(/ \(.*/, "") : p.label, rows: facts.filter((f) => ts.has(f.t) && brandMatch(s.brand, f.brand) && (s.platform === "all" || f.platform === s.platform)) };
  });
  const val = (l: Line, c: (typeof cols)[number]) => { const v = l.v(c.rows); return l.add && avg ? v / c.n : v; };
  const kept = LINES.map((l) => ({ l, v: cols.map((c) => val(l, c)) })).filter((x) => x.v.some((q) => Number.isFinite(q) && q));
  const lines = kept.map((x, i) => ({ ...x, h: x.l.head !== kept[i - 1]?.l.head ? x.l.head : null }));
  const cur = lines.find((x) => x.l.k === m) ?? lines[0];
  const flip = (k: string) => setKeys((o) => (o.includes(k) ? o.filter((x) => x !== k) : o.length >= MAX ? o : [...o, k]));
  const G = cols.map((c) => groupBy(c.rows, (f) => f.brand));
  const brands = [...new Set(G.flatMap((x) => [...x.keys()]))].map((b) => ({ b, v: G.map((x, i) => (x.get(b)?.spend ?? 0) / (avg ? cols[i].n : 1)) })).filter((x) => x.v.some(Boolean)).sort((a, b) => Math.max(...b.v) - Math.max(...a.v));
  const head2 = (first: string) => <thead className="text-xs text-muted"><tr className="text-right"><th className="sticky left-0 bg-card py-1.5 pr-3 text-left font-medium">{first}</th>{cols.map((c, i) => <th key={c.key} className={`whitespace-nowrap px-3 font-medium ${i ? "" : "text-accent"}`}>{c.label}{i ? "" : " (mốc)"}</th>)}</tr></thead>;
  const gap = <span className="block text-xs text-muted">–</span>;
  return (
    <>
      <Card title="Chọn kỳ" subtitle={`Đang chọn ${cols.length}, tối đa ${MAX}.`} right={<button className="text-xs text-accent" onClick={() => setKeys(START[g])}>Về mặc định</button>}>
        <div className="space-y-1.5">
          {g === "year" ? <div className="flex flex-wrap gap-1.5">{all.map((p) => <button key={p.key} aria-pressed={keys.includes(p.key)} className={pill(keys.includes(p.key))} onClick={() => flip(p.key)}>{p.label}</button>)}</div>
            : ["2024", "2025", "2026"].map((y) => <div key={y} className="flex items-center gap-1.5 overflow-x-auto"><span className="w-10 shrink-0 text-xs font-medium">{y}</span>{all.filter((p) => p.key.startsWith(y)).map((p) => { const on = keys.includes(p.key); return <button key={p.key} aria-pressed={on} aria-label={p.label} disabled={!on && keys.length >= MAX} className={`${pill(on)} disabled:opacity-35`} onClick={() => flip(p.key)}>{p.label.split("/")[0]}</button>; })}</div>)}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs">
          {g !== "month" && <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} /> Chỉ lấy những tháng mọi kỳ đều có số</label>}
          {g !== "month" && <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={avg} onChange={(e) => setAvg(e.target.checked)} /> Tính bình quân mỗi tháng</label>}
          {uneven && chosen.length > 1 && <span className="text-warn">{same ? `Có kỳ chưa đủ tháng nên đang so ${common.length} tháng đầu của mỗi kỳ.` : "Các kỳ dài khác nhau, tổng không so thẳng được. Nên bật một trong hai ô."}</span>}
        </div>
      </Card>
      {cols.length < 2 || !cur ? <p className="py-10 text-center text-sm text-muted">{cols.length < 2 ? "Chọn ít nhất 2 kỳ để so." : "Không có số cho bộ lọc này."}</p> : <>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Card title={cur.l.k} subtitle={cur.l.low ? "Cột thấp hơn là rẻ hơn" : undefined} right={<select className={selectCls} aria-label="Chỉ số" value={cur.l.k} onChange={(e) => setM(e.target.value)}>{lines.map((x) => <option key={x.l.k}>{x.l.k}</option>)}</select>}>
            <ComboChart labels height={280} xKey="t" fmt={cur.l.f} yWidth={76} data={cols.map((c, i) => ({ t: c.label, v: Number.isFinite(cur.v[i]) ? cur.v[i] : null }))} series={[{ key: "v", label: cur.l.k, color: accent(dark) }]} />
          </Card>
          <Card title="Chi theo nền tảng">
            <ComboChart height={280} xKey="t" data={cols.map((c) => { const p = groupBy(c.rows, (f) => f.platform); return { t: c.label, ...Object.fromEntries(PLATFORMS.map((x) => [x, (p.get(x)?.spend ?? 0) / (avg ? c.n : 1)])) }; })} series={PLATFORMS.filter((p) => cols.some((c) => c.rows.some((f) => f.platform === p))).map((p) => ({ key: p, label: p, color: platformColor(p, dark), stack: "s" }))} />
          </Card>
        </div>
        <Card className="mt-4" title="Đối chiếu từng chỉ số" subtitle="Dòng nhỏ là thay đổi so với cột mốc. Đơn giá: xanh là rẻ hơn.">
          <div className="overflow-x-auto"><table className="w-full text-sm">{head2("Chỉ số")}
            <tbody>{lines.map(({ l, v, h }) => [
              h && <tr key={h}><td className="sticky left-0 bg-card pb-1 pt-3 text-xs font-semibold text-muted">{h}</td><td colSpan={cols.length} /></tr>,
              <tr key={l.k} className="border-t border-line/70 text-right align-top"><td className="sticky left-0 bg-card py-1.5 pr-3 text-left">{l.k.replace(/^Đơn giá (?=.)/, "")}</td>{v.map((x, i) => <td key={i} className="tabular whitespace-nowrap px-3 py-1.5"><div className="font-medium">{Number.isFinite(x) && (x || l.pt) ? l.f(x) : "–"}</div>{i > 0 && (!x || !v[0] || !Number.isFinite(x) || !Number.isFinite(v[0]) ? gap : l.pt ? <Points a={x} b={v[0]} neutral={l.neutral} /> : <Delta cur={x} prev={v[0]} higherIsBetter={!l.low} neutral={l.neutral} />)}</td>)}</tr>])}</tbody></table></div>
        </Card>
        <Card className="mt-4" title="Thực chi từng nhãn hàng">
          <div className="overflow-x-auto"><table className="w-full text-sm">{head2("Nhãn hàng")}
            <tbody>{brands.map(({ b, v }) => <tr key={b} className="border-t border-line/70 text-right align-top"><td className="sticky left-0 bg-card py-1.5 pr-3 text-left">{b}</td>{v.map((x, i) => <td key={i} className="tabular whitespace-nowrap px-3 py-1.5"><div className="font-medium">{x ? vnd(x) : "–"}</div>{i > 0 && (x && v[0] ? <Delta cur={x} prev={v[0]} neutral /> : gap)}</td>)}</tr>)}</tbody></table></div>
        </Card>
      </>}
    </>
  );
}

/** ngày, GMV, lượt xem, đơn, người mua */
type D = [string, number, number, number, number];
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const lastYear = (d: string) => { const [y, m, x] = d.split("-").map(Number); return new Date(Date.UTC(y - 1, m - 1, m === 2 ? Math.min(x, 28) : x)).toISOString().slice(0, 10); };
const vn = (d: string) => d.split("-").reverse().join("/");
const dm = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;

function Days() {
  const { rows, error } = useSet<D>(["ttsdaily"]);
  const dark = useIsDark();
  const [a, setA] = useState<[string, string]>(["2026-11-01", "2026-11-30"]);
  const [mode, setMode] = useState<"yoy" | "prev" | "custom">("yoy");
  const [own, setOwn] = useState("2025-11-01");
  const [k, setK] = useState<1 | 3 | 4>(1);
  if (!rows) return <Loading error={error} />;
  const min = rows[0][0], max = rows.at(-1)![0];
  const n = Math.round((Date.parse(a[1]) - Date.parse(a[0])) / 864e5) + 1;
  const start = mode === "yoy" ? lastYear(a[0]) : mode === "prev" ? addDays(a[0], -n) : own;
  const by = new Map(rows.map((r) => [r[0], r]));
  const line = (from: string) => Array.from({ length: Math.max(n, 0) }, (_, i) => addDays(from, i));
  const get = (l: string[]) => l.map((d) => by.get(d)).filter((r): r is D => !!r);
  const da = line(a[0]), db = line(start), ra = get(da), rb = get(db);
  const la = `${vn(a[0])} – ${vn(a[1])}`, lb = `${vn(start)} – ${vn(addDays(start, n - 1))}`;
  const c = cmpColors(dark), names = { 1: "GMV", 3: "Đơn hàng", 4: "Người mua" } as const;
  const full = rb.length === n && ra.length === n;
  const T = (r: D[]) => ({ g: sumOf(r, (x) => x[1]), o: sumOf(r, (x) => x[3]) });
  const x = T(ra), y = T(rb);
  const stat: [string, number, number, (v: number) => string][] = [["GMV", x.g, y.g, vnd], ["Đơn hàng", x.o, y.o, fmtNum], ["GMV mỗi đơn", ratio(x.g, x.o), ratio(y.g, y.o), (v) => fmtVND(v)], ["GMV bình quân ngày", x.g / ra.length, y.g / rb.length, vnd]];
  const inp = `${selectCls} tabular`;
  return (
    <>
      <p className="mb-4 rounded-xl border border-warn/40 bg-warn/8 px-3 py-2 text-xs">Trong bộ file KPI, chỉ TikTok Shop có số từng ngày ({vn(min)} đến {vn(max)}). Chi tiêu và kết quả quảng cáo chỉ được ghi theo tháng, nên chưa so theo ngày được. Số TikTok Shop là toàn shop, không đổi theo bộ lọc nhãn hàng và nền tảng.</p>
      <Card title="Chọn khoảng ngày">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input type="date" aria-label="Từ ngày" className={inp} min={min} max={a[1]} value={a[0]} onChange={(e) => e.target.value && setA([e.target.value, a[1]])} /><span>đến</span>
          <input type="date" aria-label="Đến ngày" className={inp} min={a[0]} max={max} value={a[1]} onChange={(e) => e.target.value && setA([a[0], e.target.value])} />
          <span className="text-muted">so với</span>
          <select className={selectCls} aria-label="Cách chọn khoảng so sánh" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}><option value="yoy">Cùng ngày năm trước</option><option value="prev">Khoảng liền trước</option><option value="custom">Tự chọn ngày bắt đầu</option></select>
          {mode === "custom" && <input type="date" aria-label="Ngày bắt đầu khoảng so sánh" className={inp} min={min} max={max} value={own} onChange={(e) => e.target.value && setOwn(e.target.value)} />}
          <span className="text-xs text-muted">{n > 0 ? `${n} ngày mỗi bên` : ""}</span>
        </div>
        {n < 1 ? <p className="mt-2 text-xs text-bad">Ngày bắt đầu đang sau ngày kết thúc.</p> : !full && <p className="mt-2 text-xs text-warn">Có số {ra.length}/{n} ngày ở khoảng đang xem và {rb.length}/{n} ngày ở khoảng so sánh, nên không tính tăng giảm.</p>}
      </Card>
      {n > 0 && <>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{stat.map(([l, p, q, f]) => <div key={l} className="rounded-2xl border border-line bg-card p-4"><div className="text-xs text-muted">{l} TikTok Shop</div><div className="tabular mt-1 text-xl font-semibold md:text-2xl">{Number.isFinite(p) && ra.length ? f(p) : "–"}</div><div className="mt-1 text-xs text-muted">{rb.length ? `Khoảng so sánh: ${Number.isFinite(q) ? f(q) : "–"} ` : "Khoảng so sánh chưa có số"}{full && <Delta cur={p} prev={q} />}</div></div>)}</div>
        <Card className="mt-4" title={`${names[k]} TikTok Shop từng ngày`} subtitle="Hai khoảng xếp theo thứ tự ngày. Nhãn trục ghi ngày của cả hai." right={<select className={selectCls} aria-label="Chỉ số" value={k} onChange={(e) => setK(Number(e.target.value) as typeof k)}>{([1, 3, 4] as const).map((v) => <option key={v} value={v}>{names[v]}</option>)}</select>}>
          <ComboChart height={320} xKey="d" fmt={k === 1 ? undefined : fmtNum} data={da.map((d, i) => ({ d: `${dm(d)} | ${dm(db[i])}`, a: by.get(d)?.[k] ?? null, b: by.get(db[i])?.[k] ?? null }))} series={[{ key: "a", label: la, color: c.a, type: n > 7 ? "line" : "bar" }, { key: "b", label: lb, color: c.b, type: n > 7 ? "line" : "bar" }]} />
        </Card>
      </>}
    </>
  );
}
