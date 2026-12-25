"use client";
import { useMemo, useState } from "react";
import { brandMatch, useData, useIsDark, useSet, useSlice } from "@/components/providers";
import { Card, Kpi, Loading, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { PairChart, sumOf } from "@/components/compare";
import { DataTable } from "@/components/table";
import { PLATFORMS, platformColor } from "@/lib/palette";
import { monthLabel, ratio } from "@/lib/kpi";
import { fmtCost, fmtNum, fmtPct, fmtVND } from "@/lib/format";

/** tháng, nền tảng, nhãn hàng, mục tiêu, tên, reach, hiển thị, click, tương tác, view, follow, chi */
type Ad = [string, string, string, string, string, number | null, number | null, number | null, number | null, number | null, number | null, number];

export default function Campaigns() {
  const { s } = useData();
  const dark = useIsDark();
  const { inSel, inA, inB, pair, on, multi, selLabel } = useSlice();
  const yrs = [...new Set([...s.years, ...(multi ? [] : pair.b.map((t) => t.slice(0, 4)))])].sort();
  const { rows, error } = useSet<Ad>(yrs.map((y) => `ads-${y}`));
  const [q, setQ] = useState("");
  const [obj, setObj] = useState("all");
  const match = useMemo(() => {
    const k = q.trim().toLocaleLowerCase("vi");
    return (rows ?? []).filter((r) => brandMatch(s.brand, r[2]) && (s.platform === "all" || r[1] === s.platform) && (obj === "all" || r[3] === obj) && (!k || r[4].toLocaleLowerCase("vi").includes(k)));
  }, [rows, s.brand, s.platform, q, obj]);
  const list = useMemo(() => match.filter((r) => (on ? inA(r[0]) : inSel(r[0]))), [match, on, inA, inSel]);
  const base = useMemo(() => (multi ? [] : match.filter((r) => inB(r[0]))), [match, multi, inB]);
  const objs = useMemo(() => [...new Set((rows ?? []).map((r) => r[3]))].sort(), [rows]);
  const mon = useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    for (const r of list) { const o = m.get(r[0]) ?? {}; o[r[1]] = (o[r[1]] ?? 0) + 1; m.set(r[0], o); }
    return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([t, o]) => ({ t: monthLabel(t), ...o }));
  }, [list]);
  if (!rows) return <Loading error={error} />;
  const T = (l: Ad[]) => ({ n: l.length, s: sumOf(l, (r) => r[11]), c: sumOf(l, (r) => r[7]), i: sumOf(l, (r) => r[6]) });
  const x = T(list), y = T(base), vs = base.length && pair.a.length === pair.b.length ? pair.labelB : undefined;
  const d = (p: number, r: number, up?: boolean) => (vs ? { cur: p, prev: r, vs, ...(up === undefined ? { neutral: true } : { higherIsBetter: up }) } : {});
  const count = (t: string) => match.filter((r) => r[0] === t).length;
  return (
    <>
      <PageTitle title={`Chiến dịch · ${on ? pair.labelA : selLabel}`} desc="Từng chiến dịch theo tháng, lấy từ các sheet QUẢNG CÁO FACEBOOK, GOOGLE, TIKTOK, ZALO. Một chiến dịch chạy 2 tháng sẽ có 2 dòng." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Dòng chiến dịch × tháng" value={fmtNum(x.n)} {...d(x.n, y.n)} />
        <Kpi label="Tổng chi" value={fmtVND(x.s, true)} {...(vs ? d(x.s, y.s) : { hint: `Bình quân ${fmtVND(ratio(x.s, x.n), true)}/dòng` })} />
        <Kpi label="CPM bình quân" value={fmtVND(ratio(x.s, x.i) * 1000)} {...(vs ? d(ratio(x.s, x.i), ratio(y.s, y.i), false) : { hint: `${fmtNum(x.i)} hiển thị` })} />
        <Kpi label="CTR bình quân" value={fmtPct(ratio(x.c, x.i), 2)} {...(vs ? d(ratio(x.c, x.i), ratio(y.c, y.i), true) : { hint: `${fmtNum(x.c)} click` })} />
      </div>
      <Card className="mt-4" title="Số chiến dịch chạy mỗi tháng" subtitle="Số chiến dịch tăng nhanh hơn ngân sách thì tiền mỗi chiến dịch mỏng đi">
        {on ? <PairChart height={220} fmt={fmtNum} get={(t) => count(t) || null} /> : <ComboChart data={mon} xKey="t" height={220} fmt={fmtNum} series={PLATFORMS.filter((p) => mon.some((x) => p in x)).map((p) => ({ key: p, label: p, color: platformColor(p, dark), stack: "s" }))} />}
      </Card>
      <Card className="mt-4" title="Danh sách" right={<div className="flex flex-wrap gap-2"><input className={`${selectCls} w-56`} placeholder="Tìm tên chiến dịch…" aria-label="Tìm tên chiến dịch" value={q} onChange={(e) => setQ(e.target.value)} /><select className={selectCls} aria-label="Mục tiêu" value={obj} onChange={(e) => setObj(e.target.value)}><option value="all">Mọi mục tiêu</option>{objs.map((o) => <option key={o}>{o}</option>)}</select></div>}>
        <DataTable file="chien-dich.csv" rows={list} id={(_, i) => String(i)} sort={{ key: "s", desc: true }} cols={[
          { key: "t", label: "Tháng", value: (r) => r[0], cell: (r) => <span className="tabular whitespace-nowrap">{monthLabel(r[0])}</span> },
          { key: "p", label: "Nền tảng", value: (r) => r[1] },
          { key: "b", label: "Nhãn hàng", value: (r) => r[2], cell: (r) => <span className="whitespace-nowrap">{r[2]}</span> },
          { key: "o", label: "Mục tiêu", value: (r) => r[3] },
          { key: "n", label: "Chiến dịch", value: (r) => r[4], width: "min-w-72 max-w-md" },
          { key: "s", label: "Chi", num: true, value: (r) => r[11], cell: (r) => fmtNum(r[11]) },
          { key: "r", label: "Reach", num: true, value: (r) => r[5], cell: (r) => fmtNum(r[5] ?? NaN) },
          { key: "i", label: "Hiển thị", num: true, value: (r) => r[6], cell: (r) => fmtNum(r[6] ?? NaN) },
          { key: "c", label: "Click", num: true, value: (r) => r[7], cell: (r) => fmtNum(r[7] ?? NaN) },
          { key: "e", label: "Tương tác", num: true, value: (r) => r[8], cell: (r) => fmtNum(r[8] ?? NaN) },
          { key: "v", label: "View", num: true, value: (r) => r[9], cell: (r) => fmtNum(r[9] || NaN) },
          { key: "cpm", label: "CPM", num: true, value: (r) => (r[6] ? (r[11] / r[6]) * 1000 : null), cell: (r) => fmtCost(r[6] ? (r[11] / r[6]) * 1000 : NaN) },
          { key: "cpc", label: "CPC", num: true, value: (r) => (r[7] ? r[11] / r[7] : null), cell: (r) => fmtCost(r[7] ? r[11] / r[7] : NaN) },
          { key: "ctr", label: "CTR", num: true, value: (r) => (r[6] && r[7] !== null ? r[7] / r[6] : null), cell: (r) => fmtPct(r[6] && r[7] !== null ? r[7] / r[6] : NaN, 2) },
        ]} />
      </Card>
    </>
  );
}
