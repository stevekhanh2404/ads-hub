"use client";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { btn } from "./ui";
import { downloadCsv } from "@/lib/csv";

export interface Col<T> { key: string; label: string; value: (r: T) => string | number | null | undefined; cell?: (r: T) => ReactNode; num?: boolean; title?: string; width?: string }

/** Bảng sắp xếp được, phân trang, xuất CSV đủ mọi dòng (không chỉ trang đang xem) */
export function DataTable<T>({ rows, cols, id, sort, footer, page = 50, file = "du-lieu.csv", maxH = "70vh" }: { rows: T[]; cols: Col<T>[]; id: (r: T, i: number) => string; sort?: { key: string; desc: boolean }; footer?: Record<string, ReactNode>; page?: number; file?: string; maxH?: string }) {
  const [by, setBy] = useState(sort ?? null);
  const [n, setN] = useState(page);
  const sorted = useMemo(() => {
    const c = by && cols.find((x) => x.key === by.key);
    if (!c || !by) return rows;
    const d = by.desc ? -1 : 1;
    return [...rows].sort((a, b) => {
      const x = c.value(a), y = c.value(b);
      const ex = x === null || x === undefined || (typeof x === "number" && !Number.isFinite(x)), ey = y === null || y === undefined || (typeof y === "number" && !Number.isFinite(y));
      if (ex || ey) return ex === ey ? 0 : ex ? 1 : -1;
      return typeof x === "number" && typeof y === "number" ? (x - y) * d : String(x).localeCompare(String(y), "vi") * d;
    });
  }, [rows, cols, by]);
  const exportCsv = () => downloadCsv(file, [cols.map((c) => c.label), ...sorted.map((r) => cols.map((c) => { const v = c.value(r); return typeof v === "number" ? (Number.isFinite(v) ? +v.toFixed(4) : "") : v ?? ""; }))]);
  return (
    <div>
      <div className="overflow-auto rounded-lg border border-line" style={{ maxHeight: maxH }}>
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-card-2 text-xs text-muted">
            <tr>{cols.map((c) => (
              <th key={c.key} title={c.title} aria-sort={by?.key === c.key ? (by.desc ? "descending" : "ascending") : undefined} className={`px-3 py-2 font-medium ${c.num ? "text-right" : "text-left"}`}>
                <button className="inline-flex items-center gap-1 whitespace-nowrap hover:text-ink" onClick={() => setBy({ key: c.key, desc: by?.key === c.key ? !by.desc : !!c.num })}>{c.label}{by?.key === c.key && (by.desc ? <ArrowDown size={12} /> : <ArrowUp size={12} />)}</button>
              </th>))}</tr>
          </thead>
          <tbody>
            {sorted.slice(0, n).map((r, i) => (
              <tr key={id(r, i)} className="border-t border-line/60 hover:bg-card-2/50">
                {cols.map((c) => <td key={c.key} className={`px-3 py-1.5 align-top ${c.num ? "tabular whitespace-nowrap text-right" : c.width ?? "whitespace-nowrap"}`}>{c.cell ? c.cell(r) : c.value(r) ?? "–"}</td>)}
              </tr>))}
            {rows.length === 0 && <tr><td colSpan={cols.length} className="px-3 py-8 text-center text-sm text-muted">Không có dòng nào khớp bộ lọc.</td></tr>}
          </tbody>
          {footer && rows.length > 0 && <tfoot className="sticky bottom-0 border-t-2 border-line bg-card-2 font-semibold"><tr>{cols.map((c) => <td key={c.key} className={`px-3 py-2 ${c.num ? "tabular whitespace-nowrap text-right" : ""}`}>{footer[c.key]}</td>)}</tr></tfoot>}
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>Hiện {Math.min(n, rows.length).toLocaleString("vi-VN")} / {rows.length.toLocaleString("vi-VN")} dòng</span>
        <span className="flex gap-2">{n < rows.length && <button className={btn} onClick={() => setN(n + 200)}>Xem thêm</button>}<button className={btn} onClick={exportCsv}><Download size={14} /> Xuất CSV</button></span>
      </div>
    </div>
  );
}
