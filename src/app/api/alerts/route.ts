import { NextResponse } from "next/server";
import { evaluateAlerts } from "@/lib/alerts";
import { getDataset } from "@/lib/data";
import { channelStatus, sendEmail, sendTelegram } from "@/lib/notify";

export async function GET() {
  const ds = await getDataset();
  return NextResponse.json({ alerts: evaluateAlerts(ds), channels: channelStatus(), today: ds.today });
}

/** Gửi thủ công từ trang Cảnh báo: body { channel: "telegram" | "email", test?: boolean } */
export async function POST(req: Request) {
  const { channel, test } = (await req.json().catch(() => ({}))) as { channel?: string; test?: boolean };
  const ds = await getDataset();
  const alerts = test ? [] : evaluateAlerts(ds);
  const title = test ? "🧪 Ads Hub – tin nhắn thử kết nối" : `⚠️ Ads Hub – ${alerts.length} cảnh báo (${ds.today})`;
  const result = channel === "email" ? await sendEmail(alerts, title) : await sendTelegram(alerts, title);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
