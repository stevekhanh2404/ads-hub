"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useData, useFiltered, useIsDark } from "@/components/providers";
import { Badge, Card, Kpi, PacingBar, PageTitle } from "@/components/ui";
import { BarsChart, TrendChart } from "@/components/charts";
import { groupBy, metricValue, total } from "@/lib/metrics";
import { PLATFORMS, platformLabel } from "@/lib/types";
import { platformColor } from "@/lib/palette";
import { fmtNum, fmtPct, fmtVND, fmtX } from "@/lib/format";
import { evaluateAlerts } from "@/lib/alerts";
import { daysInMonth, monthOf, addDays } from "@/lib/dates";

export default function Overview() {
  const { ds, facts } = useData();
  const { cur, prev, from, to, dim } = useFiltered();
  const dark = useIsDark();
  const t = total(cur), p = total(prev);
  const alerts = useMemo(() => evaluateAlerts(ds), [ds]);

  const present = PLATFORMS.filter((x) => cur.some((f) => f.platform === x.id));
  const trend = useMemo(() => {
    const m = new Map<string, Record<string, number | string>>();
    for (const f of cur) {
      const row = m.get(f.date) ?? { date: f.date };
      row[f.platform] = ((row[f.platform] as number) ?? 0) + f.spend;
      m.set(f.date, row);
    }
    return [...m.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [cur]);

  const byPlatform = groupBy(cur, (f) => f.platform);
  const platformBars = present.map((x) => ({ name: x.label, spend: byPlatform.get(x.id)!.spend, revenue: byPlatform.get(x.id)!.revenue }));

  // Pacing tháng hiện tại theo tài khoản (không phụ thuộc bộ lọc kỳ)
  const y = addDays(ds.today, -1);
  const month = monthOf(y);
  const elapsed = Number(y.slice(8)) / daysInMonth(month);
  const pacing = ds.accounts
    .map((a) => {
      const plan = ds.plans.find((x) => x.accountId === a.id && x.month === month)?.planned ?? 0;
      const mtd = facts.filter((f) => f.accountId === a.id && f.month === month && f.date <= y && dim(f)).reduce((s, f) => s + f.spend, 0);
      return { a, plan, mtd, pace: plan ? mtd / (plan * elapsed) : NaN, used: plan ? mtd / plan : NaN };
    })
    .filter((x) => x.mtd > 0 || x.plan > 0)
    .filter((x) => cur.length === 0 || cur.some((f) => f.accountId === x.a.id) || x.mtd > 0);

  const camp = groupBy(cur, (f) => f.campaignId);
  const top = [...camp.entries()].sort((a, b) => b[1].spend - a[1].spend).slice(0, 8).map(([id, s]) => ({ c: ds.campaigns.find((c) => c.id === id)!, s }));

  return (
    <>
      <PageTitle title="Tổng quan" desc={`Kỳ ${from} → ${to}. So sánh với kỳ liền trước cùng độ dài.`} right={alerts.length > 0 && <Link href="/alerts"><Badge tone={alerts.some((a) => a.severity === "critical") ? "bad" : "warn"}>⚠ {alerts.length} cảnh báo đang mở</Badge></Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Chi tiêu" value={fmtVND(t.spend, true)} cur={t.spend} prev={p.spend} higherIsBetter={false} />
        <Kpi label="Doanh thu nền tảng" value={fmtVND(t.revenue, true)} cur={t.revenue} prev={p.revenue} />
        <Kpi label="ROAS" value={fmtX(metricValue(t, "roas"))} cur={metricValue(t, "roas")} prev={metricValue(p, "roas")} />
        <Kpi label="Chuyển đổi" value={fmtNum(t.conversions)} cur={t.conversions} prev={p.conversions} />
        <Kpi label="CPA" value={fmtVND(metricValue(t, "cpa"), true)} cur={metricValue(t, "cpa")} prev={metricValue(p, "cpa")} higherIsBetter={false} />
        <Kpi label="CTR" value={fmtPct(metricValue(t, "ctr"), 2)} cur={metricValue(t, "ctr")} prev={metricValue(p, "ctr")} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Chi tiêu theo ngày" subtitle="Theo nền tảng · VND" className="xl:col-span-2">
          <TrendChart data={trend} series={present.map((x) => ({ key: x.id, label: x.label, color: platformColor(x.id, dark) }))} />
        </Card>
        <Card title="Chi tiêu vs Doanh thu" subtitle="Theo nền tảng trong kỳ">
          <BarsChart data={platformBars} xKey="name" layout="vertical" height={280} series={[{ key: "spend", label: "Chi tiêu", color: dark ? "#338ced" : "#257de0" }, { key: "revenue", label: "Doanh thu", color: dark ? "#e76624" : "#f47230" }]} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={`Pacing ngân sách tháng ${month}`} subtitle={`Đã qua ${fmtPct(elapsed, 0)} tháng. Vạch dọc = mức nên tiêu đến hôm nay.`} right={<Link href="/plan" className="text-xs text-accent">Chi tiết kế hoạch →</Link>}>
          <div className="space-y-3">
            {pacing.map(({ a, plan, mtd, pace, used }) => (
              <div key={a.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: platformColor(a.platform, dark) }} /><span className="truncate">{a.name}</span></span>
                  <span className="tabular shrink-0 text-xs text-muted">{fmtVND(mtd, true)} / {plan ? fmtVND(plan, true) : "chưa có KH"} {Number.isFinite(pace) && <Badge tone={pace > 1.15 ? "bad" : pace < 0.7 ? "warn" : "good"}>{fmtPct(pace, 0)} pace</Badge>}</span>
                </div>
                {plan > 0 && <PacingBar value={used} marker={elapsed} />}
              </div>
            ))}
          </div>
        </Card>
        <Card title="Top chiến dịch theo chi tiêu" right={<Link href="/campaigns" className="text-xs text-accent">Tất cả →</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted"><tr><th className="py-1.5 font-medium">Chiến dịch</th><th className="text-right font-medium">Chi tiêu</th><th className="text-right font-medium">ROAS</th><th className="text-right font-medium">CPA</th></tr></thead>
              <tbody>
                {top.map(({ c, s }) => {
                  const roas = metricValue(s, "roas");
                  return (
                    <tr key={c.id} className="border-t border-line">
                      <td className="py-2 pr-2"><div className="max-w-[280px] truncate">{c.name}</div><div className="text-xs text-muted">{platformLabel(c.platform)}</div></td>
                      <td className="tabular text-right">{fmtVND(s.spend, true)}</td>
                      <td className={`tabular text-right ${c.roasTarget && roas < c.roasTarget ? "text-bad" : ""}`}>{fmtX(roas)}</td>
                      <td className="tabular text-right">{fmtVND(metricValue(s, "cpa"), true)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
