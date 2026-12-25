"use client";
import { useMemo } from "react";
import { brandMatch, useData, useIsDark, useSlice } from "@/components/providers";
import { Card, Kpi, PageTitle } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { ComparePanel, PairChart } from "@/components/compare";
import { DataTable } from "@/components/table";
import { accent, SEQ_BLUE } from "@/lib/palette";
import { groupBy, monthLabel, ratio, sum } from "@/lib/kpi";
import { fmtDelta, fmtPct, fmtShort, fmtVND } from "@/lib/format";

export default function Budget() {
  const { core, s, facts } = useData();
  const { all, cur, on, pair, selLabel } = useSlice();
  const byT = useMemo(() => groupBy(all, (f) => f.t), [all]);
  const dark = useIsDark();
  const t = sum(cur);
  const M = useMemo(() => [...groupBy(cur, (f) => f.t)].sort((a, b) => a[0].localeCompare(b[0])), [cur]);
  const brands = [...groupBy(cur, (f) => f.brand)].sort((a, b) => b[1].spend - a[1].spend);
  const cell = groupBy(cur, (f) => `${f.brand}|${f.t}`);
  const max = Math.max(...[...cell.values()].map((x) => x.spend), 1);
  const bg = (v: number) => { const k = v / max; const c = SEQ_BLUE[Math.round(Math.sqrt(k) * 8)]; return { background: dark ? `color-mix(in oklab, ${c} ${15 + Math.sqrt(k) * 55}%, #191919)` : c, color: !dark && Math.sqrt(k) * 8 >= 6.5 ? "#fff" : undefined }; };
  const plan = core.plan.filter((x) => x[2] === "TOTAL" && brandMatch(s.brand, x[1]) && (x[5] ?? 0) > 0);
  const planT = plan.reduce((a, x) => a + (x[5] ?? 0), 0);
  const y26 = sum(facts.filter((f) => f.year === "2026" && brandMatch(s.brand, f.brand)));
  const dec25 = groupBy(facts.filter((f) => f.t === "2025-12"), (f) => f.brand);
  const vat = core.vat.filter((v) => cur.some((f) => f.t === v[0]));
  const allB = s.brand === "all" && s.platform === "all";
  return (
    <>
      <PageTitle title={`Ngân sách & kế hoạch · ${selLabel}`} desc="Ngân sách duyệt so với thực chi, theo tháng và nhãn hàng. Chưa gồm VAT trừ khi ghi rõ." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Ngân sách" value={fmtVND(t.budget, true)} hint={`${M.length} tháng`} />
        <Kpi label="Thực chi" value={fmtVND(t.spend, true)} hint={`Chênh ${fmtVND(t.spend - t.budget, true)}`} />
        <Kpi label="Thực chi gồm VAT" value={allB ? fmtVND(vat.reduce((a, v) => a + v[2], 0), true) : "–"} hint={allB ? `VAT ${fmtVND(vat.reduce((a, v) => a + v[2] - v[1], 0), true)}` : "Chỉ có ở mức tổng công ty"} />
        <Kpi label="Kế hoạch T12/2026" value={fmtVND(planT, true)} hint={`Cả năm 2026 ≈ ${fmtVND(y26.budget + planT, true)}`} />
      </div>
      <ComparePanel />
      <Card className="mt-4" title={on ? `Thực chi ${pair.labelA} và ${pair.labelB}` : "Ngân sách và thực chi theo tháng"} subtitle="VND">
        {on ? <PairChart height={300} get={(m) => byT.get(m)?.spend} /> : <ComboChart height={300} labels={M.length <= 3} data={M.map(([k, x]) => ({ t: monthLabel(k), b: x.budget, s: x.spend }))} xKey="t" series={[{ key: "b", label: "Ngân sách", color: dark ? "#5a5d63" : "#b4bac3" }, { key: "s", label: "Thực chi", color: accent(dark) }]} />}
      </Card>
      <Card className="mt-4" title="Thực chi từng nhãn hàng theo tháng" subtitle="Triệu đồng. Ô đậm là chi nhiều. Ô có dấu ▲ chi vượt ngân sách trên 10%, ▼ chi thiếu trên 10%.">
        <div className="overflow-x-auto rounded-lg border border-line"><table className="border-collapse text-xs">
          <thead className="bg-card-2 text-muted"><tr><th className="sticky left-0 z-10 bg-card-2 px-3 py-2 text-left font-medium">Nhãn hàng</th>{M.map(([k]) => <th key={k} className="whitespace-nowrap px-1.5 font-medium">{monthLabel(k)}</th>)}<th className="px-3 text-right font-semibold text-ink">Tổng</th></tr></thead>
          <tbody>{brands.map(([b, x]) => <tr key={b}><td className="sticky left-0 z-10 whitespace-nowrap bg-card px-3 py-1">{b}</td>{M.map(([k]) => { const c = cell.get(`${b}|${k}`); const d = c ? ratio(c.spend, c.budget) - 1 : 0; return <td key={k} className="tabular whitespace-nowrap border border-card px-1.5 py-1 text-right" style={c?.spend ? bg(c.spend) : undefined} title={c ? `${b} ${monthLabel(k)}: chi ${fmtVND(c.spend)} / ngân sách ${fmtVND(c.budget)}` : undefined}>{c?.spend ? <>{(c.spend / 1e6).toFixed(0)}{d > 0.1 ? "▲" : d < -0.1 ? "▼" : ""}</> : <span className="text-muted">·</span>}</td>; })}<td className="tabular px-3 text-right font-semibold">{(x.spend / 1e6).toFixed(0)}</td></tr>)}</tbody>
          <tfoot className="border-t-2 border-line bg-card-2 font-semibold"><tr><td className="sticky left-0 bg-card-2 px-3 py-1.5">Tổng</td>{M.map(([k, x]) => <td key={k} className="tabular px-1.5 text-right">{(x.spend / 1e6).toFixed(0)}</td>)}<td className="tabular px-3 text-right">{(t.spend / 1e6).toFixed(0)}</td></tr></tfoot>
        </table></div>
      </Card>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Chênh lệch theo tháng" subtitle="Thực chi trừ ngân sách">
          <DataTable file="ngan-sach-thang.csv" maxH="420px" rows={[...M].reverse()} id={(x) => x[0]} cols={[
            { key: "t", label: "Tháng", value: (x) => x[0], cell: (x) => monthLabel(x[0]) },
            { key: "b", label: "Ngân sách", num: true, value: (x) => x[1].budget, cell: (x) => fmtVND(x[1].budget, true) },
            { key: "s", label: "Thực chi", num: true, value: (x) => x[1].spend, cell: (x) => fmtVND(x[1].spend, true) },
            { key: "d", label: "Chênh", num: true, value: (x) => x[1].spend - x[1].budget, cell: (x) => fmtShort(x[1].spend - x[1].budget) },
            { key: "p", label: "Giải ngân", num: true, value: (x) => ratio(x[1].spend, x[1].budget), cell: (x) => fmtPct(ratio(x[1].spend, x[1].budget)) },
            { key: "k", label: "Đạt KPI", num: true, value: (x) => ratio(x[1].hit, x[1].items), cell: (x) => `${x[1].hit}/${x[1].items}` },
          ]} />
        </Card>
        <Card title="Kế hoạch tháng 12/2026" subtitle="Lấy từ sheet “KPI CHI TIẾT 2026”. Số thực hiện chờ báo cáo kết thúc tháng.">
          <DataTable file="ke-hoach-t12-2026.csv" maxH="420px" rows={plan} id={(x) => x[1]} sort={{ key: "p", desc: true }} footer={{ b: "Tổng", p: fmtVND(planT, true), l: fmtVND(plan.reduce((a, x) => a + (dec25.get(x[1])?.spend ?? 0), 0), true) }} cols={[
            { key: "b", label: "Nhãn hàng", value: (x) => x[1] },
            { key: "p", label: "Ngân sách T12/26", num: true, value: (x) => x[5], cell: (x) => fmtVND(x[5] ?? NaN, true) },
            { key: "l", label: "Thực chi T12/25", num: true, value: (x) => dec25.get(x[1])?.spend ?? null, cell: (x) => (dec25.get(x[1]) ? fmtVND(dec25.get(x[1])!.spend, true) : "–") },
            { key: "g", label: "Thay đổi", num: true, value: (x) => ratio(x[5] ?? NaN, dec25.get(x[1])?.spend ?? NaN) - 1, cell: (x) => (dec25.get(x[1])?.spend ? fmtDelta((x[5] ?? 0) / dec25.get(x[1])!.spend - 1) : "mới") },
          ]} />
          {s.platform !== "all" && <p className="mt-2 text-xs text-muted">Bảng này không lọc theo nền tảng.</p>}
        </Card>
      </div>
    </>
  );
}
