import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { fmtPct } from "@/lib/format";

export function Card({ title, subtitle, right, children, className = "" }: { title?: ReactNode; subtitle?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-line bg-card p-4 md:p-5 ${className}`}>
      {(title || right) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Delta({ cur, prev, higherIsBetter = true, neutral = false, vs }: { cur: number; prev: number; higherIsBetter?: boolean; neutral?: boolean; vs?: string }) {
  if (!Number.isFinite(cur) || !Number.isFinite(prev) || prev === 0) return <span className="text-xs text-muted">{vs ? `Chưa có số ${vs}` : "–"}</span>;
  const d = cur / prev - 1;
  const good = higherIsBetter ? d >= 0 : d <= 0;
  const Icon = d >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-x-0.5 align-middle text-xs font-medium ${vs ? "flex-wrap" : "whitespace-nowrap"} ${neutral ? "text-ink" : good ? "text-good" : "text-bad"}`}>
      <Icon size={14} aria-hidden />{d < 0 ? "−" : "+"}{fmtPct(Math.abs(d))}{vs && <span className="font-normal text-muted">&nbsp;so với {vs}</span>}
    </span>
  );
}

export function Kpi({ label, value, cur, prev, vs, higherIsBetter, neutral, hint }: { label: string; value: string; cur?: number; prev?: number; vs?: string; higherIsBetter?: boolean; neutral?: boolean; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="tabular mt-1 text-xl font-semibold tracking-tight md:text-2xl">{value}</div>
      <div className="mt-1 min-h-4 text-xs text-muted">{cur !== undefined && prev !== undefined ? <Delta cur={cur} prev={prev} vs={vs} higherIsBetter={higherIsBetter} neutral={neutral} /> : hint}</div>
    </div>
  );
}

export function Loading({ error }: { error?: string | null }) {
  return <p className={`py-10 text-center text-sm ${error ? "text-bad" : "text-muted"}`}>{error ?? "Đang tải số liệu…"}</p>;
}

/** Phần trăm đạt KPI: màu luôn đi kèm con số */
export const hitTone = (p: number) => (!Number.isFinite(p) ? "text-muted" : p >= 0.9995 ? "text-good" : p >= 0.95 ? "text-warn" : "text-bad");

const TONE = {
  good: "bg-good/12 text-good",
  warn: "bg-warn/12 text-warn",
  bad: "bg-bad/12 text-bad",
  info: "bg-accent/12 text-accent",
  muted: "bg-card-2 text-muted",
};
export function Badge({ tone = "muted", children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${TONE[tone]}`}>{children}</span>;
}

export function PageTitle({ title, desc, right }: { title: string; desc?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{title}</h1>
        {desc && <p className="mt-1 max-w-3xl text-sm text-muted">{desc}</p>}
      </div>
      {right}
    </div>
  );
}

export const btn = "inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium hover:bg-card-2 disabled:opacity-50";
export const btnPrimary = "inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50";
export const selectCls = "rounded-lg border border-line bg-card px-2 py-1.5 text-sm";
