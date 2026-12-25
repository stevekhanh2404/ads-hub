"use client";
import { useMemo, useState } from "react";
import { useIsDark, useSlice } from "@/components/providers";
import { Card, Delta, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { DataTable } from "@/components/table";
import { yearColor } from "@/lib/palette";
import { channelLabel, COST_ROWS, groupBy, metricLabel, ratio, sum, unitCost, YEARS } from "@/lib/kpi";
import { fmtCost, fmtDelta, fmtNum, fmtPct, fmtShort, fmtVND } from "@/lib/format";

export default function Growth() {
  const { same, last, span, months } = useSlice();
  const dark = useIsDark();
  const [i, setI] = useState(0);
  const [what, setWhat] = useState<"cost" | "actual" | "spend">("cost");
  const Y = useMemo(() => YEARS.map((y) => same.filter((f) => f.year === y)), [same]);
  const rows = COST_ROWS.map((r) => ({ r, v: Y.map((f) => unitCost(f, r.channel, r.metric)) })).filter((x) => x.v.some((q) => q.actual > 0));
  const sel = rows[Math.min(i, rows.length - 1)] ?? null;
  const line = sel ? months.map((m) => ({ m: `T${m}`, ...Object.fromEntries(YEARS.map((y, j) => { const u = unitCost(Y[j].filter((f) => f.month === m), sel.r.channel, sel.r.metric); return [y, u.actual ? u[what] : null]; })) })) : [];
  const spendLine = months.map((m) => ({ m: `T${m}`, ...Object.fromEntries(YEARS.map((y, j) => [y, sum(Y[j].filter((f) => f.month === m)).spend || null])) }));
  const series = YEARS.map((y) => ({ key: y, label: y, color: yearColor(y, dark), type: "line" as const }));
  const B = Y.map((f) => groupBy(f, (x) => x.brand));
  const brands = [...new Set(B.flatMap((m) => [...m.keys()]))].map((b) => ({ b, v: B.map((m) => m.get(b)) }));
  return (
    <>
      <PageTitle title="Tăng trưởng & đơn giá" desc={`Mọi so sánh đều cùng kỳ ${span}, vì ${last} chưa có tháng 12.`} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Nhịp chi theo tháng, ba năm" subtitle="VND, theo bộ lọc nhãn hàng và nền tảng"><ComboChart data={spendLine} xKey="m" series={series} /></Card>
        <Card title="Đơn giá và kết quả theo tháng" right={<div className="flex flex-wrap gap-2"><select className={selectCls} aria-label="Hạng mục" value={i} onChange={(e) => setI(Number(e.target.value))}>{rows.map((x, j) => <option key={j} value={j}>{channelLabel[x.r.channel]} · {metricLabel[x.r.metric]}</option>)}</select><select className={selectCls} aria-label="Chỉ số" value={what} onChange={(e) => setWhat(e.target.value as typeof what)}><option value="cost">Đơn giá</option><option value="actual">Kết quả</option><option value="spend">Chi</option></select></div>}>
          <ComboChart data={line} xKey="m" series={series} fmt={what === "cost" ? fmtCost : fmtShort} yWidth={66} />
        </Card>
      </div>
      <Card className="mt-4" title={`Kết quả, chi và đơn giá từng hạng mục · ${span}`} subtitle="Đơn giá Facebook lấy tổng chi Facebook chia cho từng chỉ số (đúng cách file gốc tính), nên ba dòng Facebook không cộng lại với nhau được.">
        <DataTable file="tang-truong-hang-muc.csv" rows={rows} id={(x) => x.r.channel + x.r.metric} cols={[
          { key: "n", label: "Hạng mục", value: (x) => `${channelLabel[x.r.channel]} · ${metricLabel[x.r.metric]}` },
          ...YEARS.map((y, j) => ({ key: `a${y}`, label: `Kết quả ${y}`, num: true, value: (x: (typeof rows)[number]) => x.v[j].actual || null, cell: (x: (typeof rows)[number]) => (x.v[j].actual ? fmtNum(x.v[j].actual) : "–") })),
          { key: "ga", label: "26/25", num: true, value: (x) => ratio(x.v[2].actual, x.v[1].actual) - 1, cell: (x) => <Delta cur={x.v[2].actual} prev={x.v[1].actual} /> },
          ...YEARS.map((y, j) => ({ key: `s${y}`, label: `Chi ${y}`, num: true, value: (x: (typeof rows)[number]) => x.v[j].spend || null, cell: (x: (typeof rows)[number]) => (x.v[j].spend ? fmtVND(x.v[j].spend, true) : "–") })),
          ...YEARS.map((y, j) => ({ key: `c${y}`, label: `Đơn giá ${y}`, num: true, value: (x: (typeof rows)[number]) => (x.v[j].actual ? x.v[j].cost : null), cell: (x: (typeof rows)[number]) => (x.v[j].actual ? fmtCost(x.v[j].cost) : "–") })),
          { key: "gc", label: "26/25", num: true, value: (x) => ratio(x.v[2].cost, x.v[1].cost) - 1, cell: (x) => <Delta cur={x.v[2].actual ? x.v[2].cost : NaN} prev={x.v[1].actual ? x.v[1].cost : NaN} higherIsBetter={false} /> },
        ]} />
      </Card>
      <Card className="mt-4" title={`Nhãn hàng qua ba năm · ${span}`} subtitle="Vài nhãn hàng năm 2024 chưa tách riêng nên không có số cùng kỳ. Chi tiết ở trang Đối soát số liệu.">
        <DataTable file="tang-truong-nhan-hang.csv" rows={brands} id={(x) => x.b} sort={{ key: "s2026", desc: true }} cols={[
          { key: "b", label: "Nhãn hàng", value: (x) => x.b },
          ...YEARS.map((y, j) => ({ key: `s${y}`, label: `Chi ${y}`, num: true, value: (x: (typeof brands)[number]) => x.v[j]?.spend || null, cell: (x: (typeof brands)[number]) => (x.v[j]?.spend ? fmtVND(x.v[j]!.spend, true) : "–") })),
          { key: "g1", label: "25/24", num: true, value: (x) => ratio(x.v[1]?.spend ?? NaN, x.v[0]?.spend ?? NaN) - 1, cell: (x) => (x.v[0]?.spend && x.v[1]?.spend ? fmtDelta(x.v[1].spend / x.v[0].spend - 1) : "–") },
          { key: "g2", label: "26/25", num: true, value: (x) => ratio(x.v[2]?.spend ?? NaN, x.v[1]?.spend ?? NaN) - 1, cell: (x) => (x.v[1]?.spend && x.v[2]?.spend ? fmtDelta(x.v[2].spend / x.v[1].spend - 1) : "–") },
          ...YEARS.map((y, j) => ({ key: `h${y}`, label: `Đạt KPI ${y}`, num: true, value: (x: (typeof brands)[number]) => (x.v[j]?.items ? x.v[j]!.hit / x.v[j]!.items : null), cell: (x: (typeof brands)[number]) => (x.v[j]?.items ? fmtPct(x.v[j]!.hit / x.v[j]!.items, 0) : "–") })),
        ]} />
      </Card>
    </>
  );
}
