"use client";
import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { useIsDark, useSet, useSlice } from "@/components/providers";
import { Card, Kpi, Loading, PageTitle, selectCls } from "@/components/ui";
import { ComboChart } from "@/components/charts";
import { PairChart, sumOf } from "@/components/compare";
import { DataTable } from "@/components/table";
import { accent } from "@/lib/palette";
import { monthLabel, ratio } from "@/lib/kpi";
import { fmtNum, fmtPct, fmtVND } from "@/lib/format";

/** tháng, trang, tiêu đề, ngày, link, loại, chi, hiển thị, tiếp cận, tiếp cận tự nhiên, cảm xúc, bình luận, chia sẻ, tổng tương tác, click */
type Post = [string, string, string, string | null, string | null, string | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null];
const PAGE: [RegExp, string][] = [[/usa/i, "Barona USA"], [/barona/i, "Barona"], [/vị xưa/i, "Vị Xưa"], [/đại nhất/i, "Đại Nhất"], [/hương xưa/i, "Hương Xưa"]];
const pageOf = (n: string) => PAGE.find(([r]) => r.test(n))?.[1] ?? n;
const safe = (u: string | null) => (u && /^https:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.watch)\//i.test(u) ? u : null);

export default function Content() {
  const { inSel, inA, inB, pair, on, multi, selLabel } = useSlice();
  const keep = on ? inA : inSel;
  const dark = useIsDark();
  const { rows, error } = useSet<Post>(["posts"]);
  const [pg, setPg] = useState("all"), [ty, setTy] = useState("all"), [q, setQ] = useState("");
  const list = useMemo(() => (rows ?? []).filter((r) => { return keep(r[0]) && (pg === "all" || pageOf(r[1]) === pg) && (ty === "all" || r[5] === ty) && (!q || r[2].toLocaleLowerCase("vi").includes(q.toLocaleLowerCase("vi"))); }), [rows, keep, pg, ty, q]);
  const base = useMemo(() => (multi ? [] : (rows ?? []).filter((r) => inB(r[0]) && (pg === "all" || pageOf(r[1]) === pg) && (ty === "all" || r[5] === ty))), [rows, multi, inB, pg, ty]);
  if (!rows) return <Loading error={error} />;
  const agg = (k: (r: Post) => string) => { const m = new Map<string, { n: number; r: number; e: number }>(); for (const r of list) { const o = m.get(k(r)) ?? { n: 0, r: 0, e: 0 }; o.n++; o.r += r[8] ?? 0; o.e += r[13] ?? 0; m.set(k(r), o); } return [...m]; };
  const mon = agg((r) => r[0]).sort((a, b) => a[0].localeCompare(b[0]));
  const types = agg((r) => r[5] ?? "Khác").sort((a, b) => b[1].n - a[1].n);
  const reach = list.reduce((a, r) => a + (r[8] ?? 0), 0), eng = list.reduce((a, r) => a + (r[13] ?? 0), 0);
  const br = sumOf(base, (r) => r[8]), be = sumOf(base, (r) => r[13]), vs = base.length ? pair.labelB : undefined;
  const d = (x: number, y: number) => (vs ? { cur: x, prev: y, vs } : {});
  const perPost = (t: string) => { const l = rows.filter((r) => r[0] === t && (pg === "all" || pageOf(r[1]) === pg) && (ty === "all" || r[5] === ty)); return l.length ? sumOf(l, (r) => r[13]) / l.length : null; };
  return (
    <>
      <PageTitle title={`Bài đăng fanpage · ${on ? pair.labelA : selLabel}`} desc="Mỗi dòng là một bài trong một tháng, gồm cả phần trả phí và tự nhiên (sheet “Fanpage trả phí + tự nhiên”)." right={<div className="flex flex-wrap gap-2"><select className={selectCls} aria-label="Trang" value={pg} onChange={(e) => setPg(e.target.value)}><option value="all">Mọi trang</option>{["Barona", "Vị Xưa", "Đại Nhất", "Hương Xưa", "Barona USA"].map((x) => <option key={x}>{x}</option>)}</select><select className={selectCls} aria-label="Loại bài" value={ty} onChange={(e) => setTy(e.target.value)}><option value="all">Mọi loại</option>{["Video", "Thước phim", "Ảnh", "Liên kết"].map((x) => <option key={x}>{x}</option>)}</select></div>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Số bài" value={fmtNum(list.length)} {...d(list.length, base.length)} /><Kpi label="Tiếp cận mỗi bài" value={fmtNum(ratio(reach, list.length))} {...(vs ? d(ratio(reach, list.length), ratio(br, base.length)) : { hint: `Tổng ${fmtNum(reach)}, có trùng người` })} />
        <Kpi label="Tương tác mỗi bài" value={fmtNum(ratio(eng, list.length))} {...(vs ? d(ratio(eng, list.length), ratio(be, base.length)) : { hint: `Tổng ${fmtNum(eng)}` })} /><Kpi label="Tương tác ÷ tiếp cận" value={fmtPct(ratio(eng, reach), 2)} {...d(ratio(eng, reach), ratio(be, br))} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Tương tác mỗi bài theo tháng" subtitle="Cảm xúc + bình luận + chia sẻ, chia cho số bài">{on ? <PairChart height={240} fmt={fmtNum} get={perPost} /> : <ComboChart data={mon.map(([t, o]) => ({ t: monthLabel(t), e: o.e / o.n }))} xKey="t" height={240} fmt={fmtNum} series={[{ key: "e", label: "Tương tác/bài", color: accent(dark) }]} />}</Card>
        <Card title="Video hay ảnh?" subtitle="Tiếp cận bình quân mỗi bài"><ComboChart vertical labels height={240} data={types.map(([t, o]) => ({ t: `${t} (${o.n})`, r: o.r / o.n }))} xKey="t" fmt={fmtNum} series={[{ key: "r", label: "Tiếp cận/bài", color: accent(dark) }]} /></Card>
      </div>
      <Card className="mt-4" title="Danh sách bài" right={<input className={`${selectCls} w-56`} placeholder="Tìm trong tiêu đề…" aria-label="Tìm bài" value={q} onChange={(e) => setQ(e.target.value)} />}>
        <DataTable file="bai-dang.csv" rows={list} id={(_, i) => String(i)} sort={{ key: "e", desc: true }} cols={[
          { key: "t", label: "Tháng", value: (r) => r[0], cell: (r) => monthLabel(r[0]) }, { key: "p", label: "Trang", value: (r) => pageOf(r[1]), cell: (r) => <span className="whitespace-nowrap">{pageOf(r[1])}</span> },
          { key: "n", label: "Bài", value: (r) => r[2], width: "min-w-72 max-w-md", cell: (r) => { const u = safe(r[4]); return u ? <a href={u} target="_blank" rel="noreferrer" className="hover:text-accent">{r[2]} <ExternalLink size={11} className="inline text-muted" /></a> : r[2]; } },
          { key: "ty", label: "Loại", value: (r) => r[5] }, { key: "s", label: "Tiền QC", num: true, value: (r) => r[6], cell: (r) => (r[6] ? fmtVND(r[6], true) : "–") },
          { key: "r", label: "Tiếp cận", num: true, value: (r) => r[8], cell: (r) => fmtNum(r[8] ?? NaN) }, { key: "e", label: "Tương tác", num: true, value: (r) => r[13], cell: (r) => fmtNum(r[13] ?? NaN) },
          { key: "er", label: "TT ÷ tiếp cận", num: true, value: (r) => ratio(r[13] ?? NaN, r[8] ?? NaN), cell: (r) => fmtPct(ratio(r[13] ?? NaN, r[8] ?? NaN), 2) },
          { key: "cm", label: "Bình luận", num: true, value: (r) => r[11], cell: (r) => fmtNum(r[11] ?? NaN) }, { key: "sh", label: "Chia sẻ", num: true, value: (r) => r[12], cell: (r) => fmtNum(r[12] ?? NaN) }, { key: "c", label: "Click link", num: true, value: (r) => r[14], cell: (r) => fmtNum(r[14] ?? NaN) },
        ]} />
      </Card>
    </>
  );
}
