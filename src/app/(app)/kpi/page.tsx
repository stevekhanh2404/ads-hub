"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useData } from "@/components/providers";
import { Badge, btn, Card, Delta, hitTone, Kpi, PageTitle, selectCls } from "@/components/ui";
import { channelLabel, metricLabel, monthLabel, ratio, sum, unitCost, type Fact } from "@/lib/kpi";
import { fmtCost, fmtNum, fmtPct, fmtVND } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";

const prevYear = (t: string) => `${Number(t.slice(0, 4)) - 1}${t.slice(4)}`;

export default function KpiDetail() {
  const { core, facts } = useData();
  const all = useMemo(() => [...new Set(facts.map((f) => f.t))].sort(), [facts]);
  const [pick, setPick] = useState<string | null>(null);
  const t = pick ?? all.at(-1) ?? "";
  const at = all.indexOf(t);
  const cur = facts.filter((f) => f.t === t), old = facts.filter((f) => f.t === prevYear(t));
  const s = sum(cur), o = sum(old);
  const vat = core.vat.find((x) => x[0] === t);
  const brands = [...new Set(cur.map((f) => f.brand))];
  const exportCsv = () => downloadCsv(`kpi-${t}.csv`, [["Tháng", "Nhãn hàng", "Kênh", "Chỉ số", "KPI", "Thực hiện", "% KPI", "Ngân sách", "Thực chi", "Đơn giá thực tế", "Đơn giá kế hoạch"], ...cur.map((f) => { const u = unitCost(cur.filter((x) => x.brand === f.brand), f.channel, f.metric); return [f.t, f.brand, channelLabel[f.channel], metricLabel[f.metric], f.kpi, f.actual, f.kpi ? +(f.actual / f.kpi).toFixed(4) : "", f.ownBudget ?? "", f.ownSpend ?? "", Number.isFinite(u.cost) ? +u.cost.toFixed(2) : "", Number.isFinite(u.planCost) ? +u.planCost.toFixed(2) : ""]; })]);
  return (
    <>
      <PageTitle title={`KPI chi tiết tháng ${t ? `${Number(t.slice(5))}/${t.slice(0, 4)}` : ""}`} desc="Đủ mọi dòng như báo cáo Excel gốc: KPI, thực hiện, ngân sách, thực chi, đơn giá thực tế và kế hoạch." right={
        <div className="flex items-center gap-1.5"><button className={btn} disabled={at <= 0} onClick={() => setPick(all[at - 1])} aria-label="Tháng trước"><ChevronLeft size={15} /></button><select className={selectCls} aria-label="Chọn tháng" value={t} onChange={(e) => setPick(e.target.value)}>{[...all].reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select><button className={btn} disabled={at >= all.length - 1} onClick={() => setPick(all[at + 1])} aria-label="Tháng sau"><ChevronRight size={15} /></button><button className={btn} onClick={exportCsv}>Xuất CSV</button></div>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Ngân sách" value={fmtVND(s.budget, true)} cur={s.budget} prev={o.budget} vs={monthLabel(prevYear(t || "2026-01"))} neutral />
        <Kpi label="Thực chi" value={fmtVND(s.spend, true)} cur={s.spend} prev={o.spend} vs={monthLabel(prevYear(t || "2026-01"))} neutral />
        <Kpi label="Thực chi gồm VAT" value={vat ? fmtVND(vat[2], true) : "–"} hint={vat ? `VAT ${fmtVND(vat[2] - vat[1], true)}` : undefined} />
        <Kpi label="Hạng mục đạt KPI" value={`${s.hit}/${s.items}`} hint={fmtPct(ratio(s.hit, s.items), 0)} />
        <Kpi label="Tổng thực hiện ÷ KPI" value={fmtPct(ratio(s.actual, s.kpi))} hint={`Giải ngân ${fmtPct(ratio(s.spend, s.budget))}`} />
      </div>
      <Card className="mt-4" title="Đánh giá trong báo cáo gốc">
        {core.notes[t]?.length ? <div className="columns-1 gap-8 text-sm leading-relaxed lg:columns-2">{core.notes[t].join("\n").split("\n").filter((x) => x.trim()).map((x, i) => <p key={i} className={`mb-1.5 break-inside-avoid ${i === 0 ? "font-medium" : ""}`}>{x}</p>)}</div> : <p className="text-sm text-muted">Báo cáo tháng này không có phần đánh giá.</p>}
      </Card>
      <div className="mt-4 grid gap-4 2xl:grid-cols-2">
        {brands.map((b) => <BrandBlock key={b} name={b} rows={cur.filter((f) => f.brand === b)} old={old.filter((f) => f.brand === b)} />)}
      </div>
    </>
  );
}

function BrandBlock({ name, rows, old }: { name: string; rows: Fact[]; old: Fact[] }) {
  const s = sum(rows);
  return (
    <Card title={name} right={<span className="flex flex-wrap items-center gap-2 text-xs text-muted"><span className="tabular">{fmtVND(s.spend, true)} / {fmtVND(s.budget, true)}</span><Badge tone={s.hit === s.items ? "good" : s.hit / s.items >= 0.75 ? "warn" : "bad"}>{s.hit}/{s.items} đạt</Badge></span>}>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-[13px]">
        <thead className="text-xs text-muted"><tr className="text-right"><th className="py-1.5 text-left font-medium">Kênh</th><th className="text-left font-medium">Chỉ số</th><th className="font-medium">KPI</th><th className="font-medium">Thực hiện</th><th className="font-medium">% KPI</th><th className="font-medium">Ngân sách</th><th className="font-medium">Thực chi</th><th className="font-medium">Đơn giá</th><th className="font-medium">Kế hoạch</th><th className="font-medium">Cùng kỳ</th></tr></thead>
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
