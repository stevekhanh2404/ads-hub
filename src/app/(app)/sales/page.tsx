"use client";
import { useMemo, useState } from "react";
import { useData, useIsDark } from "@/components/providers";
import { Card, Kpi, PageTitle, selectCls } from "@/components/ui";
import { ComboChart, ScatterPlot } from "@/components/charts";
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
  const dark = useIsDark();
  const months = useMemo(() => [...new Set(core.shopee.map((x) => x[0]))].sort(), [core]);
  const [pick, setPick] = useState<string | null>(null);
  const t = pick ?? months.at(-1) ?? "";
  const cost = useMemo(() => groupBy(facts.filter((f) => !GROUPS["Xuất khẩu"].includes(f.brand)), (f) => `${f.t}|${f.brand}`), [facts]);
  const M = months.map((m) => {
    const r = core.shopee.filter((x) => x[0] === m);
    const ads = r.reduce((a, x) => a + (cost.get(`${m}|${x[1]}`)?.spend ?? 0), 0);
    return { m, rev: r.reduce((a, x) => a + x[5], 0), units: r.reduce((a, x) => a + x[4], 0), buyers: r.reduce((a, x) => a + x[3], 0), ads };
  });
  const pts = M.map((x) => ({ x: x.ads, y: x.rev, name: monthLabel(x.m), color: accent(dark), group: "Tháng" }));
  const r = pts.length > 3 ? corr(pts) : NaN;
  const L = M.at(-1);
  const cat = core.shopee.filter((x) => x[0] === t).map((x) => ({ b: x[1], buyers: x[3], units: x[4], rev: x[5], ads: cost.get(`${t}|${x[1]}`)?.spend ?? 0 }));
  const tts = core.tts.map((x) => ({ m: x[0], gmv: x[1], orders: x[3], buyers: x[4] }));
  const lt = tts.at(-1), ly = tts.find((x) => lt && x.m === `${Number(lt.m.slice(0, 4)) - 1}${lt.m.slice(4)}`);
  const aff = core.orders.filter((x) => x[6]);
  return (
    <>
      <PageTitle title="Đơn hàng & doanh số" desc="Doanh số ở đây là toàn sàn hoặc toàn kênh, gồm cả khách tự nhiên. Đặt cạnh chi quảng cáo để theo dõi, không dùng làm ROAS." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={`Doanh số Shopee ${L ? monthLabel(L.m) : ""}`} value={fmtVND(L?.rev ?? NaN, true)} cur={L?.rev} prev={M.at(-2)?.rev} vs={M.at(-2) ? monthLabel(M.at(-2)!.m) : undefined} />
        <Kpi label="Chi quảng cáo ÷ doanh số Shopee" value={fmtPct(ratio(L?.ads ?? NaN, L?.rev ?? NaN))} hint={M.length > 1 ? `Bình quân ${M.length} tháng ${fmtPct(ratio(M.reduce((a, x) => a + x.ads, 0), M.reduce((a, x) => a + x.rev, 0)))}` : undefined} />
        <Kpi label={`GMV TikTok Shop ${lt ? monthLabel(lt.m) : ""}`} value={fmtVND(lt?.gmv ?? NaN, true)} cur={lt?.gmv} prev={ly?.gmv ?? NaN} vs={ly ? monthLabel(ly.m) : undefined} />
        <Kpi label="Shopee Affiliate tháng gần nhất" value={fmtVND(aff.at(-1)?.[6] ?? NaN, true)} hint={aff.length ? `File ước tính 50% từ Digital: ${fmtVND(aff.at(-1)![7] ?? NaN, true)}` : undefined} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Doanh số Shopee và chi quảng cáo" subtitle="Cùng đơn vị VND. Chi quảng cáo gồm mọi kênh của nhãn hàng trong nước.">
          <ComboChart data={M.map((x) => ({ t: monthLabel(x.m), r: x.rev, a: x.ads }))} xKey="t" series={[{ key: "r", label: "Doanh số Shopee", color: "#d28e05" }, { key: "a", label: "Chi quảng cáo", color: accent(dark) }]} />
        </Card>
        <Card title="Chi nhiều hơn có bán nhiều hơn không?" subtitle="Mỗi chấm là một tháng">
          <ScatterPlot data={pts} xLabel="Chi quảng cáo" yLabel="Doanh số Shopee" height={268} />
          <p className="mt-1 text-xs text-muted">Hệ số tương quan {Number.isFinite(r) ? r.toLocaleString("vi-VN", { maximumFractionDigits: 2 }) : "–"} trên {pts.length} tháng (1 = đi sát nhau, 0 = không liên quan). Mẫu nhỏ và lẫn mùa vụ, sale sàn, nên chỉ là gợi ý để kiểm tra, không chứng minh quảng cáo tạo ra doanh số.</p>
        </Card>
      </div>
      <Card className="mt-4" title="Shopee theo ngành hàng" right={<select className={selectCls} aria-label="Tháng" value={t} onChange={(e) => setPick(e.target.value)}>{[...months].reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>}>
        <DataTable file={`shopee-${t}.csv`} rows={cat} id={(x) => x.b} sort={{ key: "rev", desc: true }} cols={[
          { key: "b", label: "Ngành hàng", value: (x) => x.b },
          { key: "rev", label: "Doanh số", num: true, value: (x) => x.rev, cell: (x) => fmtNum(x.rev) },
          { key: "units", label: "Đơn đã đặt", num: true, value: (x) => x.units, cell: (x) => fmtNum(x.units) },
          { key: "buyers", label: "Người đặt", num: true, value: (x) => x.buyers, cell: (x) => fmtNum(x.buyers) },
          { key: "ads", label: "Chi quảng cáo", num: true, value: (x) => x.ads, cell: (x) => fmtNum(x.ads) },
          { key: "cpo", label: "Chi QC/đơn", num: true, value: (x) => ratio(x.ads, x.units), cell: (x) => (x.ads ? fmtVND(ratio(x.ads, x.units)) : "không chạy") },
          { key: "acos", label: "Chi QC ÷ doanh số", num: true, value: (x) => ratio(x.ads, x.rev), cell: (x) => fmtPct(ratio(x.ads, x.rev)) },
        ]} />
        <p className="mt-2 text-xs text-muted">Tỷ lệ trên 100% nghĩa là tiền quảng cáo của nhãn hàng lớn hơn cả doanh số Shopee của nó. Quảng cáo còn phục vụ siêu thị, chợ và nhận diện nên chưa kết luận lỗ, nhưng là nhãn cần hỏi thêm số bán ở kênh khác. File gốc ghi chi phí mỗi đơn cao gấp đôi vì chỉ tính 50% số đơn là do Digital; bảng này chia cho toàn bộ số đơn.</p>
      </Card>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="GMV TikTok Shop theo tháng" subtitle="Từ T2/2024, cộng từ số từng ngày"><ComboChart data={tts.map((x) => ({ t: monthLabel(x.m), g: x.gmv }))} xKey="t" series={[{ key: "g", label: "GMV", color: platformColor("TikTok", dark) }]} /></Card>
        <Card title="Đơn qua website, fanpage, Zalo" subtitle="Số đơn hoặc khách để lại nhu cầu. Tên và số điện thoại khách không được đưa vào hệ thống này.">
          <ComboChart fmt={fmtNum} data={core.orders.map((x) => ({ t: monthLabel(x[0]), w: x[1], f: x[3], z: x[4] }))} xKey="t" series={[{ key: "w", label: "Website", color: accent(dark), stack: "s" }, { key: "f", label: "Fanpage", color: "#d28e05", stack: "s" }, { key: "z", label: "Zalo", color: platformColor("Zalo", dark), stack: "s" }]} />
        </Card>
      </div>
      <Card className="mt-4" title="Bảng theo tháng">
        <DataTable file="don-hang-thang.csv" sort={{ key: "t", desc: true }} rows={core.orders} id={(x) => x[0]} cols={[
          { key: "t", label: "Tháng", value: (x) => x[0], cell: (x) => monthLabel(x[0]) },
          { key: "wo", label: "Đơn website", num: true, value: (x) => x[1] },
          { key: "wv", label: "Giá trị đơn website", num: true, value: (x) => x[2], cell: (x) => fmtNum(x[2]) },
          { key: "f", label: "Khách fanpage", num: true, value: (x) => x[3] }, { key: "z", label: "Khách Zalo", num: true, value: (x) => x[4] }, { key: "l", label: "Landing page", num: true, value: (x) => x[5] || null },
          { key: "g", label: "GMV TikTok Shop", num: true, value: (x) => tts.find((q) => q.m === x[0])?.gmv, cell: (x) => fmtNum(tts.find((q) => q.m === x[0])?.gmv ?? NaN) },
          { key: "s", label: "Doanh số Shopee", num: true, value: (x) => M.find((q) => q.m === x[0])?.rev, cell: (x) => fmtNum(M.find((q) => q.m === x[0])?.rev ?? NaN) },
          { key: "a", label: "Shopee Affiliate", num: true, value: (x) => x[6], cell: (x) => fmtNum(x[6] ?? NaN) },
        ]} />
        <p className="mt-2 text-xs text-muted">Shopee theo ngành hàng có từ T9/2025, Shopee Affiliate từ T12/2025, TikTok Shop từ T2/2024. Ô “–” là file gốc không có, không phải bằng 0. {fmtShort(core.ttsAds.reduce((a, x) => a + x[1], 0))} chi quảng cáo tìm kiếm trên sàn TikTok (T1/2024–T6/2025) nằm ở bảng đối soát.</p>
      </Card>
    </>
  );
}
