import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function Card({ title, subtitle, right, children, className = "" }: { title?: ReactNode; subtitle?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-card p-4 md:p-5 ${className}`}>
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

export function Delta({ cur, prev, higherIsBetter = true }: { cur: number; prev: number; higherIsBetter?: boolean }) {
  if (!Number.isFinite(cur) || !Number.isFinite(prev) || prev === 0) return <span className="text-xs text-muted">– so với kỳ trước</span>;
  const d = cur / prev - 1;
  const good = higherIsBetter ? d >= 0 : d <= 0;
  const Icon = d >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${good ? "text-good" : "text-bad"}`}>
      <Icon size={14} aria-hidden />
      {(Math.abs(d) * 100).toFixed(1)}% <span className="font-normal text-muted">&nbsp;so với kỳ trước</span>
    </span>
  );
}

export function Kpi({ label, value, cur, prev, higherIsBetter, hint }: { label: string; value: string; cur?: number; prev?: number; higherIsBetter?: boolean; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="tabular mt-1 text-2xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 min-h-4">{cur !== undefined && prev !== undefined ? <Delta cur={cur} prev={prev} higherIsBetter={higherIsBetter} /> : hint && <span className="text-xs text-muted">{hint}</span>}</div>
    </div>
  );
}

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

/** value = đã dùng / kế hoạch (1 = 100% KH), marker = tỷ lệ nên dùng đến hôm nay. Màu theo pace = value / marker. */
export function PacingBar({ value, marker }: { value: number; marker?: number }) {
  const pace = marker ? value / marker : value;
  const tone = pace > 1.15 ? "bg-bad" : pace < 0.7 ? "bg-warn" : "bg-good";
  return (
    <div className="relative h-2 w-full rounded-full bg-card-2" role="img" aria-label={`Đã dùng ${(value * 100).toFixed(0)}% kế hoạch`}>
      <div className={`h-2 rounded-full ${tone}`} style={{ width: `${Math.min(value, 1) * 100}%` }} />
      {marker !== undefined && <div className="absolute -top-1 h-4 w-0.5 rounded bg-ink/70" style={{ left: `${Math.min(marker, 1) * 100}%` }} title="Mức nên tiêu đến hôm nay" />}
    </div>
  );
}

export const btn = "inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium hover:bg-card-2 disabled:opacity-50";
export const btnPrimary = "inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50";
export const selectCls = "rounded-lg border border-line bg-card px-2 py-1.5 text-sm";
