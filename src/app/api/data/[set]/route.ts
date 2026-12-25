import { NextResponse } from "next/server";
import { hasSession } from "@/lib/session";
import { getSetText, SETS, type SetName } from "@/lib/server-data";

export async function GET(_req: Request, { params }: RouteContext<"/api/data/[set]">) {
  if (!(await hasSession())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { set } = await params;
  if (!(SETS as readonly string[]).includes(set)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const text = await getSetText(set as SetName);
  if (text === null) return NextResponse.json({ error: "Chưa có dữ liệu" }, { status: 503 });
  return new NextResponse(text, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, max-age=600" } });
}
