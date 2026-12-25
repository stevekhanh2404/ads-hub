const nf = new Intl.NumberFormat("vi-VN");
/** Số lẻ kiểu Việt Nam: dấu phẩy thập phân, dấu chấm hàng nghìn */
const dec = (n: number, max: number, min = 0) => n.toLocaleString("vi-VN", { minimumFractionDigits: min, maximumFractionDigits: max });
export const fmtNum = (n: number) => (Number.isFinite(n) ? nf.format(Math.round(n)) : "–");
export function fmtVND(n: number, compact = false): string {
  if (!Number.isFinite(n)) return "–";
  if (compact) {
    const a = Math.abs(n);
    if (a >= 1e9) return dec(n / 1e9, 2) + " tỷ";
    if (a >= 1e6) return dec(n / 1e6, 1) + " tr";
    if (a >= 1e3) return dec(n / 1e3, 0) + "k";
  }
  return nf.format(Math.round(n)) + " ₫";
}
export const fmtPct = (n: number, d = 1) => (Number.isFinite(n) ? dec(n * 100, d, d) + "%" : "–");
export const fmtX = (n: number) => (Number.isFinite(n) ? dec(n, 2, 2) + "x" : "–");
/** Đơn giá: dưới 100đ giữ 1 số lẻ vì chênh vài đồng đã là vài chục phần trăm */
export const fmtCost = (n: number) => (!Number.isFinite(n) ? "–" : n < 100 ? dec(n, 1, 1) + " ₫" : fmtNum(n) + " ₫");
export const fmtShort = (n: number) => { const a = Math.abs(n); return !Number.isFinite(n) ? "–" : a >= 1e9 ? dec(n / 1e9, 1) + " tỷ" : a >= 1e6 ? dec(n / 1e6, 1) + " tr" : a >= 1e4 ? dec(n / 1e3, 0) + "k" : fmtNum(n); };
export const fmtDelta = (n: number, d = 1) => (Number.isFinite(n) ? `${n >= 0 ? "+" : "−"}${dec(Math.abs(n) * 100, d, d)}%` : "–");
