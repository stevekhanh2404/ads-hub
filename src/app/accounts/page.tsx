"use client";
import { useMemo } from "react";
import { useData, useIsDark } from "@/components/providers";
import { Badge, Card, PageTitle } from "@/components/ui";
import { platformLabel } from "@/lib/types";
import { platformColor } from "@/lib/palette";
import { fmtPct, fmtVND } from "@/lib/format";
import { addDays } from "@/lib/dates";

export default function Accounts() {
  const { ds, facts } = useData();
  const dark = useIsDark();
  const y = addDays(ds.today, -1), d7 = addDays(ds.today, -7);
  const stats = useMemo(() => {
    const m = new Map<string, { s7: number; yd: number; active: number; total: number }>();
    for (const a of ds.accounts) m.set(a.id, { s7: 0, yd: 0, active: ds.campaigns.filter((c) => c.accountId === a.id && c.status === "active").length, total: ds.campaigns.filter((c) => c.accountId === a.id).length });
    for (const f of facts) {
      const s = m.get(f.accountId);
      if (!s) continue;
      if (f.date >= d7 && f.date <= y) s.s7 += f.spend;
      if (f.date === y) s.yd += f.spend;
    }
    return m;
  }, [ds, facts, y, d7]);
  const visible = ds.accounts;

  return (
    <>
      <PageTitle title="Tài khoản quảng cáo" desc="Trạng thái, thanh toán, số dư và giới hạn chi tiêu. Số dư/giới hạn hiện nhập tay hoặc từ API – hãy đối chiếu với trang Billing của từng nền tảng." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((a) => {
          const s = stats.get(a.id)!;
          const avg = s.s7 / 7;
          const daysLeft = a.billing === "prepaid" && a.balance !== null && avg > 0 ? a.balance / avg : null;
          const capUsed = a.spendCap ? a.spentAgainstCap / a.spendCap : null;
          return (
            <Card key={a.id} title={<span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: platformColor(a.platform, dark) }} />{a.name}</span>} subtitle={`${platformLabel(a.platform)} · ID ${a.id}`} right={a.status === "active" ? <Badge tone="good">Hoạt động</Badge> : a.status === "limited" ? <Badge tone="warn">Bị giới hạn</Badge> : <Badge tone="bad">Vô hiệu hoá</Badge>}>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted">Thanh toán</dt><dd className="text-right">{a.billing === "prepaid" ? "Trả trước" : "Trả sau"} · {a.paymentMethod || "–"}</dd>
                <dt className="text-muted">Chi tiêu hôm qua</dt><dd className="tabular text-right">{fmtVND(s.yd, true)}</dd>
                <dt className="text-muted">TB 7 ngày</dt><dd className="tabular text-right">{fmtVND(avg, true)}/ngày</dd>
                <dt className="text-muted">Chiến dịch chạy</dt><dd className="tabular text-right">{s.active}/{s.total}</dd>
                {a.billing === "prepaid" && (<><dt className="text-muted">Số dư</dt><dd className="tabular text-right font-medium">{a.balance !== null ? fmtVND(a.balance, true) : "–"} {daysLeft !== null && <Badge tone={daysLeft < 1 ? "bad" : daysLeft < 3 ? "warn" : "good"}>≈ {daysLeft.toFixed(1)} ngày</Badge>}</dd></>)}
                <dt className="text-muted">Người phụ trách</dt><dd className="text-right">{a.owner || "–"}</dd>
              </dl>
              {capUsed !== null && (
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs text-muted"><span>Spending limit</span><span className="tabular">{fmtVND(a.spentAgainstCap, true)} / {fmtVND(a.spendCap!, true)} ({fmtPct(capUsed, 0)})</span></div>
                  <div className="h-2 w-full rounded-full bg-card-2"><div className={`h-2 rounded-full ${capUsed >= 0.98 ? "bg-bad" : capUsed >= 0.9 ? "bg-warn" : "bg-good"}`} style={{ width: `${Math.min(capUsed, 1) * 100}%` }} /></div>
                </div>
              )}
              {a.note && <p className="mt-3 rounded-lg bg-warn/10 px-3 py-2 text-xs text-warn">{a.note}</p>}
            </Card>
          );
        })}
      </div>
    </>
  );
}
