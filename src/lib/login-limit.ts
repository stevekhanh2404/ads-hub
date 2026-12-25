import "server-only";

// Lớp 1: đếm trong bộ nhớ, trả thông báo rõ ràng cho người dùng.
// Mỗi instance của Vercel có bộ đếm riêng và mất khi khởi động lại. Muốn chặn chắc cần thêm rule rate limit cho POST /api/login trong Vercel Firewall.
export const MAX_ATTEMPTS = 5;
export const WINDOW_MS = 10 * 60 * 1000;
const MAX_KEYS = 5000;

const hits = new Map<string, { count: number; resetAt: number }>();

/** Ghi nhận một lần thử. Trả về số giây phải chờ nếu đã quá giới hạn, ngược lại trả 0. */
export function takeAttempt(ip: string, now = Date.now()): number {
  let h = hits.get(ip);
  if (!h || h.resetAt <= now) {
    if (hits.size >= MAX_KEYS) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      if (hits.size >= MAX_KEYS) hits.delete(hits.keys().next().value!);
    }
    h = { count: 0, resetAt: now + WINDOW_MS };
    hits.set(ip, h);
  }
  if (h.count >= MAX_ATTEMPTS) return Math.ceil((h.resetAt - now) / 1000);
  h.count++;
  return 0;
}

export function attemptsLeft(ip: string): number {
  return Math.max(0, MAX_ATTEMPTS - (hits.get(ip)?.count ?? 0));
}

export function clearAttempts(ip: string) {
  hits.delete(ip);
}
