"use client";
import { useState } from "react";
import { FileDown, Trash2, Upload } from "lucide-react";
import { useData } from "@/components/providers";
import { Badge, Card, PageTitle, btn, btnPrimary } from "@/components/ui";
import { PERF_COLUMNS, PERF_TEMPLATE, PLAN_TEMPLATE, parseCsv, type ImportedData } from "@/lib/importer";
import { downloadText } from "@/lib/csv";

export default function ImportPage() {
  const { imported, setImported } = useData();
  const [mode, setMode] = useState<"replace" | "append">("replace");
  const [pending, setPending] = useState<ImportedData | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const acc: ImportedData = { mode, importedAt: new Date().toISOString(), files: [], accounts: [], campaigns: [], rows: [], plans: [] };
    const errs: string[] = [];
    for (const f of Array.from(files)) {
      const r = parseCsv(await f.text());
      acc.files.push(`${f.name} (${r.kind === "plan" ? "kế hoạch" : "hiệu quả"})`);
      errs.push(...r.errors.map((e) => `${f.name} – ${e}`));
      acc.accounts.push(...(r.data.accounts ?? []).filter((a) => !acc.accounts.some((x) => x.id === a.id)));
      acc.campaigns.push(...(r.data.campaigns ?? []).filter((c) => !acc.campaigns.some((x) => x.id === c.id)));
      acc.rows.push(...(r.data.rows ?? []));
      acc.plans.push(...(r.data.plans ?? []));
    }
    setErrors(errs);
    setPending(acc);
  };
  const confirm = () => {
    if (!pending) return;
    try {
      setImported({ ...pending, mode });
      setPending(null);
    } catch {
      setErrors(["Dữ liệu quá lớn để lưu trên trình duyệt (localStorage ~5MB). Hãy chia nhỏ kỳ hoặc dùng DB ở giai đoạn 2."]);
    }
  };
  const spend = pending?.rows.reduce((s, r) => s + r.spend, 0) ?? 0;
  const dates = pending?.rows.map((r) => r.date).sort() ?? [];

  return (
    <>
      <PageTitle title="Nhập dữ liệu (CSV)" desc="Xuất báo cáo từ Ads Manager / TikTok Ads / Google Ads / Shopee rồi đổi tên cột theo mẫu. Dữ liệu chỉ lưu trên trình duyệt này (localStorage), không gửi lên server." />
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Tải file lên">
          <div className="mb-3 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="radio" checked={mode === "replace"} onChange={() => setMode("replace")} /> Thay thế dữ liệu demo</label>
            <label className="flex items-center gap-2"><input type="radio" checked={mode === "append"} onChange={() => setMode("append")} /> Gộp với dữ liệu hiện có (trùng ngày + campaign_id thì ghi đè)</label>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line p-8 text-center hover:bg-card-2">
            <Upload size={24} className="text-accent" />
            <span className="text-sm font-medium">Chọn 1 hoặc nhiều file .csv (hiệu quả + kế hoạch)</span>
            <span className="text-xs text-muted">UTF-8, có dòng tiêu đề</span>
            <input type="file" accept=".csv,text/csv" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
          </label>
          {pending && (
            <div className="mt-4 rounded-xl border border-line p-4 text-sm">
              <div className="font-medium">Xem trước trước khi áp dụng</div>
              <ul className="mt-2 grid grid-cols-2 gap-1 text-muted md:grid-cols-3">
                <li>File: <b className="text-ink">{pending.files.join(", ")}</b></li>
                <li>Dòng dữ liệu: <b className="text-ink">{pending.rows.length.toLocaleString("vi-VN")}</b></li>
                <li>Kỳ: <b className="text-ink">{dates[0] ?? "–"} → {dates.at(-1) ?? "–"}</b></li>
                <li>Tài khoản: <b className="text-ink">{pending.accounts.length}</b></li>
                <li>Chiến dịch: <b className="text-ink">{pending.campaigns.length}</b></li>
                <li>Tổng chi tiêu: <b className="text-ink">{spend.toLocaleString("vi-VN")} ₫</b></li>
                <li>Dòng kế hoạch: <b className="text-ink">{pending.plans.length}</b></li>
              </ul>
              <p className="mt-2 text-xs text-muted">Đối chiếu “Tổng chi tiêu” với tổng trên nền tảng trước khi áp dụng.</p>
              <div className="mt-3 flex gap-2"><button className={btnPrimary} onClick={confirm}>Áp dụng</button><button className={btn} onClick={() => setPending(null)}>Huỷ</button></div>
            </div>
          )}
          {errors.length > 0 && <div className="mt-3 rounded-lg bg-bad/10 p-3 text-xs text-bad"><b>{errors.length} lưu ý:</b><ul className="mt-1 list-disc pl-4">{errors.slice(0, 15).map((e, i) => <li key={i}>{e}</li>)}</ul></div>}
          {imported && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card-2 p-3 text-sm">
              <span>Đang dùng: <b>{imported.files.join(", ")}</b> · {imported.rows.length.toLocaleString("vi-VN")} dòng · <Badge tone="info">{imported.mode === "replace" ? "Thay thế" : "Gộp"}</Badge></span>
              <button className={btn} onClick={() => setImported(null)}><Trash2 size={15} /> Xoá, quay về demo</button>
            </div>
          )}
        </Card>
        <Card title="File mẫu">
          <div className="space-y-2">
            <button className={btn} onClick={() => downloadText("mau-hieu-qua.csv", PERF_TEMPLATE)}><FileDown size={15} /> Mẫu hiệu quả (theo ngày)</button>
            <button className={btn} onClick={() => downloadText("mau-ke-hoach.csv", PLAN_TEMPLATE)}><FileDown size={15} /> Mẫu kế hoạch tháng</button>
          </div>
          <div className="mt-4 text-xs text-muted">
            <p className="font-medium text-ink">Cột file hiệu quả (1 dòng = 1 chiến dịch × 1 ngày):</p>
            <p className="mt-1 font-mono leading-5">{PERF_COLUMNS.join(", ")}</p>
            <p className="mt-2">Bắt buộc: date, platform, account_id, campaign_id, spend. platform nhận: meta/facebook, tiktok, google, shopee, zalo.</p>
            <p className="mt-2">Khoá duy nhất là <b>date + campaign_id</b>; file sẽ báo nếu bị trùng để tránh cộng đôi.</p>
          </div>
        </Card>
      </div>
    </>
  );
}
