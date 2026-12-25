import { NextResponse } from "next/server";
import { evaluateAlerts, latestMonth } from "@/lib/alerts";
import { getCore } from "@/lib/server-data";
import { decode, monthLabel } from "@/lib/kpi";
import { hasSession } from "@/lib/session";
import { channelStatus, sendEmail, sendTelegram } from "@/lib/notify";

export async function GET() {
  if (!(await hasSession())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const core = await getCore();
  const facts = core ? decode(core) : [];
  return NextResponse.json({ alerts: evaluateAlerts(facts), channels: channelStatus(), month: latestMonth(facts) });
}

/** Gửi thủ công từ trang Cảnh báo: body { channel: "telegram" | "email", test?: boolean } */
export async function POST(req: Request) {
  if (!(await hasSession())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { channel, test } = (await req.json().catch(() => ({}))) as { channel?: string; test?: boolean };
  const core = await getCore();
  const facts = core ? decode(core) : [];
  const alerts = test ? [] : evaluateAlerts(facts);
  const title = test ? "🧪 Ads Hub – tin nhắn thử kết nối" : `⚠️ Ads Hub – ${alerts.length} cảnh báo (báo cáo ${monthLabel(latestMonth(facts))})`;
  const result = channel === "email" ? await sendEmail(alerts, title) : await sendTelegram(alerts, title);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
