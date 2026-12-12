"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Dataset, Platform } from "@/lib/types";
import { addDays, monthOf } from "@/lib/dates";
import { buildFacts, type Fact } from "@/lib/metrics";
import { loadImported, mergeImported, type ImportedData } from "@/lib/importer";

export type RangeKey = "7d" | "14d" | "30d" | "mtd" | "lastMonth" | "90d";
export const RANGES: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "7 ngày" },
  { key: "14d", label: "14 ngày" },
  { key: "30d", label: "30 ngày" },
  { key: "mtd", label: "Tháng này" },
  { key: "lastMonth", label: "Tháng trước" },
  { key: "90d", label: "90 ngày" },
];

export function rangeDates(key: RangeKey, today: string): { from: string; to: string; prevFrom: string; prevTo: string } {
  const y = addDays(today, -1);
  const span = (n: number) => ({ from: addDays(y, -(n - 1)), to: y, prevFrom: addDays(y, -(2 * n - 1)), prevTo: addDays(y, -n) });
  if (key === "7d") return span(7);
  if (key === "14d") return span(14);
  if (key === "30d") return span(30);
  if (key === "90d") return span(90);
  if (key === "mtd") {
    const from = `${monthOf(y)}-01`;
    const n = Number(y.slice(8)) ;
    const pm = monthOf(addDays(from, -1));
    return { from, to: y, prevFrom: `${pm}-01`, prevTo: `${pm}-${String(n).padStart(2, "0")}` };
  }
  const lmEnd = addDays(`${monthOf(y)}-01`, -1);
  const lmStart = `${monthOf(lmEnd)}-01`;
  const pEnd = addDays(lmStart, -1);
  return { from: lmStart, to: lmEnd, prevFrom: `${monthOf(pEnd)}-01`, prevTo: pEnd };
}

interface Ctx {
  ds: Dataset;
  facts: Fact[];
  imported: ImportedData | null;
  setImported: (d: ImportedData | null) => void;
  range: RangeKey;
  setRange: (r: RangeKey) => void;
  platforms: Platform[];
  setPlatforms: (p: Platform[]) => void;
  accountId: string;
  setAccountId: (a: string) => void;
}
const DataCtx = createContext<Ctx | null>(null);

function DataProvider({ initial, children }: { initial: Dataset; children: React.ReactNode }) {
  const [imported, setImportedState] = useState<ImportedData | null>(null);
  const [range, setRange] = useState<RangeKey>("30d");
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accountId, setAccountId] = useState("all");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setImportedState(loadImported()), []);
  const setImported = (d: ImportedData | null) => {
    setImportedState(d);
    if (d) localStorage.setItem("adshub:import", JSON.stringify(d));
    else localStorage.removeItem("adshub:import");
  };
  const ds = useMemo(() => (imported ? mergeImported(initial, imported) : initial), [initial, imported]);
  const facts = useMemo(() => buildFacts(ds), [ds]);
  return (
    <DataCtx.Provider value={{ ds, facts, imported, setImported, range, setRange, platforms, setPlatforms, accountId, setAccountId }}>
      {children}
    </DataCtx.Provider>
  );
}

export function useData() {
  const c = useContext(DataCtx);
  if (!c) throw new Error("useData outside provider");
  return c;
}

/** Facts đã áp bộ lọc chung (kỳ, nền tảng, tài khoản) + kỳ trước để so sánh */
export function useFiltered() {
  const { ds, facts, range, platforms, accountId } = useData();
  return useMemo(() => {
    const r = rangeDates(range, ds.today);
    const dim = (f: Fact) => (platforms.length === 0 || platforms.includes(f.platform)) && (accountId === "all" || f.accountId === accountId);
    const cur: Fact[] = [], prev: Fact[] = [];
    for (const f of facts) {
      if (!dim(f)) continue;
      if (f.date >= r.from && f.date <= r.to) cur.push(f);
      else if (f.date >= r.prevFrom && f.date <= r.prevTo) prev.push(f);
    }
    return { ...r, cur, prev, dim };
  }, [ds.today, facts, range, platforms, accountId]);
}

export function useIsDark() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  return mounted && resolvedTheme === "dark";
}

export function Providers({ initial, children }: { initial: Dataset; children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <DataProvider initial={initial}>{children}</DataProvider>
    </ThemeProvider>
  );
}
