"use client";
import { useMemo, useState } from "react";
import { useIsDark, useSet, useSlice } from "@/components/providers";
import { Card, Kpi, Loading, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { PairChart, sumOf } from "@/components/compare";
import { DataTable } from "@/components/table";
import { accent } from "@/lib/palette";
import { monthLabel, ratio } from "@/lib/kpi";
import { fmtCost, fmtNum, fmtShort, fmtVND } from "@/lib/format";

/** tháng, sheet, bài, chiến dịch, reach, hiển thị, click, tương tác, chi, xem 3s, xem 100% */
type P = [string, string, string | null, string, number | null, number | null, number | null, number | null, number, number | null, number | null];
const NAME: [RegExp, string][] = [[/lẩu thái/i, "Lẩu Thái"], [/xốt vang/i, "Bò Kho Xốt Vang"], [/bò kho/i, "Bò Kho"], [/gcnm|gà chiên/i, "Gà Chiên Nước Mắm"], [/thịt kho/i, "Thịt Kho Tàu"], [/muối ớt/i, "Nướng Muối Ớt"], [/sa tế/i, "Sa Tế, Kim Chi (SP mới)"], [/miền trung/i, "Vị Xưa miền Trung"], [/miền tây/i, "Gia Vị miền Tây"], [/onepro/i, "Bài ONEPRO"], [/mới/i, "Sản phẩm mới 2024"], [/gia vị/i, "Gia Vị (SPĐT 2024)"]];
const nameOf = (g: string) => NAME.find(([r]) => r.test(g))?.[1] ?? g;

export default function Products() {
  const { inSel, inA, inB, pair, on, multi, selLabel } = useSlice();
  const keep = on ? inA : inSel;
  const dark = useIsDark();
  const { rows, error } = useSet<P>(["products"]);
  const [g, setG] = useState("all");
  const base = useMemo(() => (rows ?? []).filter((r) => keep(r[0])), [rows, keep]);
  const list = g === "all" ? base : base.filter((r) => nameOf(r[1]) === g);
  if (!rows) return <Loading error={error} />;
  const by = new Map<string, { n: number; s: number; r: number; c: number; e: number; m: Set<string> }>();
  for (const r of base) { const k = nameOf(r[1]); const o = by.get(k) ?? { n: 0, s: 0, r: 0, c: 0, e: 0, m: new Set() }; o.n++; o.s += r[8]; o.r += r[4] ?? 0; o.c += r[6] ?? 0; o.e += r[7] ?? 0; o.m.add(r[0]); by.set(k, o); }
  const B = [...by].sort((a, b) => b[1].s - a[1].s);
  // một chiến dịch có thể nằm ở hai sheet (vd. SPĐT Gia Vị và Bài ONEPRO): tổng chỉ tính một lần
  const dedupe = (l: P[]) => { const seen = new Set<string>(); return l.filter((r) => { const k = `${r[0]}|${r[3]}|${r[8]}`; return seen.has(k) ? false : (seen.add(k), true); }); };
  const uniq = dedupe(list), old = multi ? [] : dedupe(rows.filter((r) => inB(r[0]) && (g === "all" || nameOf(r[1]) === g)));
  const mon = new Map<string, number>(); for (const r of uniq) mon.set(r[0], (mon.get(r[0]) ?? 0) + r[8]);
  const tot = (l: P[]) => ({ s: sumOf(l, (r) => r[8]), r: sumOf(l, (r) => r[4]), c: sumOf(l, (r) => r[6]), e: sumOf(l, (r) => r[7]) });
  const T = tot(uniq), O = tot(old), vs = old.length ? pair.labelB : undefined;
  const d = (x: number, y: number, h: string, cost = true) => (vs ? { cur: x, prev: y, vs, ...(cost ? { higherIsBetter: false } : { neutral: true }) } : { hint: h });
  return (
    <>
      <PageTitle title={`Sản phẩm đặc trưng · ${on ? pair.labelA : selLabel}`} desc="Các sheet SPĐT, sản phẩm mới và Vị Xưa miền Trung. Đây là phần tách riêng của quảng cáo Facebook, tiền ở đây đã nằm trong tổng chi Facebook." right={<select className={selectCls} aria-label="Sản phẩm" value={g} onChange={(e) => setG(e.target.value)}><option value="all">Mọi sản phẩm</option>{B.map(([k]) => <option key={k}>{k}</option>)}</select>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Kpi label="Chi" value={fmtVND(T.s, true)} {...d(T.s, O.s, `${fmtNum(uniq.length)} chiến dịch × tháng${uniq.length < list.length ? `, đã bỏ ${list.length - uniq.length} dòng trùng giữa các sheet` : ""}`, false)} /><Kpi label="Đơn giá reach" value={fmtCost(ratio(T.s, T.r))} {...d(ratio(T.s, T.r), ratio(O.s, O.r), `${fmtNum(T.r)} reach`)} /><Kpi label="Đơn giá tương tác" value={fmtCost(ratio(T.s, T.e))} {...d(ratio(T.s, T.e), ratio(O.s, O.e), `${fmtNum(T.e)} tương tác`)} /><Kpi label="Đơn giá click" value={fmtCost(ratio(T.s, T.c))} {...d(ratio(T.s, T.c), ratio(O.s, O.c), `${fmtNum(T.c)} click`)} /></div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={g === "all" ? "Chi theo tháng" : `Chi theo tháng · ${g}`}>{on ? <PairChart get={(t) => sumOf(dedupe(rows.filter((r) => r[0] === t && (g === "all" || nameOf(r[1]) === g))), (r) => r[8]) || null} /> : <ComboChart data={[...mon].sort((a, b) => a[0].localeCompare(b[0])).map(([t, v]) => ({ t: monthLabel(t), v }))} xKey="t" series={[{ key: "v", label: "Chi", color: accent(dark) }]} fmt={fmtShort} />}</Card>
        <Card title="So sánh sản phẩm"><DataTable file="san-pham.csv" maxH="300px" rows={B} id={(x) => x[0]} cols={[
          { key: "n", label: "Sản phẩm", value: (x) => x[0] }, { key: "m", label: "Số tháng", num: true, value: (x) => x[1].m.size }, { key: "s", label: "Chi", num: true, value: (x) => x[1].s, cell: (x) => fmtVND(x[1].s, true) },
          { key: "r", label: "đ/reach", num: true, value: (x) => ratio(x[1].s, x[1].r), cell: (x) => fmtCost(ratio(x[1].s, x[1].r)) }, { key: "e", label: "đ/tương tác", num: true, value: (x) => ratio(x[1].s, x[1].e), cell: (x) => fmtCost(ratio(x[1].s, x[1].e)) }, { key: "c", label: "đ/click", num: true, value: (x) => ratio(x[1].s, x[1].c), cell: (x) => fmtCost(ratio(x[1].s, x[1].c)) },
        ]} /></Card>
      </div>
      <Card className="mt-4" title="Từng chiến dịch"><DataTable file="san-pham-chien-dich.csv" rows={list} id={(_, i) => String(i)} sort={{ key: "s", desc: true }} cols={[
        { key: "t", label: "Tháng", value: (r) => r[0], cell: (r) => monthLabel(r[0]) }, { key: "g", label: "Sản phẩm", value: (r) => nameOf(r[1]), cell: (r) => <span className="whitespace-nowrap">{nameOf(r[1])}</span> }, { key: "n", label: "Chiến dịch", value: (r) => r[3], width: "min-w-72 max-w-md" },
        { key: "s", label: "Chi", num: true, value: (r) => r[8], cell: (r) => fmtNum(r[8]) }, { key: "r", label: "Reach", num: true, value: (r) => r[4], cell: (r) => fmtNum(r[4] ?? NaN) }, { key: "e", label: "Tương tác", num: true, value: (r) => r[7], cell: (r) => fmtNum(r[7] ?? NaN) }, { key: "c", label: "Click", num: true, value: (r) => r[6], cell: (r) => fmtNum(r[6] ?? NaN) },
        { key: "v3", label: "Xem 3 giây", num: true, value: (r) => r[9], cell: (r) => fmtNum(r[9] ?? NaN) }, { key: "v", label: "Xem hết", num: true, value: (r) => r[10], cell: (r) => fmtNum(r[10] ?? NaN) },
      ]} /></Card>
    </>
  );
}
