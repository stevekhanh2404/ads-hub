"use client";
import { useState } from "react";
import { brandMatch, useData, useIsDark, useSet, useSlice } from "@/components/providers";
import { Card, Kpi, Loading, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { DataTable } from "@/components/table";
import { platformColor } from "@/lib/palette";
import { ratio } from "@/lib/kpi";
import { fmtNum, fmtPct, fmtShort, fmtVND } from "@/lib/format";

/** tháng, nền tảng, nhãn, tỉnh, hiển thị, tiếp cận, tương tác, click, chi */
type G = [string, "Facebook" | "Google", string, string, number | null, number | null, number | null, number | null, number | null];

export default function Geo() {
  const { s } = useData();
  const dark = useIsDark();
  const { rows, error } = useSet<G>(["geo"]);
  const [p, setP] = useState<"Facebook" | "Google">("Facebook");
  const { inSel, inA, inB, pair, on, multi, selLabel } = useSlice();
  const roll = (keep: (t: string) => boolean) => {
    const m = new Map<string, { i: number; r: number; e: number; c: number; s: number }>();
    for (const x of rows ?? []) {
      if (x[1] !== p || !keep(x[0])) continue;
      if (s.brand !== "all" && !(brandMatch(s.brand, x[2]) || (s.brand === "g:Barona" && x[2] === "Barona (chung)") || (s.brand === "g:Xuất khẩu" && x[2].includes("USA")))) continue;
      const o = m.get(x[3]) ?? { i: 0, r: 0, e: 0, c: 0, s: 0 };
      o.i += x[4] ?? 0; o.r += x[5] ?? 0; o.e += x[6] ?? 0; o.c += x[7] ?? 0; o.s += x[8] ?? 0; m.set(x[3], o);
    }
    return m;
  };
  const all = [...roll(on ? inA : inSel)].sort((a, b) => b[1].i - a[1].i), old = multi ? new Map() as ReturnType<typeof roll> : roll(inB);
  const oldT = [...old.values()].reduce((a, x) => a + x.i, 0), cmp = oldT > 0 && !multi;
  if (!rows) return <Loading error={error} />;
  const T = all.reduce((a, [, x]) => ({ i: a.i + x.i, s: a.s + x.s }), { i: 0, s: 0 });
  const top2 = all.slice(0, 2);
  return (
    <>
      <PageTitle title={`Khu vực · ${on ? pair.labelA : selLabel}`} desc="Hiển thị quảng cáo theo tỉnh thành cũ (63 tỉnh), từ sheet VỊ TRÍ FB và VỊ TRÍ GG." right={<select className={selectCls} aria-label="Nền tảng" value={p} onChange={(e) => setP(e.target.value as typeof p)}><option>Facebook</option><option>Google</option></select>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3"><Kpi label="Tổng hiển thị" value={fmtShort(T.i)} {...(cmp && pair.a.length === pair.b.length ? { cur: T.i, prev: oldT, vs: pair.labelB } : {})} /><Kpi label="Hai tỉnh cao nhất chiếm" value={fmtPct(ratio(top2.reduce((a, x) => a + x[1].i, 0), T.i))} hint={top2.map((x) => x[0]).join(", ")} /><Kpi label="Số tỉnh, vùng có số" value={fmtNum(all.length)} /></div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="20 tỉnh hiển thị nhiều nhất"><ComboChart vertical labels height={560} data={all.slice(0, 20).map(([n, x]) => ({ n, i: x.i }))} xKey="n" series={[{ key: "i", label: "Hiển thị", color: platformColor(p, dark) }]} /></Card>
        <Card title="Bảng đầy đủ"><DataTable file={`khu-vuc-${p}.csv`} maxH="560px" page={80} rows={all} id={(x) => x[0]} cols={[
          { key: "n", label: "Tỉnh", value: (x) => x[0] }, { key: "i", label: "Hiển thị", num: true, value: (x) => x[1].i, cell: (x) => fmtNum(x[1].i) }, { key: "p", label: "Tỷ trọng", num: true, value: (x) => x[1].i / T.i, cell: (x) => fmtPct(x[1].i / T.i) },
          ...(cmp ? [{ key: "op", label: `Tỷ trọng ${pair.labelB}`, num: true, value: (x: (typeof all)[number]) => (old.get(x[0])?.i ?? 0) / oldT, cell: (x: (typeof all)[number]) => fmtPct((old.get(x[0])?.i ?? 0) / oldT) }] : []),
          ...(p === "Facebook" ? [{ key: "r", label: "Tiếp cận", num: true, value: (x: (typeof all)[number]) => x[1].r, cell: (x: (typeof all)[number]) => fmtNum(x[1].r) }, { key: "e", label: "Tương tác", num: true, value: (x: (typeof all)[number]) => x[1].e, cell: (x: (typeof all)[number]) => fmtNum(x[1].e) }, { key: "s", label: "Chi (từ 2026)", num: true, value: (x: (typeof all)[number]) => x[1].s || null, cell: (x: (typeof all)[number]) => (x[1].s ? fmtVND(x[1].s, true) : "–") }] : [{ key: "c", label: "Click", num: true, value: (x: (typeof all)[number]) => x[1].c, cell: (x: (typeof all)[number]) => fmtNum(x[1].c) }, { key: "ctr", label: "CTR", num: true, value: (x: (typeof all)[number]) => ratio(x[1].c, x[1].i), cell: (x: (typeof all)[number]) => fmtPct(ratio(x[1].c, x[1].i), 2) }]),
        ]} /></Card>
      </div>
      <p className="mt-3 text-xs text-muted">Năm 2024 sheet khu vực gộp Gia Vị và Lẩu thành “Barona (chung)”, nên chọn riêng Gia Vị hoặc Lẩu sẽ chỉ có số từ 2025.</p>
    </>
  );
}
