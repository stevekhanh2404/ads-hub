"use client";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useData, useIsDark } from "@/components/providers";
import { Badge, Card, Kpi, PacingBar, PageTitle, btn, selectCls } from "@/components/ui";
import { BarsChart } from "@/components/charts";
import { platformLabel } from "@/lib/types";
import { platformColor, chartChrome } from "@/lib/palette";
import { fmtPct, fmtVND, fmtX } from "@/lib/format";
import { addDays, daysInMonth, monthOf } from "@/lib/dates";
import { downloadCsv } from "@/lib/csv";

export default function Plan() {
  const { ds, facts, platforms, accountId } = useData();
  const dark = useIsDark();
  const y = addDays(ds.today, -1);
  const curMonth = monthOf(y);
  const months = [...new Set(ds.plans.map((p) => p.month))].filter((m) => m <= curMonth).sort().reverse();
  const [month, setMonth] = useState(curMonth);
  const accOk = (id: string) => {
    const a = ds.accounts.find((x) => x.id === id);
    return !!a && (platforms.length === 0 || platforms.includes(a.platform)) && (accountId === "all" || accountId === id);
  };
  const isCur = month === curMonth;
  const elapsedDays = isCur ? Number(y.slice(8)) : daysInMonth(month);
  const elapsed = elapsedDays / daysInMonth(month);

  const rows = useMemo(() => ds.accounts.filter((a) => accOk(a.id)).map((a) => {
    const plan = ds.plans.find((p) => p.accountId === a.id && p.month === month);
    let spend = 0, revenue = 0;
    for (const f of facts) if (f.accountId === a.id && f.month === month && f.date <= y) { spend += f.spend; revenue += f.revenue; }
    const planned = plan?.planned ?? 0, revT = plan?.revenueTarget ?? 0;
    const forecast = isCur ? spend / elapsed : spend;
    return { a, planned, revT, spend, revenue, forecast, pace: planned ? spend / (planned * elapsed) : NaN, variance: forecast - planned };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [ds, facts, month, platforms, accountId, y, isCur, elapsed]);

  const sum = rows.reduce((s, r) => ({ planned: s.planned + r.planned, spend: s.spend + r.spend, revT: s.revT + r.revT, revenue: s.revenue + r.revenue, forecast: s.forecast + r.forecast }), { planned: 0, spend: 0, revT: 0, revenue: 0, forecast: 0 });

  const history = useMemo(() => {
    const first = ds.rows.reduce((m, r) => (r.date < m ? r.date : m), "9999");
    // bỏ tháng đầu nếu dữ liệu không phủ từ ngày 01 (tránh so sánh kế hoạch cả tháng với dữ liệu thiếu)
    const firstFull = first.endsWith("-01") ? monthOf(first) : monthOf(addDays(`${monthOf(first)}-01`, 32));
    const ms = [...new Set(ds.plans.map((p) => p.month))].filter((m) => m <= curMonth && m >= firstFull).sort().slice(-5);
    return ms.map((m) => {
      let actual = 0;
      for (const f of facts) if (f.month === m && f.date <= y && accOk(f.accountId)) actual += f.spend;
      const planned = ds.plans.filter((p) => p.month === m && accOk(p.accountId)).reduce((s, p) => s + p.planned, 0);
      return { month: m, planned, actual };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ds, facts, platforms, accountId, curMonth, y]);
  const c = chartChrome(dark);

  return (
    <>
      <PageTitle title="Kế hoạch & Ngân sách" desc="So sánh kế hoạch tháng với thực chi. Dự phóng cuối tháng = chi tiêu MTD ÷ % số ngày đã qua (giả định tốc độ tiêu giữ nguyên – không tính mùa vụ/sale cuối tháng)." right={
        <div className="flex gap-2">
          <select className={selectCls} value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m}>{m}</option>)}</select>
          <button className={btn} onClick={() => downloadCsv(`plan-${month}.csv`, [["platform", "account", "planned", "spend_mtd", "forecast_eom", "variance", "revenue_target", "revenue_mtd"], ...rows.map((r) => [r.a.platform, r.a.name, r.planned, r.spend, Math.round(r.forecast), Math.round(r.variance), r.revT, r.revenue])])}><Download size={15} /> CSV</button>
        </div>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label={`Kế hoạch ${month}`} value={fmtVND(sum.planned, true)} hint={`${rows.length} tài khoản`} />
        <Kpi label={isCur ? "Đã chi (MTD)" : "Thực chi"} value={fmtVND(sum.spend, true)} hint={`${fmtPct(sum.planned ? sum.spend / sum.planned : NaN, 0)} kế hoạch · đã qua ${fmtPct(elapsed, 0)} tháng`} />
        <Kpi label="Dự phóng cuối tháng" value={fmtVND(sum.forecast, true)} hint={`Chênh ${sum.forecast - sum.planned >= 0 ? "+" : ""}${fmtVND(sum.forecast - sum.planned, true)} so với KH`} />
        <Kpi label="Doanh thu / Mục tiêu" value={fmtPct(sum.revT ? sum.revenue / sum.revT : NaN, 0)} hint={`${fmtVND(sum.revenue, true)} / ${fmtVND(sum.revT, true)} · ROAS ${fmtX(sum.spend ? sum.revenue / sum.spend : NaN)}`} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Kế hoạch vs Thực chi theo tháng" subtitle="Tháng hiện tại tính đến hôm qua" className="xl:col-span-1">
          <BarsChart data={history} xKey="month" height={300} series={[{ key: "planned", label: "Kế hoạch", color: c.plan }, { key: "actual", label: "Thực chi", color: dark ? "#338ced" : "#257de0" }]} />
        </Card>
        <Card title={`Chi tiết theo tài khoản · ${month}`} className="xl:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-xs text-muted"><tr><th className="py-2 text-left font-medium">Tài khoản</th><th className="text-right font-medium">Kế hoạch</th><th className="text-right font-medium">Đã chi</th><th className="w-40 px-3 font-medium">Pacing</th><th className="text-right font-medium">Dự phóng</th><th className="text-right font-medium">Chênh lệch</th><th className="text-right font-medium">DT / Mục tiêu</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.a.id} className="border-b border-line/60">
                    <td className="py-2"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: platformColor(r.a.platform, dark) }} /><div><div className="font-medium">{r.a.name}</div><div className="text-xs text-muted">{platformLabel(r.a.platform)}</div></div></div></td>
                    <td className="tabular text-right">{r.planned ? fmtVND(r.planned, true) : <Badge tone="warn">Chưa có</Badge>}</td>
                    <td className="tabular text-right">{fmtVND(r.spend, true)}</td>
                    <td className="px-3">{r.planned > 0 && <><PacingBar value={r.spend / r.planned} marker={elapsed} /><div className="tabular mt-1 text-[11px] text-muted">{fmtPct(r.pace, 0)} pace</div></>}</td>
                    <td className="tabular text-right">{fmtVND(r.forecast, true)}</td>
                    <td className={`tabular text-right font-medium ${!r.planned ? "" : Math.abs(r.variance) / r.planned > 0.15 ? "text-bad" : "text-good"}`}>{r.planned ? `${r.variance >= 0 ? "+" : ""}${fmtVND(r.variance, true)}` : "–"}</td>
                    <td className="tabular text-right">{r.revT ? fmtPct(r.revenue / r.revT, 0) : "–"}<div className="text-[11px] text-muted">{fmtVND(r.revenue, true)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">Kế hoạch tháng nhập qua trang <b>Nhập dữ liệu</b> (file plan CSV). Doanh thu là số nền tảng ghi nhận theo attribution của từng kênh – cộng các kênh sẽ đếm trùng đơn; cần đối soát với doanh thu thực (sau hoàn/huỷ) trước khi kết luận.</p>
        </Card>
      </div>
    </>
  );
}
