"use client";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { chartChrome } from "@/lib/palette";
import { fmtVND } from "@/lib/format";
import { useIsDark } from "./providers";

export interface Series { key: string; label: string; color: string }

type TipProps = { active?: boolean; label?: string | number; payload?: readonly { dataKey?: unknown; color?: string; name?: unknown; value?: unknown }[]; fmt: (n: number) => string };
function Tip({ active, payload, label, fmt }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-medium">{label}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{String(p.name)}</span>
          <span className="tabular font-medium text-ink">{fmt(Number(p.value))}</span>
        </div>
      ))}
    </div>
  );
}

const axisProps = (c: ReturnType<typeof chartChrome>) => ({ stroke: c.axis, fontSize: 11, tickLine: false, axisLine: false });

export function TrendChart({ data, series, xKey = "date", fmt = (n: number) => fmtVND(n, true), height = 280 }: { data: Record<string, number | string>[]; series: Series[]; xKey?: string; fmt?: (n: number) => string; height?: number }) {
  const c = chartChrome(useIsDark());
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={c.grid} vertical={false} />
        <XAxis dataKey={xKey} {...axisProps(c)} tickFormatter={(v: string) => (v.length === 10 ? v.slice(5) : v)} minTickGap={24} />
        <YAxis {...axisProps(c)} tickFormatter={(v: number) => fmt(v)} width={64} />
        <Tooltip content={(p) => <Tip active={p.active} label={p.label as string} payload={p.payload as TipProps["payload"]} fmt={fmt} />} cursor={{ stroke: c.axis, strokeDasharray: "3 3" }} />
        {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s) => (
          <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: c.surface, strokeWidth: 2 }} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BarsChart({ data, series, xKey, fmt = (n: number) => fmtVND(n, true), height = 280, layout = "horizontal", stacked = false }: { data: Record<string, number | string>[]; series: Series[]; xKey: string; fmt?: (n: number) => string; height?: number; layout?: "horizontal" | "vertical"; stacked?: boolean }) {
  const c = chartChrome(useIsDark());
  const vertical = layout === "vertical";
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={layout} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barGap={2} barCategoryGap="28%">
        <CartesianGrid stroke={c.grid} vertical={vertical} horizontal={!vertical} />
        {vertical ? (
          <>
            <XAxis type="number" {...axisProps(c)} tickFormatter={(v: number) => fmt(v)} />
            <YAxis type="category" dataKey={xKey} {...axisProps(c)} width={150} />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey} {...axisProps(c)} />
            <YAxis {...axisProps(c)} tickFormatter={(v: number) => fmt(v)} width={64} />
          </>
        )}
        <Tooltip content={(p) => <Tip active={p.active} label={p.label as string} payload={p.payload as TipProps["payload"]} fmt={fmt} />} cursor={{ fill: c.grid, opacity: 0.5 }} />
        {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} stackId={stacked ? "s" : undefined} radius={stacked ? 0 : vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]} stroke={c.surface} strokeWidth={stacked ? 2 : 0} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
