"use client";
import { useEffect, useMemo, useState } from "react";
import { Mail, Send, CheckCircle2, XCircle, AlertTriangle, AlertOctagon, Info } from "lucide-react";
import { useData } from "@/components/providers";
import { Badge, Card, PageTitle, btn, selectCls } from "@/components/ui";
import { evaluateAlerts, latestMonth, type Severity } from "@/lib/alerts";
import { ALERT_RULES } from "@/config/alert-rules";
import { fmtPct, fmtVND } from "@/lib/format";
import { monthLabel } from "@/lib/kpi";

const SEV: Record<Severity, { label: string; tone: "bad" | "warn" | "info"; Icon: typeof Info }> = {
  critical: { label: "Nghiêm trọng", tone: "bad", Icon: AlertOctagon },
  warning: { label: "Cảnh báo", tone: "warn", Icon: AlertTriangle },
  info: { label: "Thông tin", tone: "info", Icon: Info },
};

function Status ({ ok }: { ok?: boolean }) {
  return (ok ? <Badge tone="good"><CheckCircle2 size={12} /> Đã cấu hình</Badge> : <Badge tone="bad"><XCircle size={12} /> Chưa cấu hình</Badge>);
}

export default function Alerts() {
  const { facts } = useData();
  const months = useMemo(() => [...new Set(facts.map((f) => f.t))].sort().reverse(), [facts]);
  const [pick, setPick] = useState<string | null>(null);
  const t = pick ?? latestMonth(facts);
  const alerts = useMemo(() => evaluateAlerts(facts, t), [facts, t]);
  const [channels, setChannels] = useState<{ telegram: boolean; email: boolean } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { fetch("/api/alerts").then((r) => r.json()).then((j) => setChannels(j.channels)).catch(() => setChannels({ telegram: false, email: false })); }, []);

  const send = async (channel: "telegram" | "email", test: boolean) => {
    setBusy(channel + test); setMsg(null);
    const r = await fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ channel, test }) });
    const j = await r.json().catch(() => ({}));
    setMsg(j.ok ? `✅ Đã gửi qua ${channel === "email" ? "Email" : "Telegram"}. Kiểm tra hộp thư/ứng dụng để xác nhận đã nhận.` : `❌ Gửi thất bại: ${j.error ?? r.status}`);
    setBusy(null);
  };

  const rules = [
    ["Không đạt KPI", `Thực hiện dưới ${fmtPct(ALERT_RULES.kpiWarn, 0)} KPI, đỏ nếu dưới ${fmtPct(ALERT_RULES.kpiCritical, 0)}`],
    ["Chi lệch ngân sách", `Một nhãn hàng lệch quá ${fmtPct(ALERT_RULES.budgetDrift, 0)} (hai chiều)`],
    ["Đơn giá cao hơn kế hoạch", `Trên ${fmtPct(ALERT_RULES.costOverPlan, 0)}, hạng mục chi từ ${fmtVND(ALERT_RULES.minSpend, true)}`],
    ["Đơn giá tăng nhanh", `Cao hơn bình quân 3 tháng trước ${fmtPct(ALERT_RULES.costSpike, 0)}`],
  ];

  return (
    <>
      <PageTitle title="Cảnh báo" desc="Chấm theo báo cáo KPI từng tháng. Lịch tự động gửi 08:00 ngày 5 hằng tháng qua Telegram và Email, sau khi đã cấu hình." right={<select className={selectCls} aria-label="Tháng" value={t} onChange={(e) => setPick(e.target.value)}>{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>} />
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={`${alerts.length} điểm cần xem ở ${monthLabel(t || "2026-01")}`} subtitle={`${alerts.filter((a) => a.severity === "critical").length} nghiêm trọng · ${alerts.filter((a) => a.severity === "warning").length} cảnh báo · ${alerts.filter((a) => a.severity === "info").length} thông tin`}>
          {alerts.length === 0 ? <p className="py-6 text-center text-sm text-muted">✅ Không có cảnh báo nào.</p> : (
            <ul className="space-y-2">
              {alerts.map((a) => {
                const s = SEV[a.severity];
                return (
                  <li key={a.id} className="flex gap-3 rounded-xl border border-line p-3">
                    <s.Icon size={18} className={`mt-0.5 shrink-0 ${a.severity === "critical" ? "text-bad" : a.severity === "warning" ? "text-warn" : "text-accent"}`} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{a.rule}</span><Badge tone={s.tone}>{s.label}</Badge><Badge>{a.platform}</Badge>{a.value && <span className="tabular text-sm font-semibold">{a.value}</span>}</div>
                      <div className="mt-0.5 text-sm">{a.target}</div>
                      <p className="mt-1 text-xs text-muted">{a.message}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <div className="space-y-4">
          <Card title="Kênh nhận cảnh báo">
            <div className="space-y-4 text-sm">
              <div>
                <div className="flex items-center justify-between"><span className="flex items-center gap-2 font-medium"><Send size={16} /> Telegram</span><Status ok={channels?.telegram} /></div>
                <div className="mt-2 flex gap-2"><button className={btn} disabled={!channels?.telegram || !!busy} onClick={() => send("telegram", true)}>Gửi thử</button><button className={btn} disabled={!channels?.telegram || !!busy} onClick={() => send("telegram", false)}>Gửi tháng mới nhất</button></div>
              </div>
              <div>
                <div className="flex items-center justify-between"><span className="flex items-center gap-2 font-medium"><Mail size={16} /> Email</span><Status ok={channels?.email} /></div>
                <div className="mt-2 flex gap-2"><button className={btn} disabled={!channels?.email || !!busy} onClick={() => send("email", true)}>Gửi thử</button><button className={btn} disabled={!channels?.email || !!busy} onClick={() => send("email", false)}>Gửi tháng mới nhất</button></div>
              </div>
              {msg && <p className="rounded-lg bg-card-2 p-2 text-xs">{msg}</p>}
              <details className="text-xs text-muted">
                <summary className="cursor-pointer text-ink">Cách cấu hình (biến môi trường trên Vercel)</summary>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  <li><code>TELEGRAM_BOT_TOKEN</code>: tạo bot với @BotFather.</li>
                  <li><code>TELEGRAM_CHAT_ID</code>: nhắn bot 1 tin, mở <code>api.telegram.org/bot&lt;token&gt;/getUpdates</code> lấy <code>chat.id</code>.</li>
                  <li><code>SMTP_USER</code>, <code>SMTP_PASS</code>: Gmail + App Password (cần bật xác minh 2 bước).</li>
                  <li><code>ALERT_EMAIL_TO</code>: email nhận cảnh báo.</li>
                  <li><code>CRON_SECRET</code>: chuỗi ngẫu nhiên để bảo vệ lịch gửi tự động.</li>
                </ul>
              </details>
            </div>
          </Card>
          <Card title="Quy tắc đang áp dụng" subtitle="Sửa ngưỡng trong src/config/alert-rules.ts">
            <table className="w-full text-xs"><tbody>{rules.map(([n, d]) => <tr key={n} className="border-t border-line/60 align-top"><td className="py-1.5 pr-2 font-medium">{n}</td><td className="py-1.5 pr-2 text-muted">{d}</td></tr>)}</tbody></table>
          </Card>
        </div>
      </div>
    </>
  );
}
