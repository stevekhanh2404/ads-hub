"use client";
import { useEffect, useMemo, useState } from "react";
import { Mail, Send, CheckCircle2, XCircle, AlertTriangle, AlertOctagon, Info } from "lucide-react";
import { useData } from "@/components/providers";
import { Badge, Card, PageTitle, btn } from "@/components/ui";
import { evaluateAlerts, type Severity } from "@/lib/alerts";
import { ALERT_RULES } from "@/config/alert-rules";
import { fmtPct, fmtVND } from "@/lib/format";
import { addDays } from "@/lib/dates";

const SEV: Record<Severity, { label: string; tone: "bad" | "warn" | "info"; Icon: typeof Info }> = {
  critical: { label: "Nghiêm trọng", tone: "bad", Icon: AlertOctagon },
  warning: { label: "Cảnh báo", tone: "warn", Icon: AlertTriangle },
  info: { label: "Thông tin", tone: "info", Icon: Info },
};

function Status ({ ok }: { ok?: boolean }) {
  return (ok ? <Badge tone="good"><CheckCircle2 size={12} /> Đã cấu hình</Badge> : <Badge tone="bad"><XCircle size={12} /> Chưa cấu hình</Badge>);
}

export default function Alerts() {
  const { ds } = useData();
  const alerts = useMemo(() => evaluateAlerts(ds), [ds]);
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
    ["Trạng thái tài khoản", "Tài khoản bị giới hạn / vô hiệu hoá", "Nghiêm trọng"],
    ["Ngừng phân phối", "Chiến dịch Active nhưng hôm qua chi 0đ", "Nghiêm trọng"],
    ["Sắp hết số dư (prepaid)", `Số dư đủ chạy < ${ALERT_RULES.balanceDaysLeft} ngày theo TB 7 ngày`, "Cảnh báo / NT nếu < 1 ngày"],
    ["Spending limit", `Đã dùng ≥ ${fmtPct(ALERT_RULES.spendCapUsed, 0)} giới hạn chi tiêu`, "Cảnh báo"],
    ["Pacing tháng", `> ${fmtPct(ALERT_RULES.pacingOver, 0)} hoặc < ${fmtPct(ALERT_RULES.pacingUnder, 0)} kế hoạch chia theo ngày`, "Cảnh báo / Thông tin"],
    ["Vượt ngân sách ngày", `Hôm qua chi > ${fmtPct(ALERT_RULES.dailyOverspend, 0)} ngân sách ngày`, "Cảnh báo"],
    ["ROAS dưới mục tiêu", `ROAS 3 ngày < ${fmtPct(ALERT_RULES.roasBelowTarget, 0)} mục tiêu (chi 3 ngày ≥ ${fmtVND(ALERT_RULES.minSpend3d, true)})`, "Cảnh báo"],
    ["CPA tăng đột biến", `CPA 3 ngày > ${fmtPct(ALERT_RULES.cpaSpike, 0)} CPA 14 ngày trước đó`, "Cảnh báo"],
  ];

  return (
    <>
      <PageTitle title="Cảnh báo" desc={`Đánh giá trên dữ liệu chốt đến hết ngày ${addDays(ds.today, -1)}. Lịch tự động gửi lúc 08:00 giờ Việt Nam qua Telegram và Email cá nhân.`} />
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={`${alerts.length} cảnh báo đang mở`} subtitle={`${alerts.filter((a) => a.severity === "critical").length} nghiêm trọng · ${alerts.filter((a) => a.severity === "warning").length} cảnh báo · ${alerts.filter((a) => a.severity === "info").length} thông tin`}>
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
          {ds.source !== "demo" && <p className="mt-3 rounded-lg bg-warn/10 p-2 text-xs text-warn">Bạn đang xem dữ liệu CSV nhập trên trình duyệt. Lịch gửi tự động trên server vẫn dùng nguồn dữ liệu server (hiện là demo) cho đến khi kết nối DB/API ở giai đoạn 2.</p>}
        </Card>
        <div className="space-y-4">
          <Card title="Kênh nhận cảnh báo">
            <div className="space-y-4 text-sm">
              <div>
                <div className="flex items-center justify-between"><span className="flex items-center gap-2 font-medium"><Send size={16} /> Telegram</span><Status ok={channels?.telegram} /></div>
                <div className="mt-2 flex gap-2"><button className={btn} disabled={!channels?.telegram || !!busy} onClick={() => send("telegram", true)}>Gửi thử</button><button className={btn} disabled={!channels?.telegram || !!busy} onClick={() => send("telegram", false)}>Gửi cảnh báo hiện tại</button></div>
              </div>
              <div>
                <div className="flex items-center justify-between"><span className="flex items-center gap-2 font-medium"><Mail size={16} /> Email</span><Status ok={channels?.email} /></div>
                <div className="mt-2 flex gap-2"><button className={btn} disabled={!channels?.email || !!busy} onClick={() => send("email", true)}>Gửi thử</button><button className={btn} disabled={!channels?.email || !!busy} onClick={() => send("email", false)}>Gửi cảnh báo hiện tại</button></div>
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
            <table className="w-full text-xs"><tbody>{rules.map(([n, d, s]) => <tr key={n} className="border-t border-line/60 align-top"><td className="py-1.5 pr-2 font-medium">{n}</td><td className="py-1.5 pr-2 text-muted">{d}</td><td className="py-1.5 text-right text-muted">{s}</td></tr>)}</tbody></table>
          </Card>
        </div>
      </div>
    </>
  );
}
