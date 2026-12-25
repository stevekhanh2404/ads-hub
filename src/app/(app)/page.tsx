"use client";
import Link from "next/link";
import { useMemo } from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { useData, useIsDark, useSlice } from "@/components/providers";
import { Card, Delta, hitTone, Kpi, PageTitle } from "@/components/ui";
import { ComboChart, Donut } from "@/components/charts";
import { accent, chartChrome, PLATFORMS, platformColor, yearColor } from "@/lib/palette";
import { channelLabel, COST_ROWS, groupBy, metricLabel, monthLabel, ratio, sum, unitCost, YEARS } from "@/lib/kpi";
import { buildInsights } from "@/lib/insights";
import { fmtCost, fmtNum, fmtPct, fmtShort, fmtVND } from "@/lib/format";

const TONE = { good: { I: CircleCheck, c: "text-good" }, warn: { I: CircleAlert, c: "text-warn" }, info: { I: Info, c: "text-accent" } };

export default function Overview() {
  const { core, s } = useData();
  const { cur, same, last, prev, span, hasPrev } = useSlice();
  const dark = useIsDark();
  const A = same.filter((f) => f.year === last), B = same.filter((f) => f.year === prev);
  const a = sum(A), b = sum(B);
  const vs = `${span}/${prev}`;
  const insights = useMemo(() => buildInsights(same, last, prev, span), [same, last, prev, span]);

  const monthly = useMemo(() => {
    const t = groupBy(cur, (f) => f.t), p = groupBy(cur, (f) => `${f.t}|${f.platform}`);
    return [...t.keys()].sort().map((k) => ({ t: monthLabel(k), budget: t.get(k)!.budget, ...Object.fromEntries(PLATFORMS.map((x) => [x, p.get(`${k}|${x}`)?.spend ?? 0])) }));
  }, [cur]);
  const plats = PLATFORMS.filter((p) => cur.some((f) => f.platform === p));

  const yearsRow = YEARS.filter((y) => s.years.includes(y)).map((y) => {
    const full = sum(cur.filter((f) => f.year === y)), eq = sum(same.filter((f) => f.year === y));
    const n = new Set(cur.filter((f) => f.year === y).map((f) => f.t)).size;
    return { y, full, eq, n };
  });
  const byP = groupBy(A, (f) => f.platform);
  const byB = groupBy(A, (f) => f.brand), byBp = groupBy(B, (f) => f.brand);
  const brands = [...byB].sort((x, y) => y[1].spend - x[1].spend);
  const costs = COST_ROWS.map((r) => ({ r, v: YEARS.map((y) => unitCost(same.filter((f) => f.year === y), r.channel, r.metric)) })).filter((x) => x.v[YEARS.indexOf(last)].actual > 0);

  const sales = useMemo(() => {
    const m = new Map<string, { sp: number; tt: number }>();
    for (const x of core.shopee) { const k = m.get(x[0]) ?? { sp: 0, tt: 0 }; k.sp += x[5]; m.set(x[0], k); }
    for (const x of core.tts) { const k = m.get(x[0]) ?? { sp: 0, tt: 0 }; k.tt += x[1]; m.set(x[0], k); }
    return [...m].sort((x, y) => x[0].localeCompare(y[0])).filter(([k]) => k >= "2025-09").map(([k, v]) => ({ t: monthLabel(k), sp: v.sp, tt: v.tt }));
  }, [core]);

  return (
    <>
      <PageTitle title="Tổng quan KPI Digital" desc={`Thẻ số so ${span}/${last} với cùng kỳ ${vs}, để năm chưa đủ 12 tháng không bị so lệch. Chưa gồm VAT.`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        <Kpi label={`Ngân sách ${span}/${last}`} value={fmtVND(a.budget, true)} cur={a.budget} prev={b.budget} vs={vs} neutral />
        <Kpi label={`Thực chi ${span}/${last}`} value={fmtVND(a.spend, true)} cur={a.spend} prev={b.spend} vs={vs} neutral />
        <Kpi label="Giải ngân (chi ÷ ngân sách)" value={fmtPct(ratio(a.spend, a.budget))} hint={hasPrev && b.budget ? `Cùng kỳ ${fmtPct(ratio(b.spend, b.budget))}` : undefined} />
        <Kpi label="Hạng mục đạt KPI" value={`${a.hit}/${a.items}`} hint={`${fmtPct(ratio(a.hit, a.items), 0)}${b.items ? ` · cùng kỳ ${fmtPct(ratio(b.hit, b.items), 0)}` : ""}`} />
        <Kpi label="Tổng thực hiện ÷ KPI (cách tính trong file)" value={fmtPct(ratio(a.actual, a.kpi))} hint={b.kpi ? `Cùng kỳ ${fmtPct(ratio(b.actual, b.kpi))}` : undefined} />
        <Kpi label="Số nhãn hàng có chạy" value={String([...byB.values()].filter((x) => x.spend > 0).length)} hint={b.items ? `Cùng kỳ ${[...byBp.values()].filter((x) => x.spend > 0).length}` : undefined} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Chi theo tháng và ngân sách được duyệt" subtitle="Cột chồng = chi thực tế theo nền tảng · đường nét đứt = ngân sách · VND">
          <ComboChart data={monthly} xKey="t" height={320} series={[...plats.map((p) => ({ key: p, label: p, color: platformColor(p, dark), stack: "s" })), { key: "budget", label: "Ngân sách", color: chartChrome(dark).plan, type: "line" as const, dash: true }]} />
        </Card>
        <Card title="Đọc nhanh" subtitle={`Tính từ số trong bộ lọc · ${span}/${last} so ${vs}`}>
          <ul className="space-y-3">
            {insights.map((x) => { const { I, c } = TONE[x.tone]; return <li key={x.head} className="flex gap-2.5 text-sm"><I size={17} className={`mt-0.5 shrink-0 ${c}`} aria-hidden /><div><div className="font-medium">{x.head}</div><p className="text-xs leading-relaxed text-muted">{x.body}</p></div></li>; })}
            {!insights.length && <li className="text-sm text-muted">Bộ lọc này không có số cho {span}/{last}.</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Ba năm đặt cạnh nhau" subtitle={`Cột “cùng kỳ” chỉ lấy ${span} ở mọi năm`} right={<Link className="text-xs text-accent" href="/growth">Phân tích tăng trưởng →</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Năm</th><th className="font-medium">Ngân sách</th><th className="font-medium">Thực chi</th><th className="font-medium">Giải ngân</th><th className="font-medium">Đạt KPI</th><th className="font-medium">Chi cùng kỳ</th><th className="font-medium">Tăng cùng kỳ</th></tr></thead>
              <tbody>{yearsRow.map((r) => { const p = same.length ? sum(same.filter((f) => f.year === String(Number(r.y) - 1))) : null; return (
                <tr key={r.y} className="border-t border-line text-right">
                  <td className="py-2.5 text-left"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: yearColor(r.y, dark) }} /><b>{r.y}</b> <span className="text-xs text-muted">{r.n} tháng</span></td>
                  <td className="tabular">{fmtVND(r.full.budget, true)}</td><td className="tabular font-medium">{fmtVND(r.full.spend, true)}</td><td className="tabular">{fmtPct(ratio(r.full.spend, r.full.budget))}</td>
                  <td className="tabular">{fmtPct(ratio(r.full.hit, r.full.items), 0)}</td><td className="tabular">{fmtVND(r.eq.spend, true)}</td><td>{p && p.spend ? <Delta cur={r.eq.spend} prev={p.spend} neutral /> : <span className="text-xs text-muted">mốc đầu</span>}</td>
                </tr>); })}</tbody>
            </table>
          </div>
          <div className="mt-3"><ComboChart data={yearsRow.map((r) => ({ y: r.y, b: r.eq.budget, s: r.eq.spend }))} xKey="y" height={210} labels series={[{ key: "b", label: `Ngân sách ${span}`, color: dark ? "#5a5d63" : "#b4bac3" }, { key: "s", label: `Thực chi ${span}`, color: accent(dark) }]} /></div>
        </Card>
        <Card title={`Chi theo nền tảng · ${span}/${last}`}>
          <Donut center="thực chi" data={PLATFORMS.filter((p) => byP.get(p)?.spend).map((p) => ({ name: p, value: byP.get(p)!.spend, color: platformColor(p, dark) }))} />
          <p className="mt-3 text-xs text-muted">Google gồm Search, GDN và YouTube (Trueview, Bumper).</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={`Nhãn hàng · ${span}/${last}`} subtitle={`Tăng giảm so với ${vs}`} right={<Link className="text-xs text-accent" href="/budget">Ngân sách từng nhãn →</Link>}>
          <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm">
            <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Nhãn hàng</th><th className="font-medium">Thực chi</th><th className="w-28 font-medium">Tỷ trọng</th><th className="font-medium">So cùng kỳ</th><th className="font-medium">Đạt KPI</th></tr></thead>
            <tbody>{brands.map(([n, x]) => <tr key={n} className="border-t border-line/70 text-right"><td className="py-1.5 text-left">{n}</td><td className="tabular">{fmtVND(x.spend, true)}</td>
              <td><span className="flex items-center justify-end gap-1.5"><span className="h-1.5 w-14 rounded-full bg-card-2"><span className="block h-1.5 rounded-full bg-accent" style={{ width: `${(x.spend / brands[0][1].spend) * 100}%` }} /></span><span className="tabular text-xs text-muted">{fmtPct(x.spend / a.spend, 0)}</span></span></td>
              <td>{byBp.get(n)?.spend ? <Delta cur={x.spend} prev={byBp.get(n)!.spend} neutral /> : <span className="text-xs text-muted">{prev} không chạy</span>}</td><td className={`tabular ${hitTone(ratio(x.hit, x.items) >= 0.9 ? 1 : ratio(x.hit, x.items) >= 0.75 ? 0.96 : 0)}`}>{x.hit}/{x.items}</td></tr>)}</tbody>
          </table></div>
        </Card>
        <Card title={`Đơn giá quảng cáo qua ba năm · ${span}`} subtitle="Đơn giá = chi ÷ kết quả. Xanh là rẻ hơn, đỏ là đắt hơn cùng kỳ.">
          <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm">
            <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Hạng mục</th>{YEARS.map((y) => <th key={y} className="font-medium">{y}</th>)}<th className="font-medium">{last} so {prev}</th></tr></thead>
            <tbody>{costs.map(({ r, v }) => { const i = YEARS.indexOf(last); return <tr key={r.channel + r.metric} className="border-t border-line/70 text-right"><td className="py-1.5 text-left">{channelLabel[r.channel]} <span className="text-muted">· {metricLabel[r.metric]}</span></td>{v.map((x, j) => <td key={j} className="tabular" title={`Kết quả ${fmtNum(x.actual)}`}>{x.actual ? fmtCost(x.cost) : "–"}</td>)}<td>{i > 0 && v[i - 1].actual ? <Delta cur={v[i].cost} prev={v[i - 1].cost} higherIsBetter={false} /> : <span className="text-xs text-muted">{prev} không chạy</span>}</td></tr>; })}</tbody>
          </table></div>
        </Card>
      </div>

      <Card className="mt-4" title="Doanh số sàn trong cùng giai đoạn" subtitle="Doanh số TOÀN SÀN, gồm cả khách tự nhiên và chương trình khác. Không phải doanh số do quảng cáo mang về. Không đổi theo bộ lọc." right={<Link className="text-xs text-accent" href="/sales">Chi tiết đơn hàng →</Link>}>
        <ComboChart data={sales} xKey="t" height={250} fmt={fmtShort} series={[{ key: "sp", label: "Shopee", color: "#d28e05" }, { key: "tt", label: "TikTok Shop", color: platformColor("TikTok", dark) }]} />
      </Card>
    </>
  );
}
