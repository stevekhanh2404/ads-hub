import "server-only";
import nodemailer from "nodemailer";
import type { Alert } from "./alerts";

const ICON = { critical: "🔴", warning: "🟠", info: "🔵" } as const;

export function channelStatus() {
  return {
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    email: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS && process.env.ALERT_EMAIL_TO),
  };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function formatText(alerts: Alert[], title: string) {
  const lines = alerts.map((a) => `${ICON[a.severity]} [${a.platform}] ${a.rule}: ${a.target}${a.value ? ` (${a.value})` : ""}\n   ${a.message}`);
  return `${title}\n\n${lines.join("\n\n") || "✅ Không có cảnh báo."}`;
}

export async function sendTelegram(alerts: Alert[], title: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return { ok: false, error: "Chưa cấu hình TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID" };
  const body = alerts.length
    ? alerts.map((a) => `${ICON[a.severity]} <b>${esc(a.rule)}</b> · ${esc(a.platform)}\n<i>${esc(a.target)}</i>${a.value ? ` — <b>${esc(a.value)}</b>` : ""}\n${esc(a.message)}`).join("\n\n")
    : "✅ Không có cảnh báo.";
  let text = `<b>${esc(title)}</b>\n\n${body}`;
  if (text.length > 4000) text = text.slice(0, 3990) + "\n…";
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  const j = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
  return j.ok ? { ok: true } : { ok: false, error: j.description ?? `HTTP ${res.status}` };
}

export async function sendEmail(alerts: Alert[], title: string) {
  const { SMTP_HOST = "smtp.gmail.com", SMTP_PORT = "465", SMTP_USER, SMTP_PASS, ALERT_EMAIL_TO } = process.env;
  if (!SMTP_USER || !SMTP_PASS || !ALERT_EMAIL_TO) return { ok: false, error: "Chưa cấu hình SMTP_USER / SMTP_PASS / ALERT_EMAIL_TO" };
  const t = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  const color = { critical: "#d03b3b", warning: "#c77700", info: "#2370cd" };
  const rows = alerts.map((a) => `<tr><td style="padding:8px;border-bottom:1px solid #eee;color:${color[a.severity]};font-weight:600">${ICON[a.severity]} ${esc(a.rule)}</td><td style="padding:8px;border-bottom:1px solid #eee">${esc(a.platform)}<br><small>${esc(a.target)}</small></td><td style="padding:8px;border-bottom:1px solid #eee">${a.value ? `<b>${esc(a.value)}</b><br>` : ""}${esc(a.message)}</td></tr>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:760px"><h2>${esc(title)}</h2>${alerts.length ? `<table style="border-collapse:collapse;width:100%;font-size:14px">${rows}</table>` : "<p>✅ Không có cảnh báo.</p>"}<p style="color:#888;font-size:12px">Ads Hub – email tự động.</p></div>`;
  try {
    await t.sendMail({ from: `"Ads Hub" <${SMTP_USER}>`, to: ALERT_EMAIL_TO, subject: title, text: formatText(alerts, title), html });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
