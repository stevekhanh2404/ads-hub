/** Mọi phép chọn kỳ đều quy về danh sách tháng "YYYY-MM" thật sự có số */
export type CmpMode = "yoy" | "prev" | "custom";
export interface Sel { years: string[]; months: number[] }
export interface Pair { a: string[]; b: string[]; labelA: string; labelB: string; note: string | null }

const mm = (t: string) => Number(t.slice(5));
const key = (y: string | number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
export const QUARTERS = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12]];
export const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
export const shiftMonth = (t: string, n: number) => new Date(Date.UTC(Number(t.slice(0, 4)), mm(t) - 1 + n, 1)).toISOString().slice(0, 7);

/** months rỗng = cả năm */
export const pick = (sel: Sel, avail: string[]) => avail.filter((t) => sel.years.includes(t.slice(0, 4)) && (!sel.months.length || sel.months.includes(mm(t))));

function monthsLabel(ms: number[]) {
  const q = QUARTERS.findIndex((x) => sameSet(x, ms));
  if (q >= 0) return `Q${q + 1}`;
  const s = [...ms].sort((a, b) => a - b);
  if (s.length === 1) return `T${s[0]}`;
  return s.at(-1)! - s[0] === s.length - 1 ? `T${s[0]}–T${s.at(-1)}` : s.map((m) => `T${m}`).join(", ");
}

export function periodLabel(ts: string[]): string {
  if (!ts.length) return "chưa có số";
  const by = new Map<string, number[]>();
  for (const t of ts) by.set(t.slice(0, 4), [...(by.get(t.slice(0, 4)) ?? []), mm(t)]);
  const ys = [...by];
  if (ys.length === 1) return ys[0][1].length === 12 ? `cả năm ${ys[0][0]}` : `${monthsLabel(ys[0][1])}/${ys[0][0]}`;
  if (ys.every(([, m]) => sameSet(m, ys[0][1]))) return ys[0][1].length === 12 ? `cả năm ${ys.map(([y]) => y).join(", ")}` : `${monthsLabel(ys[0][1])} các năm ${ys.map(([y]) => y).join(", ")}`;
  const s = [...ts].sort(), first = s[0], last = s.at(-1)!;
  const n = (Number(last.slice(0, 4)) - Number(first.slice(0, 4))) * 12 + mm(last) - mm(first) + 1;
  if (n === s.length) return `T${mm(first)}/${first.slice(0, 4)}–T${mm(last)}/${last.slice(0, 4)}`;
  return ys.map(([y, m]) => (m.length === 12 ? y : `${monthsLabel(m)}/${y}`)).join(" + ");
}

export function comparePair(sel: Sel, cmp: { mode: CmpMode; year: string; months: number[] }, avail: string[]): Pair {
  let a = pick(sel, avail), b: string[] = [], note: string | null = null;
  const has = new Set(avail);
  const wholeYear = sel.months.length === 0 || sel.months.length === 12;
  if (cmp.mode === "yoy" || (cmp.mode === "prev" && wholeYear)) {
    const want = a.map((t) => shiftMonth(t, -12));
    b = want.filter((t) => has.has(t));
    if (b.length && b.length < want.length) a = a.filter((t) => has.has(shiftMonth(t, -12)));
  } else if (cmp.mode === "prev") {
    b = a.length ? a.map((_, i) => shiftMonth(a[0], i - a.length)).filter((t) => has.has(t)) : [];
  } else {
    b = pick({ years: [cmp.year], months: cmp.months }, avail);
    const same = sel.years.length === 1 && sameSet(sel.months.length ? sel.months : QUARTERS.flat(), cmp.months.length ? cmp.months : QUARTERS.flat());
    if (same && a.length && b.length) {
      const am = new Set(a.map(mm)), bm = new Set(b.map(mm)), before = a.length + b.length;
      a = a.filter((t) => bm.has(mm(t))); b = b.filter((t) => am.has(mm(t)));
      if (a.length + b.length < before) note = "Chỉ tính những tháng cả hai kỳ đều đã có số.";
    }
  }
  if (a.length && b.length && a.length !== b.length) note = `Hai kỳ dài khác nhau: ${a.length} tháng so với ${b.length} tháng. Hãy nhìn cột bình quân tháng.`;
  return { a, b, labelA: periodLabel(a), labelB: periodLabel(b), note };
}

/** Khoá kỳ cho trang so sánh nhiều kỳ */
export type Grain = "year" | "quarter" | "month";
export function periodsOf(g: Grain, avail: string[]): { key: string; label: string; ts: string[] }[] {
  const m = new Map<string, string[]>();
  for (const t of avail) {
    const y = t.slice(0, 4), k = g === "year" ? y : g === "month" ? t : `${y}-Q${Math.ceil(mm(t) / 3)}`;
    m.set(k, [...(m.get(k) ?? []), t]);
  }
  const full = g === "year" ? 12 : g === "quarter" ? 3 : 1;
  return [...m].map(([k, ts]) => ({ key: k, ts, label: (g === "year" ? k : g === "month" ? `T${mm(k)}/${k.slice(2, 4)}` : `${k.slice(5)}/${k.slice(2, 4)}`) + (ts.length < full ? ` (${ts.length} tháng)` : "") }));
}
export const tKey = key;
