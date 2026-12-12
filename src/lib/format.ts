const nf = new Intl.NumberFormat("vi-VN");
export const fmtNum = (n: number) => (Number.isFinite(n) ? nf.format(Math.round(n)) : "–");
export function fmtVND(n: number, compact = false): string {
  if (!Number.isFinite(n)) return "–";
  if (compact) {
    const a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + " tỷ";
    if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + " tr";
    if (a >= 1e3) return (n / 1e3).toFixed(0) + "k";
  }
  return nf.format(Math.round(n)) + " ₫";
}
export const fmtPct = (n: number, d = 1) => (Number.isFinite(n) ? (n * 100).toFixed(d) + "%" : "–");
export const fmtX = (n: number) => (Number.isFinite(n) ? n.toFixed(2) + "x" : "–");
