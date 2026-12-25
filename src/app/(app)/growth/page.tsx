"use client";
import { useState } from "react";
import { useData, useIsDark, useSlice } from "@/components/providers";
import { Card, Delta, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { ComparePanel } from "@/components/compare";
import { DataTable } from "@/components/table";
import { yearColor } from "@/lib/palette";
import { channelLabel, COST_ROWS, groupBy, metricLabel, ratio, sum, unitCost, YEARS } from "@/lib/kpi";
import { fmtCost, fmtDelta, fmtNum, fmtPct, fmtShort, fmtVND } from "@/lib/format";

export default function Growth() {
  const { s } = useData();
  const { all, pair, on, sel } = useSlice();
  const dark = useIsDark();
  const [i, setI] = useState(0);
  const [what, setWhat] = useState<"cost" | "actual" | "spend">("cost");
  // năm đang chọn + năm của kỳ so sánh; tháng theo bộ lọc
  const ys = YEARS.filter((y) => s.years.includes(y) || pair.b.some((t) => t.startsWith(y)));
  const months = [...new Set([...sel, ...(on ? pair.b : [])].map((t) => Number(t.slice(5))))].sort((a, b) => a - b);
  const lastHas = new Set(all.filter((f) => f.year === ys.at(-1)).map((f) => f.month));
  const eq = months.filter((m) => lastHas.has(m));
  const span = eq.length === 0 ? "–" : eq.length === 1 ? `T${eq[0]}` : eq.at(-1)! - eq[0] === eq.length - 1 ? `T${eq[0]}–T${eq.at(-1)}` : eq.map((m) => `T${m}`).join(", ");
  const Yall = ys.map((y) => all.filter((f) => f.year === y && months.includes(f.month)));
  const Y = Yall.map((f) => f.filter((x) => eq.includes(x.month)));
  const rows = COST_ROWS.map((r) => ({ r, v: Y.map((f) => unitCost(f, r.channel, r.metric)) })).filter((x) => x.v.some((q) => q.actual > 0));
  const row = rows[Math.min(i, rows.length - 1)] ?? null;
  const line = row ? months.map((m) => ({ m: `T${m}`, ...Object.fromEntries(ys.map((y, j) => { const u = unitCost(Yall[j].filter((f) => f.month === m), row.r.channel, row.r.metric); return [y, u.actual ? u[what] : null]; })) })) : [];
  const spendLine = months.map((m) => ({ m: `T${m}`, ...Object.fromEntries(ys.map((y, j) => [y, sum(Yall[j].filter((f) => f.month === m)).spend || null])) }));
  const series = ys.map((y) => ({ key: y, label: y, color: yearColor(y, dark), type: months.length > 3 ? ("line" as const) : ("bar" as const) }));
  const G = Y.map((f) => groupBy(f, (x) => x.brand));
  const brands = [...new Set(G.flatMap((m) => [...m.keys()]))].map((b) => ({ b, v: G.map((m) => m.get(b)) })).filter((x) => x.v.some((q) => q?.spend));
  type R = (typeof rows)[number]; type Q = (typeof brands)[number];
  const steps = ys.slice(1).map((y, j) => ({ y, p: ys[j], j: j + 1, l: `${y.slice(2)}/${ys[j].slice(2)}` }));
  return (
    <>
      <PageTitle title="Tăng trưởng & đơn giá" desc={`Đang xem ${ys.join(", ")}. Bảng bên dưới chỉ cộng ${span} ở mọi năm để so đúng cùng kỳ.`} />
      <ComparePanel />
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Nhịp chi theo tháng" subtitle="VND, theo bộ lọc nhãn hàng và nền tảng"><ComboChart data={spendLine} xKey="m" series={series} /></Card>
        <Card title="Đơn giá và kết quả theo tháng" right={<div className="flex flex-wrap gap-2"><select className={selectCls} aria-label="Hạng mục" value={i} onChange={(e) => setI(Number(e.target.value))}>{rows.map((x, j) => <option key={j} value={j}>{channelLabel[x.r.channel]} · {metricLabel[x.r.metric]}</option>)}</select><select className={selectCls} aria-label="Chỉ số" value={what} onChange={(e) => setWhat(e.target.value as typeof what)}><option value="cost">Đơn giá</option><option value="actual">Kết quả</option><option value="spend">Chi</option></select></div>}>
          <ComboChart data={line} xKey="m" series={series} fmt={what === "cost" ? fmtCost : fmtShort} yWidth={66} />
        </Card>
      </div>
      <Card className="mt-4" title={`Kết quả, chi và đơn giá từng hạng mục · ${span}`} subtitle="Đơn giá Facebook lấy tổng chi Facebook chia cho từng chỉ số (đúng cách file gốc tính), nên ba dòng Facebook không cộng lại với nhau được.">
        <DataTable file="tang-truong-hang-muc.csv" rows={rows} id={(x) => x.r.channel + x.r.metric} cols={[
          { key: "n", label: "Hạng mục", value: (x) => `${channelLabel[x.r.channel]} · ${metricLabel[x.r.metric]}` },
          ...ys.map((y, j) => ({ key: `a${y}`, label: `Kết quả ${y}`, num: true, value: (x: R) => x.v[j].actual || null, cell: (x: R) => (x.v[j].actual ? fmtNum(x.v[j].actual) : "–") })),
          ...steps.map((q) => ({ key: `ga${q.y}`, label: q.l, num: true, value: (x: R) => ratio(x.v[q.j].actual, x.v[q.j - 1].actual) - 1, cell: (x: R) => <Delta cur={x.v[q.j].actual || NaN} prev={x.v[q.j - 1].actual} /> })),
          ...ys.map((y, j) => ({ key: `s${y}`, label: `Chi ${y}`, num: true, value: (x: R) => x.v[j].spend || null, cell: (x: R) => (x.v[j].spend ? fmtVND(x.v[j].spend, true) : "–") })),
          ...ys.map((y, j) => ({ key: `c${y}`, label: `Đơn giá ${y}`, num: true, value: (x: R) => (x.v[j].actual ? x.v[j].cost : null), cell: (x: R) => (x.v[j].actual ? fmtCost(x.v[j].cost) : "–") })),
          ...steps.map((q) => ({ key: `gc${q.y}`, label: q.l, num: true, value: (x: R) => ratio(x.v[q.j].cost, x.v[q.j - 1].cost) - 1, cell: (x: R) => <Delta cur={x.v[q.j].actual ? x.v[q.j].cost : NaN} prev={x.v[q.j - 1].actual ? x.v[q.j - 1].cost : NaN} higherIsBetter={false} /> })),
        ]} />
      </Card>
      <Card className="mt-4" title={`Nhãn hàng · ${span}`} subtitle="Vài nhãn hàng năm 2024 chưa tách riêng nên không có số cùng kỳ. Chi tiết ở trang Đối soát số liệu.">
        <DataTable file="tang-truong-nhan-hang.csv" rows={brands} id={(x) => x.b} sort={{ key: `s${ys.at(-1)}`, desc: true }} cols={[
          { key: "b", label: "Nhãn hàng", value: (x) => x.b },
          ...ys.map((y, j) => ({ key: `s${y}`, label: `Chi ${y}`, num: true, value: (x: Q) => x.v[j]?.spend || null, cell: (x: Q) => (x.v[j]?.spend ? fmtVND(x.v[j]!.spend, true) : "–") })),
          ...steps.map((q) => ({ key: `g${q.y}`, label: q.l, num: true, value: (x: Q) => ratio(x.v[q.j]?.spend || NaN, x.v[q.j - 1]?.spend || NaN) - 1, cell: (x: Q) => (x.v[q.j]?.spend && x.v[q.j - 1]?.spend ? fmtDelta(x.v[q.j]!.spend / x.v[q.j - 1]!.spend - 1) : "–") })),
          ...ys.map((y, j) => ({ key: `h${y}`, label: `Đạt KPI ${y}`, num: true, value: (x: Q) => (x.v[j]?.items ? x.v[j]!.hit / x.v[j]!.items : null), cell: (x: Q) => (x.v[j]?.items ? fmtPct(x.v[j]!.hit / x.v[j]!.items, 0) : "–") })),
        ]} />
      </Card>
    </>
  );
}
