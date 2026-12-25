import { NextResponse } from "next/server";
import { SESSION_COOKIE, safeEqual, sessionToken } from "@/lib/auth";
import { attemptsLeft, clearAttempts, takeAttempt } from "@/lib/login-limit";

const locked = (wait: number) =>
  NextResponse.json(
    { ok: false, error: `Nhập sai quá nhiều lần. Thử lại sau ${Math.ceil(wait / 60)} phút.` },
    { status: 429, headers: { "Retry-After": String(wait) } },
  );

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => null) ?? {}) as { password?: unknown };
  const token = await sessionToken();
  const pw = process.env.APP_PASSWORD ?? "";
  // Vercel tự ghi x-real-ip, client không giả được
  const ip = req.headers.get("x-real-ip") ?? "local";

  // Đếm trước khi so mật khẩu để các yêu cầu gửi song song không lách được
  const wait = takeAttempt(ip);
  if (wait > 0) return locked(wait);

  if (!token || typeof password !== "string" || !safeEqual(password, pw)) {
    const left = attemptsLeft(ip);
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ ok: false, error: left > 0 ? `Sai mật khẩu. Còn ${left} lần thử.` : "Sai mật khẩu. Đã hết lượt thử, chờ 10 phút." }, { status: 401 });
  }
  clearAttempts(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
