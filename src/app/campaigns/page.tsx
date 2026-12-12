"use client";
import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { useData, useFiltered, useIsDark } from "@/components/providers";
import { Badge, Card, PageTitle, btn, selectCls } from "@/components/ui";
import { emptySums, addSums, metricValue, type Sums } from "@/lib/metrics";
import { platformLabel } from "@/lib/types";
import { platformColor } from "@/lib/palette";
import { fmtNum, fmtPct, fmtVND, fmtX } from "@/lib/format";
import { addDays } from "@/lib/dates";
import { downloadCsv } from "@/lib/csv";

type SortKey = "name" | "spend" | "roas" | "cpa" | "ctr" | "conversions" | "revenue" | "yPace";

export default function Campaigns() {
  const { ds, facts } = useData();
  const { cur, dim } = useFiltered();
  const dark = useIsDark();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<{ k: SortKey; asc: boolean }>({ k: "spend", asc: false });
  const y = addDays(ds.today, -1);

  const rows = useMemo(() => {
    const per = new Map<string, Sums>();
    for (const f of cur) addSums(per.get(f.campaignId) ?? (per.set(f.campaignId, emptySums()), per.get(f.campaignId)!), f);
    const yday = new Map<string, number>();
    for (const f of facts) if (f.date === y) yday.set(f.campaignId, f.spend);
    return ds.campaigns
      .filter((c) => dim({ platform: c.platform, accountId: c.accountId } as never))
      .map((c) => {
        const s = per.get(c.id) ?? emptySums();
        const ys = yday.get(c.id) ?? 0;
        return { c, s, ys, yPace: c.dailyBudget ? ys / c.dailyBudget : NaN, roas: metricValue(s, "roas"), cpa: metricValue(s, "cpa"), ctr: metricValue(s, "ctr"), acc: ds.accounts.find((a) => a.id === c.accountId) };
      })
      .filter((r) => (status === "all" || r.c.status === status) && (q === "" || `${r.c.name} ${r.acc?.name}`.toLowerCase().includes(q.toLowerCase())));
  }, [cur, facts, ds, y, dim, status, q]);

  const val = (r: (typeof rows)[number], k: SortKey): number | string => (k === "name" ? r.c.name : k === "spend" ? r.s.spend : k === "conversions" ? r.s.conversions : k === "revenue" ? r.s.revenue : (r[k] as number));
  const sorted = [...rows].sort((a, b) => {
    const x = val(a, sort.k), z = val(b, sort.k);
    const d = typeof x === "string" ? x.localeCompare(String(z)) : (Number.isFinite(x) ? x : -Infinity) - (Number.isFinite(z as number) ? (z as number) : -Infinity);
    return sort.asc ? d : -d;
  });
  const th = ({ k, children, right = true }: { k: SortKey; children: React.ReactNode; right?: boolean }) => (
    <th key={k} className={`cursor-pointer select-none whitespace-nowrap px-2 py-2 font-medium hover:text-ink ${right ? "text-right" : "text-left"}`} onClick={() => setSort({ k, asc: sort.k === k ? !sort.asc : false })} aria-sort={sort.k === k ? (sort.asc ? "ascending" : "descending") : "none"}>
      {children}{sort.k === k ? (sort.asc ? " ↑" : " ↓") : ""}
    </th>
  );
  const exportCsv = () => downloadCsv(`campaigns-${ds.today}.csv`, [["platform", "account", "campaign", "status", "objective", "daily_budget", "spend", "impressions", "clicks", "ctr", "conversions", "cpa", "revenue", "roas", "roas_target", "yesterday_spend"], ...sorted.map((r) => [r.c.platform, r.acc?.name ?? "", r.c.name, r.c.status, r.c.objective, r.c.dailyBudget, r.s.spend, r.s.impressions, r.s.clicks, r.ctr, r.s.conversions, r.cpa, r.s.revenue, r.roas, r.c.roasTarget ?? "", r.ys])]);

  return (
    <>
      <PageTitle title="Chiến dịch" desc="Số liệu theo kỳ đang chọn. Cột “Hôm qua” so chi tiêu hôm qua với ngân sách ngày để bắt chiến dịch ngừng chạy hoặc tiêu vượt." right={<button className={btn} onClick={exportCsv}><Download size={15} /> Xuất CSV</button>} />
      <Card>
        <div className="mb-3 flex flex-wrap gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-line px-2"><Search size={15} className="text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm chiến dịch / tài khoản" className="w-56 bg-transparent py-1.5 text-sm outline-none" /></label>
          <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Mọi trạng thái</option><option value="active">Đang chạy</option><option value="paused">Tạm dừng</option><option value="ended">Kết thúc</option></select>
          <span className="self-center text-xs text-muted">{sorted.length} chiến dịch</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>{th({ k: "name", children: "Chiến dịch", right: false })}<th className="px-2 text-left font-medium">Trạng thái</th><th className="px-2 text-right font-medium">NS ngày</th>{th({ k: "yPace", children: "Hôm qua" })}{th({ k: "spend", children: "Chi tiêu" })}{th({ k: "ctr", children: "CTR" })}{th({ k: "conversions", children: "Conv." })}{th({ k: "cpa", children: "CPA" })}{th({ k: "revenue", children: "Doanh thu" })}{th({ k: "roas", children: "ROAS" })}</tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.c.id} className="border-b border-line/60 hover:bg-card-2/60">
                  <td className="px-2 py-2"><div className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: platformColor(r.c.platform, dark) }} /><div className="min-w-0"><div className="max-w-[300px] truncate font-medium">{r.c.name}</div><div className="text-xs text-muted">{platformLabel(r.c.platform)} · {r.acc?.name} · {r.c.objective}</div></div></div></td>
                  <td className="px-2">{r.c.status === "active" ? <Badge tone="good">Đang chạy</Badge> : r.c.status === "paused" ? <Badge>Tạm dừng</Badge> : <Badge>Kết thúc</Badge>}</td>
                  <td className="tabular px-2 text-right">{fmtVND(r.c.dailyBudget, true)}</td>
                  <td className="tabular px-2 text-right">{r.c.status !== "active" ? <span className="text-muted">–</span> : r.ys === 0 ? <Badge tone="bad">0đ</Badge> : <span className={r.yPace > 1.25 ? "font-medium text-bad" : ""}>{fmtVND(r.ys, true)} <span className="text-xs text-muted">({fmtPct(r.yPace, 0)})</span></span>}</td>
                  <td className="tabular px-2 text-right font-medium">{fmtVND(r.s.spend, true)}</td>
                  <td className="tabular px-2 text-right">{fmtPct(r.ctr, 2)}</td>
                  <td className="tabular px-2 text-right">{fmtNum(r.s.conversions)}</td>
                  <td className={`tabular px-2 text-right ${r.c.cpaTarget && r.cpa > r.c.cpaTarget ? "text-bad" : ""}`}>{fmtVND(r.cpa, true)}{r.c.cpaTarget && <div className="text-[11px] text-muted">MT {fmtVND(r.c.cpaTarget, true)}</div>}</td>
                  <td className="tabular px-2 text-right">{fmtVND(r.s.revenue, true)}</td>
                  <td className={`tabular px-2 text-right font-medium ${r.c.roasTarget && r.roas < r.c.roasTarget ? "text-bad" : r.c.roasTarget ? "text-good" : ""}`}>{fmtX(r.roas)}{r.c.roasTarget && <div className="text-[11px] font-normal text-muted">MT {fmtX(r.c.roasTarget)}</div>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
