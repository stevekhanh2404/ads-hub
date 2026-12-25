"use client";
import { useTheme } from "next-themes";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { decode, GROUPS, YEARS, type CoreRaw, type Fact } from "@/lib/kpi";
import type { Platform } from "@/lib/palette";
import { comparePair, periodLabel, pick, type CmpMode } from "@/lib/period";

export interface Slicer { years: string[]; months: number[]; brand: string; platform: Platform | "all"; cmpOn: boolean; cmpMode: CmpMode; cmpYear: string; cmpMonths: number[] }
const INIT: Slicer = { years: YEARS, months: [], brand: "all", platform: "all", cmpOn: false, cmpMode: "yoy", cmpYear: "2025", cmpMonths: [] };

interface Ctx { core: CoreRaw; facts: Fact[]; s: Slicer; set: (p: Partial<Slicer>) => void; reset: () => void }
const DataCtx = createContext<Ctx | null>(null);

export function DataProvider({ core, children }: { core: CoreRaw; children: React.ReactNode }) {
  const facts = useMemo(() => decode(core), [core]);
  const [s, setS] = useState<Slicer>(INIT);
  const v = useMemo(() => ({ core, facts, s, set: (p: Partial<Slicer>) => setS((o) => ({ ...o, ...p })), reset: () => setS(INIT) }), [core, facts, s]);
  return <DataCtx.Provider value={v}>{children}</DataCtx.Provider>;
}
export function useData() {
  const c = useContext(DataCtx);
  if (!c) throw new Error("useData outside provider");
  return c;
}

export const brandMatch = (sel: string, b: string) => sel === "all" || sel === b || (sel.startsWith("g:") && GROUPS[sel.slice(2)]?.includes(b));

/**
 * sel  = các tháng đang chọn, cur = dòng số của các tháng đó (biểu đồ xu hướng dùng cái này)
 * A, B = hai vế của mọi phép so sánh, kèm nhãn. Khi chưa bật So sánh, B là cùng kỳ năm trước.
 * Chọn nhiều năm mà chưa bật So sánh thì A là năm mới nhất trong số đó, để tăng giảm luôn có nghĩa.
 */
export function useSlice() {
  const { facts, s } = useData();
  return useMemo(() => {
    const avail = [...new Set(facts.map((f) => f.t))].sort();
    const dim = (f: Fact) => brandMatch(s.brand, f.brand) && (s.platform === "all" || f.platform === s.platform);
    const all = facts.filter(dim);
    const sel = pick(s, avail);
    const multi = s.years.length > 1 && !s.cmpOn;
    const last = [...s.years].sort().at(-1) ?? "2026";
    const pair = comparePair(multi ? { years: [last], months: s.months } : s, s.cmpOn ? { mode: s.cmpMode, year: s.cmpYear, months: s.cmpMonths } : { mode: "yoy", year: "", months: [] }, avail);
    const S = new Set(sel), a = new Set(pair.a), b = new Set(pair.b);
    return { avail, all, sel, inSel: (t: string) => S.has(t), inA: (t: string) => a.has(t), inB: (t: string) => b.has(t), cur: all.filter((f) => S.has(f.t)), A: all.filter((f) => a.has(f.t)), B: all.filter((f) => b.has(f.t)), pair, multi, on: s.cmpOn, selLabel: periodLabel(sel) };
  }, [facts, s]);
}

export function useIsDark() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  return mounted && resolvedTheme === "dark";
}

const cache = new Map<string, Promise<unknown>>();
/** Tải bộ số liệu chi tiết khi mở trang cần tới nó */
export function useSet<T>(names: string[]): { rows: T[] | null; error: string | null } {
  const [st, setSt] = useState<{ key: string; rows: T[] | null; error: string | null }>({ key: "", rows: null, error: null });
  const key = names.join(",");
  useEffect(() => {
    let live = true;
    Promise.all(key.split(",").filter(Boolean).map((n) => {
      if (!cache.has(n)) {
        const p = fetch(`/api/data/${n}`).then((r) => { if (!r.ok) throw new Error(r.status === 401 ? "Phiên đăng nhập đã hết, tải lại trang." : `Không tải được dữ liệu (${r.status})`); return r.json(); });
        p.catch(() => cache.delete(n));
        cache.set(n, p);
      }
      return cache.get(n) as Promise<T[]>;
    })).then((x) => live && setSt({ key, rows: x.flat() as T[], error: null })).catch((e: Error) => live && setSt({ key, rows: null, error: e.message }));
    return () => { live = false; };
  }, [key]);
  return st.key === key ? st : { rows: null, error: null };
}
