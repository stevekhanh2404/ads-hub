"use client";
import { useData } from "@/components/providers";
import { Badge, Card, Kpi, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/table";
import { monthLabel } from "@/lib/kpi";
import { fmtNum, fmtPct, fmtVND } from "@/lib/format";

const T = { fix: { l: "Đã xử lý", t: "good" as const }, ask: { l: "Cần Khánh xác nhận", t: "warn" as const }, note: { l: "Lưu ý khi đọc", t: "info" as const } };
export default function Quality() {
  const { core } = useData();
  const rec = core.recon ?? [], q = core.quality ?? [];
  const ok = rec.filter((r) => Math.abs(r[2] - r[3]) <= Math.max(1000, r[2] * 0.001)).length;
  return (
    <>
      <PageTitle title="Đối soát số liệu" desc="Số KPI trong báo cáo được cộng lại và so với danh sách chiến dịch xuất từ từng nền tảng trong cùng file." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Khớp giữa báo cáo KPI và danh sách chiến dịch" value={`${ok}/${rec.length}`} hint="tháng × nền tảng, lệch dưới 0,1%" />
        <Kpi label="Tổng chi trong báo cáo KPI" value={fmtVND(rec.reduce((a, r) => a + r[2], 0), true)} hint="35 tháng" />
        <Kpi label="Cộng từ từng chiến dịch" value={fmtVND(rec.reduce((a, r) => a + r[3], 0), true)} hint={`Lệch ${fmtVND(rec.reduce((a, r) => a + r[3] - r[2], 0), true)}`} />
        <Kpi label="Điểm cần lưu ý" value={fmtNum(q.length)} hint={`${q.filter((x) => x[0] === "ask").length} điểm cần xác nhận`} />
      </div>
      <Card className="mt-4" title="Những chỗ phát hiện khi nhập số">
        <ul className="divide-y divide-line">{q.map((x) => <li key={x[1]} className="py-3 text-sm first:pt-0"><div className="flex flex-wrap items-center gap-2"><Badge tone={T[x[0]].t}>{T[x[0]].l}</Badge><b className="font-medium">{x[1]}</b></div><p className="mt-1 max-w-4xl text-[13px] leading-relaxed text-muted">{x[2]}</p></li>)}</ul>
      </Card>
      <Card className="mt-4" title="Báo cáo KPI so với danh sách chiến dịch">
        <DataTable file="doi-soat.csv" rows={rec} id={(r) => r[0] + r[1]} sort={{ key: "d", desc: true }} cols={[
          { key: "t", label: "Tháng", value: (r) => r[0], cell: (r) => monthLabel(r[0]) }, { key: "p", label: "Nền tảng", value: (r) => r[1] },
          { key: "k", label: "Báo cáo KPI", num: true, value: (r) => r[2], cell: (r) => fmtNum(r[2]) }, { key: "a", label: "Cộng chiến dịch", num: true, value: (r) => r[3], cell: (r) => fmtNum(r[3]) },
          { key: "d", label: "Lệch", num: true, value: (r) => Math.abs(r[3] - r[2]), cell: (r) => fmtNum(r[3] - r[2]) }, { key: "x", label: "Lệch %", num: true, value: (r) => (r[2] ? r[3] / r[2] - 1 : null), cell: (r) => fmtPct(r[2] ? r[3] / r[2] - 1 : NaN, 2) },
        ]} />
      </Card>
      <Card className="mt-4" title="Quảng cáo tìm kiếm trên sàn TikTok" subtitle="Bảng “QC SÀN TIKTOK SHOP”, có từ T1/2024 đến T6/2025. Khoản này nằm ngoài ngân sách KPI ở trên.">
        <DataTable file="tiktok-san.csv" rows={core.ttsAds} id={(r) => r[0]} cols={[{ key: "t", label: "Tháng", value: (r) => r[0], cell: (r) => monthLabel(r[0]) }, { key: "s", label: "Chi", num: true, value: (r) => r[1], cell: (r) => fmtNum(r[1]) }, { key: "r", label: "Doanh thu gộp", num: true, value: (r) => r[2], cell: (r) => fmtNum(r[2] ?? NaN) }, { key: "x", label: "Doanh thu ÷ chi", num: true, value: (r) => (r[2] ? r[2] / r[1] : null), cell: (r) => (r[2] ? `${(r[2] / r[1]).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}x` : "–") }]} />
      </Card>
    </>
  );
}
