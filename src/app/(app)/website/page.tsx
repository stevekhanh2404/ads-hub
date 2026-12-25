"use client";
import { useMemo } from "react";
import { useData, useIsDark, useSlice } from "@/components/providers";
import { Card, Kpi, PageTitle } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { sumOf } from "@/components/compare";
import { DataTable } from "@/components/table";
import { accent, yearColor } from "@/lib/palette";
import { monthLabel, ratio, YEARS } from "@/lib/kpi";
import { fmtNum, fmtPct, fmtShort } from "@/lib/format";

const GROUP: Record<string, string> = { "Organic Search": "Tìm kiếm tự nhiên", "Paid Search": "Tìm kiếm trả phí", Direct: "Trực tiếp", Display: "Display và video trả phí", "Paid Video": "Display và video trả phí", "Paid Social": "Mạng xã hội", "Organic Social": "Mạng xã hội" };
export default function Website() {
  const { core } = useData();
  const dark = useIsDark();
  const { sel, pair, on, multi, inSel, inA, selLabel } = useSlice();
  const { s } = useData();
  const keep = on ? inA : inSel, ts = on ? pair.a : sel, label = on ? pair.labelA : selLabel;
  const all = core.web, W = all.filter((x) => keep(x[0]));
  type Web = (typeof all)[number];
  const at = (m: string) => all.find((x) => x[0] === m);
  // Vài tháng đầu 2024 file thiếu một số cột: mỗi chỉ số tự đếm số tháng có số, thiếu tháng nào thì không tính tăng giảm
  const agg = (l: string[], i: 1 | 2 | 4 | 5, how: "sum" | "mean" | "weighted") => {
    const r = l.map(at).filter((x): x is Web => !!x && typeof x[i] === "number"), n = r.length;
    const total = sumOf(r, (x) => (how === "weighted" ? (x[i] ?? 0) * (x[1] ?? 0) : x[i]));
    return { n, v: !n ? NaN : how === "sum" ? total : how === "mean" ? total / n : total / sumOf(r, (x) => x[1]) };
  };
  const card = (i: 1 | 2 | 4 | 5, how: "sum" | "mean" | "weighted", unit = "") => {
    const x = agg(ts, i, how), y = agg(multi ? [] : pair.b, i, how), ok = y.n > 0 && y.n === x.n && y.n === pair.b.length && x.n === ts.length;
    return { value: x.n ? `${fmtNum(Math.round(x.v))}${unit}` : "–", ...(ok ? { cur: x.v, prev: y.v, vs: pair.labelB } : { hint: x.n < ts.length ? `File chỉ có số ${x.n}/${ts.length} tháng` : `${x.n} tháng` }) };
  };
  const ys = YEARS.filter((y) => s.years.includes(y) || pair.b.some((t) => t.startsWith(y)));
  const byY = Array.from({ length: 12 }, (_, i) => ({ m: `T${i + 1}`, ...Object.fromEntries(ys.map((y) => [y, all.find((x) => x[0] === `${y}-${String(i + 1).padStart(2, "0")}`)?.[1] ?? null])) })).filter((_, i) => !s.months.length || s.months.includes(i + 1) || (on && pair.b.some((t) => Number(t.slice(5)) === i + 1)));
  const order = ["Tìm kiếm tự nhiên", "Tìm kiếm trả phí", "Display và video trả phí", "Mạng xã hội", "Trực tiếp", "Khác"];
  const cols = [accent(dark), "#d28e05", dark ? "#d9434a" : "#ec4647", dark ? "#0f8a5f" : "#008a17", dark ? "#9887ef" : "#6a4ce2", dark ? "#5a5d63" : "#b4bac3"];
  const src = useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    const total = new Map<string, number>(); for (const [t, , v] of core.src) total.set(t, (total.get(t) ?? 0) + v);
    const bad = new Set(core.web.filter((w) => (total.get(w[0]) ?? 0) > (w[4] ?? Infinity) * 1.5).map((w) => w[0]));
    for (const [t, s, v] of core.src) {
      if (bad.has(t)) { m.set(t, {}); continue; }
      const o = m.get(t) ?? {}; const g = GROUP[s] ?? "Khác"; o[g] = (o[g] ?? 0) + v; m.set(t, o); }
    return { rows: [...m].filter(([t]) => keep(t)).sort((a, b) => a[0].localeCompare(b[0])).map(([t, o]) => ({ t: monthLabel(t), ...o })), bad: [...bad].filter(keep).sort().map(monthLabel) };
  }, [core, keep]);
  return (
    <>
      <PageTitle title={`Website barona.vn · ${label}`} desc="Số từ sheet “Lượng truy cập website” trong ba file năm." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Lượt truy cập" {...card(1, "sum")} />
        <Kpi label="Khách truy cập bình quân tháng" {...card(2, "mean")} />
        <Kpi label="Lần xem trang" {...card(4, "sum")} />
        <Kpi label="Thời gian ở lại bình quân" {...card(5, "weighted", " giây")} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Lượt truy cập theo tháng"><ComboChart data={byY} xKey="m" labels={byY.length <= 3} series={ys.map((y) => ({ key: y, label: y, color: yearColor(y, dark), type: byY.length > 3 ? ("line" as const) : ("bar" as const) }))} /></Card>
        <Card title="Lần xem theo nguồn" subtitle="Gộp 14 nguồn thành 6 nhóm. Bảng dưới có đủ từng nguồn."><ComboChart data={src.rows} xKey="t" series={order.map((o, i) => ({ key: o, label: o, color: cols[i], stack: "s" }))} />{src.bad.length > 0 && <p className="mt-1 text-xs text-muted">Bỏ trống {src.bad.join(" và ")}: file ghi tổng các nguồn gấp khoảng 3 lần số lần xem của tháng, nhiều khả năng xuất nhầm khoảng ngày.</p>}</Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Bảng theo tháng"><DataTable file="website.csv" rows={W} id={(x) => x[0]} sort={{ key: "t", desc: true }} cols={[
          { key: "t", label: "Tháng", value: (x) => x[0], cell: (x) => monthLabel(x[0]) },
          { key: "s", label: "Truy cập", num: true, value: (x) => x[1], cell: (x) => fmtNum(x[1] ?? NaN) }, { key: "u", label: "Khách", num: true, value: (x) => x[2], cell: (x) => fmtNum(x[2] ?? NaN) },
          { key: "r", label: "Khách cũ", num: true, value: (x) => x[3], cell: (x) => (x[3] ? `${fmtNum(x[3])} (${fmtPct(ratio(x[3], x[2] ?? NaN), 0)})` : "–") },
          { key: "p", label: "Lần xem", num: true, value: (x) => x[4], cell: (x) => fmtNum(x[4] ?? NaN) }, { key: "d", label: "Giây/lượt", num: true, value: (x) => x[5] }, { key: "b", label: "Tỷ lệ thoát", num: true, value: (x) => x[6], cell: (x) => fmtPct(x[6] ?? NaN, 0) },
        ]} /></Card>
        <Card title="Nguồn truy cập"><DataTable file="website-nguon.csv" rows={core.src.filter((x) => keep(x[0]))} id={(x) => x[0] + x[1]} sort={{ key: "t", desc: true }} cols={[
          { key: "t", label: "Tháng", value: (x) => x[0], cell: (x) => monthLabel(x[0]) }, { key: "s", label: "Nguồn", value: (x) => x[1] }, { key: "v", label: "Lần xem", num: true, value: (x) => x[2], cell: (x) => fmtShort(x[2]) },
        ]} /></Card>
      </div>
    </>
  );
}
