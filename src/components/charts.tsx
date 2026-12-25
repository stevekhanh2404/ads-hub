"use client";
import { Bar, CartesianGrid, Cell, ComposedChart, LabelList, Legend, Line, Pie, PieChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { chartChrome } from "@/lib/palette";
import { fmtPct, fmtShort } from "@/lib/format";
import { useIsDark } from "./providers";

export interface Series { key: string; label: string; color: string; type?: "bar" | "line"; stack?: string; dash?: boolean }
export type Row = Record<string, number | string | null | undefined>;
type TipItem = { dataKey?: unknown; color?: string; name?: unknown; value?: unknown };

function Tip({ active, payload, label, fmt, total }: { active?: boolean; label?: unknown; payload?: readonly TipItem[]; fmt: (n: number) => string; total?: boolean }) {
  if (!active || !payload?.length) return null;
  const items = payload.filter((p) => p.value !== null && p.value !== undefined);
  return (
    <div className="max-w-72 rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-medium">{String(label ?? "")}</div>
      {items.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{String(p.name)}</span>
          <span className="tabular font-medium text-ink">{fmt(Number(p.value))}</span>
        </div>
      ))}
      {total && items.length > 1 && <div className="mt-1 flex justify-between border-t border-line pt-1"><span className="text-muted">Tổng</span><span className="tabular font-semibold">{fmt(items.reduce((s, p) => s + Number(p.value), 0))}</span></div>}
    </div>
  );
}
const axis = (c: ReturnType<typeof chartChrome>) => ({ stroke: c.axis, fontSize: 11, tickLine: false, axisLine: false });

/** Cột + đường trên MỘT trục (chỉ dùng cho các chỉ số cùng đơn vị) */
export function ComboChart({ data, series, xKey, fmt = fmtShort, height = 290, vertical = false, labels = false, yWidth = 58, domain }: { data: Row[]; series: Series[]; xKey: string; fmt?: (n: number) => string; height?: number; vertical?: boolean; labels?: boolean; yWidth?: number; domain?: [number | string, number | string] }) {
  const c = chartChrome(useIsDark());
  const stacked = series.some((s) => s.stack);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} layout={vertical ? "vertical" : "horizontal"} margin={{ top: labels && !vertical ? 20 : 8, right: vertical && labels ? 56 : 10, left: 0, bottom: 0 }} barGap={2} barCategoryGap="22%">
        <CartesianGrid stroke={c.grid} vertical={vertical} horizontal={!vertical} />
        {vertical ? <XAxis type="number" {...axis(c)} tickFormatter={(v: number) => fmt(v)} domain={domain} /> : <XAxis dataKey={xKey} {...axis(c)} minTickGap={14} />}
        {vertical ? <YAxis type="category" dataKey={xKey} {...axis(c)} width={yWidth < 100 ? 118 : yWidth} interval={0} /> : <YAxis {...axis(c)} tickFormatter={(v: number) => fmt(v)} width={yWidth} domain={domain} />}
        <Tooltip content={(p) => <Tip active={p.active} label={p.label} payload={p.payload as readonly TipItem[]} fmt={fmt} total={stacked} />} cursor={{ fill: c.grid, opacity: 0.45 }} />
        {series.length > 1 && <Legend iconType="circle" iconSize={8} itemSorter={null} wrapperStyle={{ fontSize: 12 }} formatter={(v: string) => <span style={{ color: c.axis }}>{v}</span>} />}
        {series.map((s) => s.type === "line"
          ? <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} strokeDasharray={s.dash ? "5 4" : undefined} dot={data.length <= 14 ? { r: 3, fill: s.color, stroke: c.surface, strokeWidth: 1 } : false} activeDot={{ r: 5, stroke: c.surface, strokeWidth: 2 }} connectNulls={false} isAnimationActive={false} />
          : <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} stackId={s.stack} radius={s.stack ? 0 : vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]} stroke={s.stack ? c.surface : undefined} strokeWidth={s.stack ? 1.5 : 0} maxBarSize={labels ? 64 : 44} isAnimationActive={false}>
              {labels && !s.stack && <LabelList dataKey={s.key} position={vertical ? "right" : "top"} formatter={(v: unknown) => (v === null || v === undefined ? "" : fmt(Number(v)))} fontSize={11} fill={c.axis} />}
            </Bar>)}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, fmt = fmtShort, height = 230, center }: { data: { name: string; value: number; color: string }[]; fmt?: (n: number) => string; height?: number; center?: string }) {
  const c = chartChrome(useIsDark());
  const t = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-full max-w-60 shrink-0" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" stroke={c.surface} strokeWidth={2} startAngle={90} endAngle={-270} isAnimationActive={false}>
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip content={(p) => { const d = p.payload?.[0]; return p.active && d ? <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-lg"><b>{String(d.name)}</b> · {fmt(Number(d.value))} · {fmtPct(Number(d.value) / t)}</div> : null; }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="tabular text-lg font-semibold">{fmt(t)}</span>{center && <span className="text-[11px] text-muted">{center}</span>}</div>
      </div>
      <ul className="w-full space-y-1.5 text-sm">
        {data.map((d) => <li key={d.name} className="flex items-center justify-between gap-3"><span className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} /><span className="truncate">{d.name}</span></span><span className="tabular shrink-0 text-xs"><b>{fmtPct(d.value / t)}</b> <span className="text-muted">{fmt(d.value)}</span></span></li>)}
      </ul>
    </div>
  );
}

export function ScatterPlot({ data, xLabel, yLabel, fx = fmtShort, fy = fmtShort, height = 300 }: { data: { x: number; y: number; name: string; color: string; group: string }[]; xLabel: string; yLabel: string; fx?: (n: number) => string; fy?: (n: number) => string; height?: number }) {
  const c = chartChrome(useIsDark());
  const groups = [...new Set(data.map((d) => d.group))];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{ top: 10, right: 16, left: 4, bottom: 18 }}>
        <CartesianGrid stroke={c.grid} />
        <XAxis type="number" dataKey="x" {...axis(c)} tickFormatter={fx} label={{ value: xLabel, position: "bottom", fontSize: 11, fill: c.axis, offset: 2 }} />
        <YAxis type="number" dataKey="y" {...axis(c)} tickFormatter={fy} width={62} label={{ value: yLabel, angle: -90, position: "insideLeft", fontSize: 11, fill: c.axis, style: { textAnchor: "middle" } }} />
        <ZAxis range={[90, 90]} />
        <Tooltip cursor={{ stroke: c.axis, strokeDasharray: "3 3" }} content={(p) => { const d = p.payload?.[0]?.payload as (typeof data)[number] | undefined; return p.active && d ? <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-lg"><b>{d.name}</b><br />{xLabel}: {fx(d.x)}<br />{yLabel}: {fy(d.y)}</div> : null; }} />
        {groups.length > 1 && <Legend verticalAlign="top" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />}
        {groups.map((g) => { const ds = data.filter((d) => d.group === g); return <Scatter key={g} name={g} data={ds} fill={ds[0].color} stroke={c.surface} strokeWidth={2} isAnimationActive={false}>{data.length <= 14 && <LabelList dataKey="name" position="top" fontSize={10} fill={c.axis} />}</Scatter>; })}
      </ScatterChart>
    </ResponsiveContainer>
  );
}
