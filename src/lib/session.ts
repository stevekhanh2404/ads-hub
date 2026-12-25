import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, safeEqual, sessionToken } from "./auth";

export async function hasSession(): Promise<boolean> {
  const jar = await cookies();
  const token = await sessionToken();
  if (!token) return !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "development"; // chạy local không đặt mật khẩu
  return safeEqual(jar.get(SESSION_COOKIE)?.value ?? "", token);
}
export async function requireSession() {
  if (!(await hasSession())) redirect("/login");
}
