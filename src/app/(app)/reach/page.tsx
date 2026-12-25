"use client";
import { useMemo, useState } from "react";
import { useIsDark, useSet, useSlice } from "@/components/providers";
import { Card, Kpi, Loading, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { PairChart } from "@/components/compare";
import { DataTable } from "@/components/table";
import { accent } from "@/lib/palette";
import { monthLabel, ratio } from "@/lib/kpi";
import { fmtNum, fmtPct, fmtX } from "@/lib/format";

/** tháng, nền tảng, nhãn, tiếp cận, hiển thị, tương tác, người mới, quy mô tệp */
type A = [string, string, string, number, number | null, number | null, number | null, number | null];
const norm = (b: string) => b.replace("Barona - Nấu Ngon Cực Dễ", "Barona (cả trang)").replace(/^Nước mắm (cao cấp |cá cơm )?/, "").replace("Gia vị Japan", "Gia Vị JP").replace("Lẩu Japan", "Lẩu JP");

export default function Reach() {
  const dark = useIsDark();
  const { rows, error } = useSet<A>(["aware"]);
  const { inSel, inA, pair, on, multi, selLabel } = useSlice();
  const keep = on ? inA : inSel, label = on ? pair.labelA : selLabel;
  const [b, setB] = useState("Vị Xưa");
  const fb = useMemo(() => (rows ?? []).filter((r) => r[1] === "Facebook"), [rows]);
  if (!rows) return <Loading error={error} />;
  const names = [...new Set(fb.map((r) => norm(r[2])))].sort((x, y) => x.localeCompare(y, "vi"));
  const H = fb.filter((r) => norm(r[2]) === b && r[3] > 0).sort((x, y) => x[0].localeCompare(y[0]));
  const L = H.filter((r) => keep(r[0]));
  // Người tiếp cận không cộng được qua các tháng, nên thẻ số dùng tháng cuối của mỗi kỳ
  const last = L.at(-1), i = last ? pair.a.indexOf(last[0]) : -1;
  const old = !multi && i >= 0 && pair.a.length === pair.b.length ? H.find((r) => r[0] === pair.b[i]) : undefined;
  const d = (x: number, y: number, hint?: string) => (old && Number.isFinite(y) ? { cur: x, prev: y, vs: monthLabel(old[0]) } : { hint });
  const N = (v: number | null | undefined) => v ?? NaN;
  const kept = rows.filter((r) => keep(r[0]) && r[1] !== "FB luỹ kế");
  const lastM = kept.reduce((m, r) => (r[0] > m ? r[0] : m), "");
  const now = kept.filter((r) => r[0] === lastM);
  return (
    <>
      <PageTitle title={`Tiếp cận người mới · ${label}`} desc="Sheet “Brand Awareness”: trong số người thấy quảng cáo, bao nhiêu người là lần đầu. Đây là thước đo mở rộng tệp thật, khác với reach cộng dồn từng chiến dịch." right={<select className={selectCls} aria-label="Nhãn hàng" value={b} onChange={(e) => setB(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={`Tiếp cận ${b} ${last ? monthLabel(last[0]) : ""}`} value={fmtNum(N(last?.[3]))} {...d(N(last?.[3]), N(old?.[3]), last ? "Tháng cuối của kỳ đang chọn" : "Kỳ này không có số")} />
        <Kpi label="Người mới" value={fmtNum(N(last?.[6]))} {...d(N(last?.[6]), N(old?.[6]), `${fmtPct(ratio(N(last?.[6]), N(last?.[3])), 0)} số tiếp cận`)} />
        <Kpi label="Tần suất" value={fmtX(ratio(N(last?.[4]), N(last?.[3])))} hint={old ? `${monthLabel(old[0])}: ${fmtX(ratio(N(old[4]), old[3]))}` : "Hiển thị ÷ tiếp cận"} />
        <Kpi label="Người mới ÷ quy mô tệp" value={fmtPct(ratio(N(last?.[6]), N(last?.[7])), 2)} hint={`Tệp ${fmtNum(N(last?.[7]))} người`} />
      </div>
      <Card className="mt-4" title={`${b}: tiếp cận và người mới trên Facebook`} subtitle="Từ năm 2025 file tính tiếp cận bằng cách cộng các chiến dịch nên cao hơn cách đo 2024, đừng so thẳng hai giai đoạn. File tính “người mới” lại từ đầu mỗi năm, nên tháng 1 luôn cao vọt, cũng không so với tháng khác.">
        {on ? <PairChart fmt={fmtNum} get={(t) => H.find((r) => r[0] === t)?.[3]} /> : <ComboChart fmt={fmtNum} yWidth={76} data={L.map((r) => ({ t: monthLabel(r[0]), r: r[3], n: r[6] }))} xKey="t" series={[{ key: "r", label: "Tiếp cận", color: dark ? "#5a5d63" : "#b4bac3" }, { key: "n", label: "Người mới", color: accent(dark) }]} />}
      </Card>
      <p className="mt-2 text-xs text-muted">Số người mới chỉ Facebook mới đo được. File không có số này cho Google, còn TikTok và Zalo chép lại đúng số tiếp cận nên để trống.</p>
      <Card className="mt-4" title={`Mọi nền tảng, mọi nhãn hàng · ${lastM ? monthLabel(lastM) : ""}`}><DataTable file={`tiep-can-${lastM}.csv`} rows={now} id={(r) => r[1] + r[2]} sort={{ key: "r", desc: true }} cols={[
        { key: "p", label: "Nền tảng", value: (r) => r[1] }, { key: "b", label: "Nhãn hàng", value: (r) => norm(r[2]) }, { key: "r", label: "Tiếp cận", num: true, value: (r) => r[3], cell: (r) => fmtNum(r[3]) }, { key: "i", label: "Hiển thị", num: true, value: (r) => r[4], cell: (r) => fmtNum(r[4] ?? NaN) },
        { key: "f", label: "Tần suất", num: true, value: (r) => ratio(r[4] ?? NaN, r[3]), cell: (r) => fmtX(ratio(r[4] ?? NaN, r[3])) }, { key: "e", label: "Tương tác", num: true, value: (r) => r[5], cell: (r) => fmtNum(r[5] ?? NaN) }, { key: "n", label: "Người mới", num: true, value: (r) => r[6], cell: (r) => fmtNum(r[6] ?? NaN) }, { key: "u", label: "Quy mô tệp", num: true, value: (r) => r[7], cell: (r) => fmtNum(r[7] ?? NaN) },
      ]} /></Card>
      <Card className="mt-4" title={`Từng tháng · ${label}`}><DataTable file="tiep-can-lich-su.csv" rows={kept} id={(_, i) => String(i)} sort={{ key: "t", desc: true }} cols={[
        { key: "t", label: "Tháng", value: (r) => r[0], cell: (r) => monthLabel(r[0]) }, { key: "p", label: "Nền tảng", value: (r) => r[1] }, { key: "b", label: "Nhãn hàng", value: (r) => norm(r[2]) }, { key: "r", label: "Tiếp cận", num: true, value: (r) => r[3], cell: (r) => fmtNum(r[3]) }, { key: "i", label: "Hiển thị", num: true, value: (r) => r[4], cell: (r) => fmtNum(r[4] ?? NaN) }, { key: "n", label: "Người mới", num: true, value: (r) => r[6], cell: (r) => fmtNum(r[6] ?? NaN) },
      ]} /></Card>
    </>
  );
}
