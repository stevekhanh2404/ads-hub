import { NextResponse } from "next/server";
import { evaluateAlerts } from "@/lib/alerts";
import { getDataset } from "@/lib/data";
import { channelStatus, sendEmail, sendTelegram } from "@/lib/notify";

/** Vercel gọi route này theo lịch, kèm header Authorization: Bearer $CRON_SECRET */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ds = await getDataset();
  const alerts = evaluateAlerts(ds).filter((a) => a.severity !== "info" || process.env.ALERT_INCLUDE_INFO === "1");
  if (!alerts.length) return NextResponse.json({ sent: false, reason: "no alerts" });
  const title = `⚠️ Ads Hub – ${alerts.length} cảnh báo (${ds.today})`;
  const ch = channelStatus();
  const results = {
    telegram: ch.telegram ? await sendTelegram(alerts, title) : { ok: false, error: "not configured" },
    email: ch.email ? await sendEmail(alerts, title) : { ok: false, error: "not configured" },
  };
  return NextResponse.json({ sent: true, count: alerts.length, results });
}
