"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useData, useIsDark, useSlice } from "@/components/providers";
import { Card, Kpi, PageTitle, selectCls } from "@/components/ui";
import { ComboChart, ScatterPlot } from "@/components/charts";
import { PairChart, sumOf } from "@/components/compare";
import { DataTable } from "@/components/table";
import { accent, platformColor } from "@/lib/palette";
import { GROUPS, groupBy, monthLabel, ratio } from "@/lib/kpi";
import { fmtNum, fmtPct, fmtShort, fmtVND } from "@/lib/format";

function corr(p: { x: number; y: number }[]) {
  const n = p.length, mx = p.reduce((a, d) => a + d.x, 0) / n, my = p.reduce((a, d) => a + d.y, 0) / n;
  let a = 0, b = 0, c = 0;
  for (const d of p) { a += (d.x - mx) * (d.y - my); b += (d.x - mx) ** 2; c += (d.y - my) ** 2; }
  return a / Math.sqrt(b * c);
}

export default function Sales() {
  const { core, facts } = useData();
  const { sel, pair, on, multi, inSel, inA, selLabel } = useSlice();
  const keep = on ? inA : inSel;
  const ts = on ? pair.a : sel, label = on ? pair.labelA : selLabel;
  const dark = useIsDark();
  const [pick, setPick] = useState<string | null>(null);
  const cost = useMemo(() => groupBy(facts.filter((f) => !GROUPS["Xuất khẩu"].includes(f.brand)), (f) => `${f.t}|${f.brand}`), [facts]);
  const allM = [...new Set(core.shopee.map((x) => x[0]))].sort().map((m) => {
    const r = core.shopee.filter((x) => x[0] === m);
    return { m, rev: sumOf(r, (x) => x[5]), units: sumOf(r, (x) => x[4]), ads: sumOf(r, (x) => cost.get(`${m}|${x[1]}`)?.spend) };
  });
  const M = allM.filter((x) => keep(x.m)), months = M.map((x) => x.m);
  // pick = tháng tự chọn trong bảng ngành hàng; rỗng = cộng cả kỳ
  const t = pick && months.includes(pick) ? pick : "";
  const pts = M.map((x) => ({ x: x.ads, y: x.rev, name: monthLabel(x.m), color: accent(dark), group: "Tháng" }));
  const r = pts.length > 3 ? corr(pts) : NaN;
  const cats = new Map<string, { b: string; units: number; rev: number; ads: number }>();
  for (const x of core.shopee) {
    if (t ? x[0] !== t : !keep(x[0])) continue;
    const o = cats.get(x[1]) ?? { b: x[1], units: 0, rev: 0, ads: 0 };
    o.units += x[4]; o.rev += x[5]; o.ads += cost.get(`${x[0]}|${x[1]}`)?.spend ?? 0; cats.set(x[1], o);
  }
  const cat = [...cats.values()];
  const ttsAll = core.tts.map((x) => ({ m: x[0], gmv: x[1], orders: x[3] })), tts = ttsAll.filter((x) => keep(x.m));
  const orders = core.orders.filter((x) => keep(x[0]));
  // Chỉ so khi MỌI tháng của cả hai kỳ đều có số, để không so 11 tháng với 3 tháng
  const cmp = (get: (m: string) => number | null | undefined, unit = (n: number) => fmtVND(n, true)) => {
    const val = (l: string[]) => l.map(get).filter((v): v is number => typeof v === "number");
    const a = val(ts), b = multi ? [] : val(pair.b);
    const s = a.reduce((x, y) => x + y, 0), full = b.length > 0 && b.length === pair.b.length && val(pair.a).length === pair.a.length && pair.a.length === pair.b.length;
    return { value: a.length ? unit(s) : "–", ...(full ? { cur: s, prev: b.reduce((x, y) => x + y, 0), vs: pair.labelB } : { hint: a.length ? (a.length < ts.length ? `Chỉ có số ${a.length}/${ts.length} tháng` : `${a.length} tháng`) : "File không có số kỳ này" }) };
  };
  const shop = (m: string) => allM.find((x) => x.m === m)?.rev, gmv = (m: string) => ttsAll.find((x) => x.m === m)?.gmv, order = (m: string) => { const x = core.orders.find((q) => q[0] === m); return x ? (x[1] ?? 0) + (x[3] ?? 0) + (x[4] ?? 0) : null; };
  return (
    <>
      <PageTitle title={`Đơn hàng & doanh số · ${label}`} desc="Doanh số ở đây là toàn sàn hoặc toàn kênh, gồm cả khách tự nhiên. Đặt cạnh chi quảng cáo để theo dõi, không dùng làm ROAS." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Doanh số Shopee" {...cmp(shop)} />
        <Kpi label="Chi quảng cáo ÷ doanh số Shopee" value={fmtPct(ratio(sumOf(M, (x) => x.ads), sumOf(M, (x) => x.rev)))} hint="Chỉ tính các tháng có số Shopee" />
        <Kpi label="GMV TikTok Shop" {...cmp(gmv)} />
        <Kpi label="Đơn website, fanpage, Zalo" {...cmp(order, fmtNum)} />
      </div>
      {on && <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="GMV TikTok Shop hai kỳ" right={<Link className="text-xs text-accent" href="/compare">So theo ngày →</Link>}><PairChart height={250} get={gmv} /></Card>
        <Card title="Doanh số Shopee hai kỳ" subtitle="Shopee chỉ có số từ T9/2025"><PairChart height={250} get={shop} /></Card>
      </div>}
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Doanh số Shopee và chi quảng cáo" subtitle="Cùng đơn vị VND. Chi quảng cáo gồm mọi kênh của nhãn hàng trong nước.">
          <ComboChart data={M.map((x) => ({ t: monthLabel(x.m), r: x.rev, a: x.ads }))} xKey="t" series={[{ key: "r", label: "Doanh số Shopee", color: "#d28e05" }, { key: "a", label: "Chi quảng cáo", color: accent(dark) }]} />
        </Card>
        <Card title="Chi nhiều hơn có bán nhiều hơn không?" subtitle="Mỗi chấm là một tháng">
          <ScatterPlot data={pts} xLabel="Chi quảng cáo" yLabel="Doanh số Shopee" height={268} />
          <p className="mt-1 text-xs text-muted">{Number.isFinite(r) ? `Hệ số tương quan ${r.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} trên ${pts.length} tháng (1 = đi sát nhau, 0 = không liên quan). Mẫu nhỏ và lẫn mùa vụ, sale sàn, nên chỉ là gợi ý để kiểm tra, không chứng minh quảng cáo tạo ra doanh số.` : "Kỳ đang chọn có dưới 4 tháng số Shopee nên chưa tính được mức liên quan. Chọn kỳ dài hơn để xem."}</p>
        </Card>
      </div>
      <Card className="mt-4" title={`Shopee theo ngành hàng · ${t ? monthLabel(t) : label}`} right={<select className={selectCls} aria-label="Tháng" value={t} onChange={(e) => setPick(e.target.value)}><option value="">Cộng cả kỳ</option>{[...months].reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>}>
        <DataTable file={`shopee-${t || "ca-ky"}.csv`} rows={cat} id={(x) => x.b} sort={{ key: "rev", desc: true }} cols={[
          { key: "b", label: "Ngành hàng", value: (x) => x.b },
          { key: "rev", label: "Doanh số", num: true, value: (x) => x.rev, cell: (x) => fmtNum(x.rev) },
          { key: "units", label: "Đơn đã đặt", num: true, value: (x) => x.units, cell: (x) => fmtNum(x.units) },
          { key: "ads", label: "Chi quảng cáo", num: true, value: (x) => x.ads, cell: (x) => fmtNum(x.ads) },
          { key: "cpo", label: "Chi QC/đơn", num: true, value: (x) => ratio(x.ads, x.units), cell: (x) => (x.ads ? fmtVND(ratio(x.ads, x.units)) : "không chạy") },
          { key: "acos", label: "Chi QC ÷ doanh số", num: true, value: (x) => ratio(x.ads, x.rev), cell: (x) => fmtPct(ratio(x.ads, x.rev)) },
        ]} />
        <p className="mt-2 text-xs text-muted">Tỷ lệ trên 100% nghĩa là tiền quảng cáo của nhãn hàng lớn hơn cả doanh số Shopee của nó. Quảng cáo còn phục vụ siêu thị, chợ và nhận diện nên chưa kết luận lỗ, nhưng là nhãn cần hỏi thêm số bán ở kênh khác. File gốc ghi chi phí mỗi đơn cao gấp đôi vì chỉ tính 50% số đơn là do Digital; bảng này chia cho toàn bộ số đơn.</p>
      </Card>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="GMV TikTok Shop theo tháng" subtitle="Từ T2/2024, cộng từ số từng ngày"><ComboChart data={tts.map((x) => ({ t: monthLabel(x.m), g: x.gmv }))} xKey="t" series={[{ key: "g", label: "GMV", color: platformColor("TikTok", dark) }]} /></Card>
        <Card title="Đơn qua website, fanpage, Zalo" subtitle="Số đơn hoặc khách để lại nhu cầu. Tên và số điện thoại khách không được đưa vào hệ thống này.">
          <ComboChart fmt={fmtNum} data={orders.map((x) => ({ t: monthLabel(x[0]), w: x[1], f: x[3], z: x[4] }))} xKey="t" series={[{ key: "w", label: "Website", color: accent(dark), stack: "s" }, { key: "f", label: "Fanpage", color: "#d28e05", stack: "s" }, { key: "z", label: "Zalo", color: platformColor("Zalo", dark), stack: "s" }]} />
        </Card>
      </div>
      <Card className="mt-4" title="Bảng theo tháng">
        <DataTable file="don-hang-thang.csv" sort={{ key: "t", desc: true }} rows={orders} id={(x) => x[0]} cols={[
          { key: "t", label: "Tháng", value: (x) => x[0], cell: (x) => monthLabel(x[0]) },
          { key: "wo", label: "Đơn website", num: true, value: (x) => x[1] },
          { key: "wv", label: "Giá trị đơn website", num: true, value: (x) => x[2], cell: (x) => fmtNum(x[2]) },
          { key: "f", label: "Khách fanpage", num: true, value: (x) => x[3] }, { key: "z", label: "Khách Zalo", num: true, value: (x) => x[4] }, { key: "l", label: "Landing page", num: true, value: (x) => x[5] || null },
          { key: "g", label: "GMV TikTok Shop", num: true, value: (x) => gmv(x[0]), cell: (x) => fmtNum(gmv(x[0]) ?? NaN) },
          { key: "s", label: "Doanh số Shopee", num: true, value: (x) => shop(x[0]), cell: (x) => fmtNum(shop(x[0]) ?? NaN) },
          { key: "a", label: "Shopee Affiliate", num: true, value: (x) => x[6], cell: (x) => fmtNum(x[6] ?? NaN) },
        ]} />
        <p className="mt-2 text-xs text-muted">Shopee theo ngành hàng có từ T9/2025, Shopee Affiliate từ T12/2025, TikTok Shop từ T2/2024. Ô “–” là file gốc không có, không phải bằng 0. {fmtShort(core.ttsAds.reduce((a, x) => a + x[1], 0))} chi quảng cáo tìm kiếm trên sàn TikTok (T1/2024–T6/2025) nằm ở bảng đối soát.</p>
      </Card>
    </>
  );
}
