import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, safeEqual, sessionToken } from "@/lib/auth";

const PUBLIC = ["/login", "/api/login", "/api/cron/"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();
  const token = await sessionToken();
  if (!token) {
    // Chưa đặt APP_PASSWORD: chỉ cho phép khi chạy local
    if (process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview")
      return new NextResponse("APP_PASSWORD chưa được cấu hình trên Vercel.", { status: 503 });
    return NextResponse.next();
  }
  const cookie = req.cookies.get(SESSION_COOKIE)?.value ?? "";
  if (safeEqual(cookie, token)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL("/login", req.url);
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|jpg|webp)$).*)"],
};
