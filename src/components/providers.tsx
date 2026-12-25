"use client";
import { useTheme } from "next-themes";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { decode, GROUPS, YEARS, type CoreRaw, type Fact } from "@/lib/kpi";
import type { Platform } from "@/lib/palette";

export interface Slicer { years: string[]; from: number; to: number; brand: string; platform: Platform | "all" }
const INIT: Slicer = { years: YEARS, from: 1, to: 12, brand: "all", platform: "all" };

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
 * cur = mọi dòng khớp bộ lọc.
 * same = cùng nhãn hàng/nền tảng nhưng mọi năm chỉ lấy những tháng mà năm mới nhất ĐÃ CÓ số (so sánh cùng kỳ).
 */
export function useSlice() {
  const { facts, s } = useData();
  return useMemo(() => {
    const dim = (f: Fact) => brandMatch(s.brand, f.brand) && (s.platform === "all" || f.platform === s.platform) && f.month >= s.from && f.month <= s.to;
    const last = [...s.years].sort().at(-1) ?? "2026";
    const have = new Set(facts.filter((f) => f.year === last).map((f) => f.month));
    const all = facts.filter(dim);
    const cur = all.filter((f) => s.years.includes(f.year));
    const same = all.filter((f) => have.has(f.month));
    const ms = [...have].filter((m) => m >= s.from && m <= s.to).sort((a, b) => a - b);
    const prev = String(Number(last) - 1);
    const span = ms.length ? (ms.length === 1 ? `T${ms[0]}` : `T${ms[0]}–T${ms.at(-1)}`) : "–";
    return { cur, same, last, prev, span, months: ms, dim, hasPrev: YEARS.includes(prev) };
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
