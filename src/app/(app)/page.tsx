"use client";
import Link from "next/link";
import { useMemo } from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { useData, useIsDark, useSlice } from "@/components/providers";
import { Card, Delta, hitTone, Kpi, PageTitle } from "@/components/ui";
import { ComboChart, Donut } from "@/components/charts";
import { ComparePanel, PairChart, sumOf } from "@/components/compare";
import { accent, chartChrome, PLATFORMS, platformColor, yearColor } from "@/lib/palette";
import { channelLabel, COST_ROWS, groupBy, metricLabel, monthLabel, ratio, sum, unitCost, YEARS } from "@/lib/kpi";
import { buildInsights } from "@/lib/insights";
import { fmtCost, fmtDelta, fmtNum, fmtPct, fmtShort, fmtVND } from "@/lib/format";

const TONE = { good: { I: CircleCheck, c: "text-good" }, warn: { I: CircleAlert, c: "text-warn" }, info: { I: Info, c: "text-accent" } };

export default function Overview() {
  const { core, s, set } = useData();
  const { all, cur, sel, inSel, A, B, pair, multi, on, selLabel } = useSlice();
  const dark = useIsDark();
  const { labelA, labelB } = pair;
  const a = sum(A), b = sum(B), t = sum(cur);
  const na = pair.a.length, nb = pair.b.length;
  // Thẻ số luôn là đúng kỳ đang chọn; dòng nhỏ bên dưới là so sánh
  const shown = multi ? t : a;
  const perMonth = on && na !== nb && nb > 0;
  const cmp = (x: number, y: number) => (perMonth ? { cur: x / na, prev: y / nb } : { cur: x, prev: y });
  const money = (k: "budget" | "spend") => multi
    ? { hint: b[k] ? `${labelA}: ${fmtDelta(a[k] / b[k] - 1)} so với ${labelB}` : undefined }
    : { ...cmp(a[k], b[k]), vs: nb ? `${labelB}${perMonth ? " (BQ tháng)" : ""}` : `năm trước`, neutral: true };
  const insights = useMemo(() => buildInsights(A, B, labelA, labelB, na, nb), [A, B, labelA, labelB, na, nb]);

  const plats = PLATFORMS.filter((p) => cur.some((f) => f.platform === p));
  const oneMonth = sel.length === 1;
  const trend = useMemo(() => {
    const key = (f: (typeof cur)[number]) => (oneMonth ? f.brand : f.t);
    const g = groupBy(cur, key), p = groupBy(cur, (f) => `${key(f)}|${f.platform}`);
    const keys = oneMonth ? [...g].filter(([, x]) => x.spend > 0).sort((x, y) => y[1].spend - x[1].spend).map(([k]) => k) : [...g.keys()].sort();
    return keys.map((k) => ({ t: oneMonth ? k : monthLabel(k), budget: g.get(k)!.budget, ...Object.fromEntries(PLATFORMS.map((x) => [x, p.get(`${k}|${x}`)?.spend ?? 0])) }));
  }, [cur, oneMonth]);
  const byT = useMemo(() => groupBy(all, (f) => f.t), [all]);

  // ba năm: cùng những tháng đang chọn, và chỉ những tháng mọi năm đang chọn đều có số
  const wantM = s.months.length ? s.months : Array.from({ length: 12 }, (_, i) => i + 1);
  const eqM = wantM.filter((m) => all.some((f) => f.year === "2026" && f.month === m));
  const eqName = eqM.length ? (eqM.length === 1 ? `T${eqM[0]}` : eqM.at(-1)! - eqM[0] === eqM.length - 1 ? `T${eqM[0]}–T${eqM.at(-1)}` : eqM.map((m) => `T${m}`).join(", ")) : "";
  const years = YEARS.map((y) => { const f = all.filter((x) => x.year === y); return { y, full: sum(f.filter((x) => wantM.includes(x.month))), eq: sum(f.filter((x) => eqM.includes(x.month))) }; });

  const byP = groupBy(multi ? cur : A, (f) => f.platform), byPb = groupBy(B, (f) => f.platform);
  const byB = groupBy(A, (f) => f.brand), byBb = groupBy(B, (f) => f.brand);
  const brands = [...new Set([...byB.keys(), ...(on ? byBb.keys() : [])])].map((n) => ({ n, x: byB.get(n), y: byBb.get(n) })).filter((r) => r.x?.spend || r.y?.spend).sort((p, q) => (q.x?.spend ?? 0) - (p.x?.spend ?? 0));
  const top = Math.max(...brands.map((r) => r.x?.spend ?? 0), 1);
  const costs = COST_ROWS.map((r) => ({ r, x: unitCost(A, r.channel, r.metric), y: unitCost(B, r.channel, r.metric) })).filter((q) => q.x.actual > 0 || (on && q.y.actual > 0));

  const shopee = (m: string) => sumOf(core.shopee.filter((x) => x[0] === m), (x) => x[5]);
  const sales = sel.map((m) => ({ t: monthLabel(m), sp: shopee(m) || null, tt: core.tts.find((x) => x[0] === m)?.[1] ?? null })).filter((x) => x.sp || x.tt);

  return (
    <>
      <PageTitle title={`Tổng quan KPI Digital · ${on ? labelA : selLabel}`} desc={on ? `Đang so với ${labelB}. Chưa gồm VAT.` : multi ? `Đang xem gộp ${sel.length} tháng. Bấm một năm, quý hoặc tháng ở trên để xem riêng kỳ đó. Chưa gồm VAT.` : nb ? `Tăng giảm so với cùng kỳ năm trước (${labelB}). Bấm So sánh để đổi kỳ đối chiếu. Chưa gồm VAT.` : "File không có số của năm trước để so. Chưa gồm VAT."} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Ngân sách" value={fmtVND(shown.budget, true)} {...money("budget")} />
        <Kpi label="Thực chi" value={fmtVND(shown.spend, true)} {...money("spend")} />
        <Kpi label="Giải ngân (chi ÷ ngân sách)" value={fmtPct(ratio(shown.spend, shown.budget))} hint={!multi && b.budget ? `${labelB}: ${fmtPct(ratio(b.spend, b.budget))}` : `Chênh ${fmtVND(shown.spend - shown.budget, true)}`} />
        <Kpi label="Hạng mục đạt KPI" value={`${shown.hit}/${shown.items}`} hint={`${fmtPct(ratio(shown.hit, shown.items), 0)}${!multi && b.items ? ` · ${labelB}: ${fmtPct(ratio(b.hit, b.items), 0)}` : ""}`} />
        <Kpi label="Tổng thực hiện ÷ KPI (cách tính trong file)" value={fmtPct(ratio(shown.actual, shown.kpi))} hint={!multi && b.kpi ? `${labelB}: ${fmtPct(ratio(b.actual, b.kpi))}` : undefined} />
        <Kpi label="Bình quân mỗi tháng" value={fmtVND(shown.spend / (multi ? sel.length : na), true)} hint={!multi && nb ? `${labelB}: ${fmtVND(b.spend / nb, true)}` : `${multi ? sel.length : na} tháng`} />
      </div>

      <ComparePanel />

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        {on ? (
          <Card className="xl:col-span-2" title="Thực chi hai kỳ" subtitle="VND, đặt cạnh nhau theo từng tháng"><PairChart height={320} get={(m) => byT.get(m)?.spend} /></Card>
        ) : (
          <Card className="xl:col-span-2" title={oneMonth ? `Chi và ngân sách từng nhãn hàng · ${selLabel}` : `Chi theo tháng và ngân sách được duyệt · ${selLabel}`} subtitle="Cột chồng = chi thực tế theo nền tảng · đường nét đứt = ngân sách · VND">
            <ComboChart data={trend} xKey="t" height={320} series={[...plats.map((p) => ({ key: p, label: p, color: platformColor(p, dark), stack: "s" })), { key: "budget", label: "Ngân sách", color: chartChrome(dark).plan, type: "line" as const, dash: true }]} />
          </Card>)}
        <Card title="Đọc nhanh" subtitle={nb ? `${labelA} so với ${labelB}` : labelA}>
          <ul className="space-y-3">
            {insights.map((x) => { const { I, c } = TONE[x.tone]; return <li key={x.head} className="flex gap-2.5 text-sm"><I size={17} className={`mt-0.5 shrink-0 ${c}`} aria-hidden /><div><div className="font-medium">{x.head}</div><p className="text-xs leading-relaxed text-muted">{x.body}</p></div></li>; })}
            {!insights.length && <li className="text-sm text-muted">Kỳ này không có gì khác thường, hoặc không có kỳ để so.</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={`Ba năm đặt cạnh nhau${s.months.length ? ` · ${eqName || "tháng đang chọn"}` : ""}`} subtitle={`Bấm vào năm để xem riêng.${eqM.length < wantM.length ? ` Cột “cùng kỳ” chỉ lấy ${eqName || "–"} ở mọi năm vì 2026 chưa có đủ số.` : ""}`} right={<Link className="text-xs text-accent" href="/compare">So nhiều kỳ cùng lúc →</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Năm</th><th className="font-medium">Ngân sách</th><th className="font-medium">Thực chi</th><th className="font-medium">Giải ngân</th><th className="font-medium">Đạt KPI</th><th className="font-medium">Chi cùng kỳ</th><th className="font-medium">Tăng cùng kỳ</th></tr></thead>
              <tbody>{years.map((r, i) => { const hi = s.years.length < 3 && s.years.includes(r.y); const p = years[i - 1]?.eq; return (
                <tr key={r.y} className={`border-t border-line text-right ${hi ? "bg-accent/8" : ""} ${s.years.length < 3 && !hi ? "text-muted" : ""}`}>
                  <td className="py-2.5 text-left"><button className="hover:text-accent" onClick={() => set({ years: [r.y] })}><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: yearColor(r.y, dark) }} /><b>{r.y}</b></button></td>
                  <td className="tabular">{r.full.budget ? fmtVND(r.full.budget, true) : "–"}</td><td className="tabular font-medium">{r.full.spend ? fmtVND(r.full.spend, true) : "–"}</td><td className="tabular">{fmtPct(ratio(r.full.spend, r.full.budget))}</td>
                  <td className="tabular">{fmtPct(ratio(r.full.hit, r.full.items), 0)}</td><td className="tabular">{r.eq.spend ? fmtVND(r.eq.spend, true) : "–"}</td><td>{p?.spend && r.eq.spend ? <Delta cur={r.eq.spend} prev={p.spend} neutral /> : <span className="text-xs text-muted">{i ? "–" : "mốc đầu"}</span>}</td>
                </tr>); })}</tbody>
            </table>
          </div>
          {eqM.length > 0 && <div className="mt-3"><ComboChart data={years.map((r) => ({ y: r.y, b: r.eq.budget, s: r.eq.spend }))} xKey="y" height={210} labels series={[{ key: "b", label: `Ngân sách ${eqName}`, color: dark ? "#5a5d63" : "#b4bac3" }, { key: "s", label: `Thực chi ${eqName}`, color: accent(dark) }]} /></div>}
        </Card>
        <Card title={`Chi theo nền tảng · ${multi ? selLabel : labelA}`}>
          <Donut center="thực chi" data={PLATFORMS.filter((p) => byP.get(p)?.spend).map((p) => ({ name: p, value: byP.get(p)!.spend, color: platformColor(p, dark) }))} />
          {!multi && b.spend > 0 && <p className="mt-3 text-xs text-muted">Tỷ trọng {labelB}: {PLATFORMS.filter((p) => byPb.get(p)?.spend).map((p) => `${p} ${fmtPct(byPb.get(p)!.spend / b.spend, 0)}`).join(", ")}.</p>}
          <p className="mt-2 text-xs text-muted">Google gồm Search, GDN và YouTube (Trueview, Bumper).</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={`Nhãn hàng · ${labelA}`} subtitle={nb ? `Thay đổi so với ${labelB}` : undefined} right={<Link className="text-xs text-accent" href="/budget">Ngân sách từng nhãn →</Link>}>
          <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm">
            <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Nhãn hàng</th><th className="font-medium">Thực chi</th>{on ? <th className="font-medium">{labelB}</th> : <th className="w-28 font-medium">Tỷ trọng</th>}<th className="font-medium">Thay đổi</th><th className="font-medium">Đạt KPI</th></tr></thead>
            <tbody>{brands.map(({ n, x, y }) => { const c = cmp(x?.spend ?? 0, y?.spend ?? 0); return <tr key={n} className="border-t border-line/70 text-right"><td className="py-1.5 text-left"><button className="hover:text-accent" title="Lọc riêng nhãn hàng này" onClick={() => set({ brand: s.brand === n ? "all" : n })}>{n}</button></td><td className="tabular">{x?.spend ? fmtVND(x.spend, true) : "–"}</td>
              {on ? <td className="tabular text-muted">{y?.spend ? fmtVND(y.spend, true) : "–"}</td> : <td><span className="flex items-center justify-end gap-1.5"><span className="h-1.5 w-14 rounded-full bg-card-2"><span className="block h-1.5 rounded-full bg-accent" style={{ width: `${((x?.spend ?? 0) / top) * 100}%` }} /></span><span className="tabular text-xs text-muted">{fmtPct((x?.spend ?? 0) / a.spend, 0)}</span></span></td>}
              <td>{x?.spend && y?.spend ? <Delta {...c} neutral /> : <span className="text-xs text-muted">{!nb ? "–" : x?.spend ? "kỳ kia không có" : "kỳ này không có"}</span>}</td><td className={`tabular ${x ? hitTone(ratio(x.hit, x.items) >= 0.9 ? 1 : ratio(x.hit, x.items) >= 0.75 ? 0.96 : 0) : ""}`}>{x ? `${x.hit}/${x.items}` : "–"}</td></tr>; })}</tbody>
          </table></div>
        </Card>
        <Card title={`Đơn giá quảng cáo · ${labelA}`} subtitle="Đơn giá = chi ÷ kết quả. Xanh là rẻ hơn, đỏ là đắt hơn." right={<Link className="text-xs text-accent" href="/growth">Diễn biến từng tháng →</Link>}>
          <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm">
            <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Hạng mục</th><th className="px-2 font-medium">{labelA}</th><th className="px-2 font-medium">{nb ? labelB : "Năm trước"}</th><th className="font-medium">Thay đổi</th></tr></thead>
            <tbody>{costs.map(({ r, x, y }) => <tr key={r.channel + r.metric} className="border-t border-line/70 text-right"><td className="py-1.5 text-left">{channelLabel[r.channel]} <span className="text-muted">· {metricLabel[r.metric]}</span></td><td className="tabular px-2" title={`Kết quả ${fmtNum(x.actual)}`}>{x.actual ? fmtCost(x.cost) : "–"}</td><td className="tabular px-2 text-muted" title={`Kết quả ${fmtNum(y.actual)}`}>{y.actual ? fmtCost(y.cost) : "–"}</td><td>{x.actual && y.actual ? <Delta cur={x.cost} prev={y.cost} higherIsBetter={false} /> : <span className="text-xs text-muted">–</span>}</td></tr>)}</tbody>
          </table></div>
        </Card>
      </div>

      <Card className="mt-4" title={on ? "Doanh số Shopee hai kỳ" : `Doanh số sàn · ${selLabel}`} subtitle="Doanh số TOÀN SÀN, gồm cả khách tự nhiên. Không phải doanh số do quảng cáo mang về, không đổi theo nhãn hàng và nền tảng. Shopee có số từ T9/2025, TikTok Shop từ T2/2024." right={<Link className="text-xs text-accent" href="/sales">Chi tiết đơn hàng →</Link>}>
        {on ? <PairChart height={250} get={(m) => shopee(m) || null} /> : sales.length ? <ComboChart data={sales} xKey="t" height={250} fmt={fmtShort} labels={sales.length <= 3} series={[{ key: "sp", label: "Shopee", color: "#d28e05" }, { key: "tt", label: "TikTok Shop", color: platformColor("TikTok", dark) }]} /> : <p className="py-8 text-center text-sm text-muted">{sel.some(inSel) && "File không có doanh số sàn cho kỳ này."}</p>}
      </Card>
    </>
  );
}
