"use client";
import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useData, useSlice } from "@/components/providers";
import { ComparePanel } from "@/components/compare";
import { periodLabel } from "@/lib/period";
import { Badge, btn, Card, Delta, hitTone, Kpi, PageTitle, selectCls } from "@/components/ui";
import { channelLabel, metricLabel, monthLabel, ratio, sum, unitCost, type Fact } from "@/lib/kpi";
import { fmtCost, fmtNum, fmtPct, fmtVND } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";

/** Cộng các tháng trong kỳ thành một dòng cho mỗi nhãn hàng × kênh × chỉ số */
function rollup(fs: Fact[]): Fact[] {
  const m = new Map<string, Fact>();
  for (const f of fs) {
    const k = `${f.brand}|${f.channel}|${f.metric}`, o = m.get(k);
    if (!o) { m.set(k, { ...f }); continue; }
    o.kpi += f.kpi; o.actual += f.actual; o.budget += f.budget; o.spend += f.spend;
    if (f.ownBudget !== null) o.ownBudget = (o.ownBudget ?? 0) + f.ownBudget;
    if (f.ownSpend !== null) o.ownSpend = (o.ownSpend ?? 0) + f.ownSpend;
    if (f.flag > o.flag) o.flag = f.flag;
    o.prevCost = null;
  }
  return [...m.values()];
}

export default function KpiDetail() {
  const { core, set, s: sl } = useData();
  const { avail, all, cur: raw, sel, B, pair, multi, on, inA } = useSlice();
  const one = sel.length === 1 ? sel[0] : null;
  const use = on ? raw.filter((f) => inA(f.t)) : raw;
  const ts = on ? pair.a : sel;
  const cur = useMemo(() => rollup(use), [use]);
  const oldRaw = useMemo(() => (multi ? [] : B), [multi, B]);
  const old = useMemo(() => rollup(oldRaw), [oldRaw]);
  // tổng và số hạng mục đạt đếm theo từng tháng, giống báo cáo gốc
  const s = sum(use), o = sum(oldRaw);
  const label = periodLabel(ts), lb = multi ? "" : pair.labelB;
  const vat = core.vat.filter((x) => ts.includes(x[0]));
  const whole = sl.brand === "all" && sl.platform === "all";
  const at = one ? avail.indexOf(one) : -1;
  const go = (t?: string) => t && set({ years: [t.slice(0, 4)], months: [Number(t.slice(5))] });
  const brands = core.brands.filter((b) => cur.some((f) => f.brand === b));
  const notes = ts.filter((t) => core.notes[t]?.length);
  const exportCsv = () => downloadCsv(`kpi-${ts[0]}-${ts.at(-1)}.csv`, [["Kỳ", "Nhãn hàng", "Kênh", "Chỉ số", "KPI", "Thực hiện", "% KPI", "Ngân sách", "Thực chi", "Đơn giá thực tế", "Đơn giá kế hoạch"], ...cur.map((f) => { const u = unitCost(cur.filter((x) => x.brand === f.brand), f.channel, f.metric); return [label, f.brand, channelLabel[f.channel], metricLabel[f.metric], f.kpi, f.actual, f.kpi ? +(f.actual / f.kpi).toFixed(4) : "", f.ownBudget ?? "", f.ownSpend ?? "", Number.isFinite(u.cost) ? +u.cost.toFixed(2) : "", Number.isFinite(u.planCost) ? +u.planCost.toFixed(2) : ""]; })]);
  return (
    <>
      <PageTitle title={`KPI chi tiết · ${label}`} desc={one ? "Đủ mọi dòng như báo cáo Excel gốc của tháng." : `Đang cộng ${ts.length} tháng. Bấm một tháng ở trên để xem đúng báo cáo tháng đó.`} right={
        <div className="flex items-center gap-1.5"><button className={btn} disabled={at <= 0} onClick={() => go(avail[at - 1])} aria-label="Tháng trước"><ChevronLeft size={15} /></button><select className={selectCls} aria-label="Đi tới tháng" value={one ?? ""} onChange={(e) => go(e.target.value)}><option value="" disabled>Đi tới tháng…</option>{[...avail].reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select><button className={btn} disabled={at < 0 || at >= avail.length - 1} onClick={() => go(avail[at + 1])} aria-label="Tháng sau"><ChevronRight size={15} /></button><button className={btn} onClick={exportCsv}>Xuất CSV</button></div>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Ngân sách" value={fmtVND(s.budget, true)} {...(o.budget && pair.a.length === pair.b.length ? { cur: s.budget, prev: o.budget, vs: lb, neutral: true } : { hint: `${ts.length} tháng` })} />
        <Kpi label="Thực chi" value={fmtVND(s.spend, true)} {...(o.spend && pair.a.length === pair.b.length ? { cur: s.spend, prev: o.spend, vs: lb, neutral: true } : { hint: `${ts.length} tháng` })} />
        <Kpi label="Thực chi gồm VAT" value={whole ? fmtVND(vat.reduce((a, v) => a + v[2], 0), true) : "–"} hint={whole ? `VAT ${fmtVND(vat.reduce((a, v) => a + v[2] - v[1], 0), true)}` : "Chỉ có ở mức tổng công ty"} />
        <Kpi label="Hạng mục đạt KPI" value={`${s.hit}/${s.items}`} hint={`${fmtPct(ratio(s.hit, s.items), 0)}${o.items ? ` · ${lb}: ${fmtPct(ratio(o.hit, o.items), 0)}` : ""}`} />
        <Kpi label="Tổng thực hiện ÷ KPI" value={fmtPct(ratio(s.actual, s.kpi))} hint={`Giải ngân ${fmtPct(ratio(s.spend, s.budget))}`} />
      </div>
      <ComparePanel />
      <Card className="mt-4" title="Đánh giá trong báo cáo gốc">
        {!notes.length && <p className="text-sm text-muted">Kỳ này báo cáo không có phần đánh giá.</p>}
        {notes.length === 1 && <Note text={core.notes[notes[0]]} />}
        {notes.length > 1 && <div className="divide-y divide-line">{[...notes].reverse().map((t) => <details key={t} className="py-2"><summary className="cursor-pointer text-sm font-medium">{monthLabel(t)}</summary><div className="pt-2"><Note text={core.notes[t]} /></div></details>)}</div>}
      </Card>
      <div className={`mt-4 grid gap-4 ${ts.length > 1 ? "" : "2xl:grid-cols-2"}`}>
        {brands.map((b) => <BrandBlock key={b} name={b} rows={cur.filter((f) => f.brand === b)} old={old.filter((f) => f.brand === b)} versus={lb || "Kỳ trước"} many={ts.length > 1} />)}
      </div>
      {!all.length && <p className="py-8 text-center text-sm text-muted">Không có dòng nào khớp bộ lọc.</p>}
    </>
  );
}

function Note({ text }: { text: string[] }) {
  return <div className="columns-1 gap-8 text-sm leading-relaxed lg:columns-2">{text.join("\n").split("\n").filter((x) => x.trim()).map((x, i) => <p key={i} className={`mb-1.5 break-inside-avoid ${i === 0 ? "font-medium" : ""}`}>{x}</p>)}</div>;
}

function BrandBlock({ name, rows, old, versus, many }: { name: string; rows: Fact[]; old: Fact[]; versus: string; many: boolean }) {
  const s = sum(rows);
  return (
    <Card title={name} right={<span className="flex flex-wrap items-center gap-2 text-xs text-muted"><span className="tabular">{fmtVND(s.spend, true)} / {fmtVND(s.budget, true)}</span><Badge tone={s.hit === s.items ? "good" : s.hit / s.items >= 0.75 ? "warn" : "bad"}>{s.hit}/{s.items} đạt{many && " cả kỳ"}</Badge></span>}>
      <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-[13px] [&_td]:px-1.5 [&_th]:px-1.5">
        <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Kênh</th><th className="text-left font-medium">Chỉ số</th><th className="font-medium">KPI</th><th className="font-medium">Thực hiện</th><th className="font-medium">% KPI</th><th className="font-medium">Ngân sách</th><th className="font-medium">Thực chi</th><th className="font-medium">Đơn giá</th><th className="font-medium">Kế hoạch</th><th className="pl-3 font-medium">{`Đơn giá so ${versus}`}</th></tr></thead>
        <tbody>
          {rows.map((f, i) => {
            const u = unitCost(rows, f.channel, f.metric), p = unitCost(old, f.channel, f.metric);
            const pc = f.actual / f.kpi, was = p.actual ? p.cost : f.prevCost ?? NaN;
            const first = i === 0 || rows[i - 1].channel !== f.channel;
            return (
              <tr key={i} className={`text-right ${first ? "border-t border-line" : ""}`}>
                <td className="py-1 text-left">{first ? channelLabel[f.channel] : ""}</td><td className="text-left text-muted">{metricLabel[f.metric]}</td>
                <td className="tabular">{fmtNum(f.kpi)}</td><td className="tabular">{fmtNum(f.actual)}</td><td className={`tabular font-medium ${hitTone(f.kpi ? pc : NaN)}`}>{f.kpi ? fmtPct(pc) : "–"}</td>
                <td className="tabular">{f.ownBudget === null ? "" : fmtNum(f.ownBudget)}</td><td className="tabular">{f.ownSpend === null ? "" : fmtNum(f.ownSpend)}{f.flag === 1 && <sup title="Nằm trong tổng chi TikTok ở dòng Reach, không cộng thêm"> (1)</sup>}{f.flag === 2 && <sup title="Tiền chia theo tỷ lệ của báo cáo năm 2024"> (2)</sup>}{f.flag === 3 && <sup title="Đã đính chính theo file năm và số xuất từ Facebook"> (3)</sup>}</td>
                <td className="tabular">{fmtCost(u.cost)}</td><td className="tabular text-muted">{fmtCost(u.planCost)}</td><td className="whitespace-nowrap"><Delta cur={u.cost} prev={was} higherIsBetter={false} /></td>
              </tr>);
          })}
        </tbody>
        <tfoot><tr className="border-t-2 border-line text-right font-semibold"><td className="py-1.5 text-left" colSpan={2}>Tổng</td><td className="tabular">{fmtNum(s.kpi)}</td><td className="tabular">{fmtNum(s.actual)}</td><td className="tabular">{fmtPct(ratio(s.actual, s.kpi))}</td><td className="tabular">{fmtNum(s.budget)}</td><td className="tabular">{fmtNum(s.spend)}</td><td colSpan={3} className="text-xs font-normal text-muted">giải ngân {fmtPct(ratio(s.spend, s.budget))}</td></tr></tfoot>
      </table></div>
      {rows.some((f) => f.flag) && <p className="mt-2 text-[11px] text-muted">{rows.some((f) => f.flag === 1) && "(1) Tiền TikTok Click đã nằm trong dòng Reach, không cộng thêm. "}{rows.some((f) => f.flag === 2) && "(2) File tháng chỉ ghi một số tổng, tiền chia theo tỷ lệ của báo cáo năm. "}{rows.some((f) => f.flag === 3) && "(3) Đã đính chính, xem trang Đối soát."}</p>}
    </Card>
  );
}
