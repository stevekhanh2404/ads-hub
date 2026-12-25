"use client";
import { useMemo } from "react";
import { useData, useIsDark } from "@/components/providers";
import { Card, Kpi, PageTitle } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { DataTable } from "@/components/table";
import { accent, yearColor } from "@/lib/palette";
import { monthLabel, ratio, YEARS } from "@/lib/kpi";
import { fmtNum, fmtPct, fmtShort } from "@/lib/format";

const GROUP: Record<string, string> = { "Organic Search": "Tìm kiếm tự nhiên", "Paid Search": "Tìm kiếm trả phí", Direct: "Trực tiếp", Display: "Display và video trả phí", "Paid Video": "Display và video trả phí", "Paid Social": "Mạng xã hội", "Organic Social": "Mạng xã hội" };
export default function Website() {
  const { core } = useData();
  const dark = useIsDark();
  const W = core.web, last = W.at(-1), ly = last && W.find((x) => x[0] === `${Number(last[0].slice(0, 4)) - 1}${last[0].slice(4)}`);
  const vs = ly ? monthLabel(ly[0]) : undefined;
  const byY = Array.from({ length: 12 }, (_, i) => ({ m: `T${i + 1}`, ...Object.fromEntries(YEARS.map((y) => [y, W.find((x) => x[0] === `${y}-${String(i + 1).padStart(2, "0")}`)?.[1] ?? null])) }));
  const order = ["Tìm kiếm tự nhiên", "Tìm kiếm trả phí", "Display và video trả phí", "Mạng xã hội", "Trực tiếp", "Khác"];
  const cols = [accent(dark), "#d28e05", dark ? "#d9434a" : "#ec4647", dark ? "#0f8a5f" : "#008a17", dark ? "#9887ef" : "#6a4ce2", dark ? "#5a5d63" : "#b4bac3"];
  const src = useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    const total = new Map<string, number>(); for (const [t, , v] of core.src) total.set(t, (total.get(t) ?? 0) + v);
    const bad = new Set(core.web.filter((w) => (total.get(w[0]) ?? 0) > (w[4] ?? Infinity) * 1.5).map((w) => w[0]));
    for (const [t, s, v] of core.src) {
      if (bad.has(t)) { m.set(t, {}); continue; }
      const o = m.get(t) ?? {}; const g = GROUP[s] ?? "Khác"; o[g] = (o[g] ?? 0) + v; m.set(t, o); }
    return { rows: [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([t, o]) => ({ t: monthLabel(t), ...o })), bad: [...bad].sort().map(monthLabel) };
  }, [core]);
  return (
    <>
      <PageTitle title="Website barona.vn" desc="Số từ sheet “Lượng truy cập website” trong ba file năm." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={`Lượt truy cập ${last ? monthLabel(last[0]) : ""}`} value={fmtNum(last?.[1] ?? NaN)} cur={last?.[1] ?? NaN} prev={ly?.[1] ?? NaN} vs={vs} />
        <Kpi label="Khách truy cập" value={fmtNum(last?.[2] ?? NaN)} cur={last?.[2] ?? NaN} prev={ly?.[2] ?? NaN} vs={vs} />
        <Kpi label="Lần xem trang" value={fmtNum(last?.[4] ?? NaN)} cur={last?.[4] ?? NaN} prev={ly?.[4] ?? NaN} vs={vs} />
        <Kpi label="Thời gian ở lại" value={last?.[5] ? `${last[5]} giây` : "–"} cur={last?.[5] ?? NaN} prev={ly?.[5] ?? NaN} vs={vs} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Lượt truy cập theo tháng, ba năm"><ComboChart data={byY} xKey="m" series={YEARS.map((y) => ({ key: y, label: y, color: yearColor(y, dark), type: "line" as const }))} /></Card>
        <Card title="Lần xem theo nguồn" subtitle="Gộp 14 nguồn thành 6 nhóm. Bảng dưới có đủ từng nguồn."><ComboChart data={src.rows} xKey="t" series={order.map((o, i) => ({ key: o, label: o, color: cols[i], stack: "s" }))} />{src.bad.length > 0 && <p className="mt-1 text-xs text-muted">Bỏ trống {src.bad.join(" và ")}: file ghi tổng các nguồn gấp khoảng 3 lần số lần xem của tháng, nhiều khả năng xuất nhầm khoảng ngày.</p>}</Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Bảng theo tháng"><DataTable file="website.csv" rows={W} id={(x) => x[0]} sort={{ key: "t", desc: true }} cols={[
          { key: "t", label: "Tháng", value: (x) => x[0], cell: (x) => monthLabel(x[0]) },
          { key: "s", label: "Truy cập", num: true, value: (x) => x[1], cell: (x) => fmtNum(x[1] ?? NaN) }, { key: "u", label: "Khách", num: true, value: (x) => x[2], cell: (x) => fmtNum(x[2] ?? NaN) },
          { key: "r", label: "Khách cũ", num: true, value: (x) => x[3], cell: (x) => (x[3] ? `${fmtNum(x[3])} (${fmtPct(ratio(x[3], x[2] ?? NaN), 0)})` : "–") },
          { key: "p", label: "Lần xem", num: true, value: (x) => x[4], cell: (x) => fmtNum(x[4] ?? NaN) }, { key: "d", label: "Giây/lượt", num: true, value: (x) => x[5] }, { key: "b", label: "Tỷ lệ thoát", num: true, value: (x) => x[6], cell: (x) => fmtPct(x[6] ?? NaN, 0) },
        ]} /></Card>
        <Card title="Nguồn truy cập"><DataTable file="website-nguon.csv" rows={core.src} id={(x) => x[0] + x[1]} sort={{ key: "t", desc: true }} cols={[
          { key: "t", label: "Tháng", value: (x) => x[0], cell: (x) => monthLabel(x[0]) }, { key: "s", label: "Nguồn", value: (x) => x[1] }, { key: "v", label: "Lần xem", num: true, value: (x) => x[2], cell: (x) => fmtShort(x[2]) },
        ]} /></Card>
      </div>
    </>
  );
}
