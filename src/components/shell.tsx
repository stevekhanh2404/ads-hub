"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";
import { ArrowLeftRight, Bell, Boxes, ClipboardList, FileText, GitCompareArrows, Globe, LayoutDashboard, LogOut, MapPin, Megaphone, Menu, Moon, Package, RotateCcw, ShieldCheck, ShoppingCart, Sun, Table2, TrendingUp, Users, Wallet, X } from "lucide-react";
import { GROUPS, monthLabel, YEARS } from "@/lib/kpi";
import { PLATFORMS, platformColor, type Platform } from "@/lib/palette";
import { QUARTERS, sameSet } from "@/lib/period";
import { useData, useIsDark, useSlice } from "./providers";
import { selectCls } from "./ui";

/** t = kỳ, b = nhãn hàng, p = nền tảng, c = so sánh. Ẩn nút không có tác dụng ở trang đó để khỏi hiểu nhầm. */
const NAV = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard, f: "tbpc" },
  { href: "/compare", label: "So sánh nhiều kỳ", icon: GitCompareArrows, f: "bp" },
  { href: "/growth", label: "Tăng trưởng & đơn giá", icon: TrendingUp, f: "tbpc" },
  { href: "/kpi", label: "KPI chi tiết", icon: ClipboardList, f: "tbpc" },
  { href: "/budget", label: "Ngân sách & kế hoạch", icon: Wallet, f: "tbpc" },
  { href: "/pivot", label: "Pivot", icon: Table2, f: "tbpc" },
  { href: "/campaigns", label: "Chiến dịch", icon: Megaphone, f: "tbpc" },
  { href: "/sales", label: "Đơn hàng & doanh số", icon: ShoppingCart, f: "tc" },
  { href: "/website", label: "Website", icon: Globe, f: "tc" },
  { href: "/content", label: "Bài đăng fanpage", icon: FileText, f: "tc" },
  { href: "/products", label: "Sản phẩm đặc trưng", icon: Package, f: "tc" },
  { href: "/reach", label: "Tiếp cận người mới", icon: Users, f: "tc" },
  { href: "/geo", label: "Khu vực", icon: MapPin, f: "tbc" },
  { href: "/alerts", label: "Cảnh báo", icon: Bell, f: "" },
  { href: "/quality", label: "Đối soát số liệu", icon: ShieldCheck, f: "" },
];

function ThemeToggle() {
  const { setTheme } = useTheme();
  const dark = useIsDark();
  return (
    <button onClick={() => setTheme(dark ? "light" : "dark")} className="shrink-0 rounded-lg border border-line p-2 hover:bg-card-2" aria-label={dark ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"}>
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

const pill = (on: boolean) => `shrink-0 rounded-full border px-2.5 py-1 text-xs ${on ? "border-accent bg-accent/12 font-medium text-accent" : "border-line text-muted hover:bg-card-2"}`;
const M12 = Array.from({ length: 12 }, (_, i) => i + 1);

/** Bấm = chỉ xem mục đó, bấm lại = bỏ chọn, giữ Ctrl/Cmd = chọn thêm (giống slicer Power BI) */
function toggleIn<T>(list: T[], v: T, add: boolean): T[] {
  if (add) return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  return list.length === 1 && list[0] === v ? [] : [v];
}

function PeriodPills() {
  const { s, set, facts } = useData();
  const allY = s.years.length === YEARS.length;
  const has = new Set(facts.filter((f) => s.years.includes(f.year)).map((f) => f.month));
  const year = (y: string, add: boolean) => { const n = allY && !add ? [y] : toggleIn(s.years, y, add); set({ years: n.length ? [...n].sort() : YEARS }); };
  const quarter = (q: number[], add: boolean) => {
    const on = q.every((m) => s.months.includes(m));
    const only = on && s.months.length === 3;
    set({ months: add ? (on ? s.months.filter((m) => !q.includes(m)) : [...new Set([...s.months, ...q])]) : only ? [] : q });
  };
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:flex-wrap xl:overflow-visible" title="Bấm để chỉ xem mục đó. Giữ Ctrl (hoặc Cmd) để chọn thêm.">
      <div className="flex shrink-0 gap-1 xl:shrink" role="group" aria-label="Năm">
        <button className={pill(allY)} aria-pressed={allY} onClick={() => set({ years: YEARS })}>Mọi năm</button>
        {YEARS.map((y) => { const on = !allY && s.years.includes(y); return <button key={y} className={pill(on)} aria-pressed={on} onClick={(e) => year(y, e.ctrlKey || e.metaKey)}>{y}</button>; })}
      </div>
      <span className="h-5 w-px shrink-0 bg-line" />
      <div className="flex shrink-0 gap-1 xl:shrink" role="group" aria-label="Quý">
        {QUARTERS.map((q, i) => { const on = s.months.length > 0 && q.every((m) => s.months.includes(m)); return <button key={i} className={pill(on)} aria-pressed={on} onClick={(e) => quarter(q, e.ctrlKey || e.metaKey)}>Q{i + 1}</button>; })}
      </div>
      <span className="h-5 w-px shrink-0 bg-line" />
      <div className="flex shrink-0 gap-1 xl:shrink" role="group" aria-label="Tháng">
        {M12.map((m) => { const on = s.months.includes(m); return <button key={m} disabled={!has.has(m)} title={has.has(m) ? undefined : "Chưa có số"} className={`${pill(on)} px-2 disabled:opacity-35`} aria-pressed={on} onClick={(e) => set({ months: toggleIn(s.months, m, e.ctrlKey || e.metaKey).sort((a, b) => a - b) })}>T{m}</button>; })}
      </div>
    </div>
  );
}

/** Giá trị của ô chọn kỳ B: "" = cả năm, "q0".."q3", "1".."12" */
const cmpValue = (ms: number[]) => { if (!ms.length) return ""; const q = QUARTERS.findIndex((x) => sameSet(x, ms)); return q >= 0 ? `q${q}` : String(ms[0]); };
const cmpParse = (v: string) => (v === "" ? [] : v.startsWith("q") ? QUARTERS[Number(v[1])] : [Number(v)]);

function CompareBar() {
  const { s, set } = useData();
  const { pair, sel } = useSlice();
  const swap = () => {
    const years = [...new Set(pair.b.map((t) => t.slice(0, 4)))], months = [...new Set(pair.b.map((t) => Number(t.slice(5))))];
    const ay = [...new Set(sel.map((t) => t.slice(0, 4)))];
    if (years.length === 1 && ay.length === 1) set({ years, months: months.length === 12 ? [] : months, cmpMode: "custom", cmpYear: ay[0], cmpMonths: s.months });
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-accent/40 bg-accent/8 px-3 py-2 text-xs">
      <span><span className="text-muted">Kỳ đang xem</span> <b>{pair.labelA}</b></span>
      <button onClick={swap} disabled={!pair.b.length} className="rounded-lg border border-line bg-card p-1 hover:bg-card-2 disabled:opacity-40" aria-label="Đổi chỗ hai kỳ" title="Đổi chỗ hai kỳ"><ArrowLeftRight size={13} /></button>
      <span className="text-muted">so với</span>
      <select className={selectCls} aria-label="Cách chọn kỳ so sánh" value={s.cmpMode} onChange={(e) => set({ cmpMode: e.target.value as typeof s.cmpMode })}>
        <option value="yoy">Cùng kỳ năm trước</option><option value="prev">Kỳ liền trước</option><option value="custom">Tự chọn kỳ</option>
      </select>
      {s.cmpMode === "custom" && <>
        <select className={selectCls} aria-label="Kỳ so sánh" value={cmpValue(s.cmpMonths)} onChange={(e) => set({ cmpMonths: cmpParse(e.target.value) })}>
          <option value="">Cả năm</option>
          <optgroup label="Quý">{QUARTERS.map((_, i) => <option key={i} value={`q${i}`}>Quý {i + 1}</option>)}</optgroup>
          <optgroup label="Tháng">{M12.map((m) => <option key={m} value={m}>Tháng {m}</option>)}</optgroup>
        </select>
        <select className={selectCls} aria-label="Năm so sánh" value={s.cmpYear} onChange={(e) => set({ cmpYear: e.target.value })}>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
      </>}
      <b className={pair.b.length ? "" : "text-bad"}>{pair.b.length ? pair.labelB : "Kỳ này chưa có số, chọn kỳ khác"}</b>
      {pair.note && <span className="text-warn">{pair.note}</span>}
    </div>
  );
}

function Slicers({ f }: { f: string }) {
  const { s, set, reset, core } = useData();
  const dark = useIsDark();
  if (!f) return <span className="text-xs text-muted">Trang này không dùng bộ lọc chung</span>;
  const dirty = s.years.length < 3 || s.months.length > 0 || s.brand !== "all" || s.platform !== "all" || s.cmpOn;
  const last = [...s.years].sort().at(-1)!;
  return (
    <div>
      {f.includes("t") && <PeriodPills />}
      <div className={`flex items-center gap-2 overflow-x-auto xl:flex-wrap xl:overflow-visible ${f.includes("t") ? "mt-1.5" : ""}`}>
        {f.includes("c") && <button aria-pressed={s.cmpOn} onClick={() => set(s.cmpOn ? { cmpOn: false } : { cmpOn: true, years: s.years.length > 1 ? [last] : s.years })} className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${s.cmpOn ? "border-accent bg-accent text-white" : "border-accent text-accent hover:bg-accent/12"}`}><GitCompareArrows size={14} /> {s.cmpOn ? "Đang so sánh" : "So sánh"}</button>}
        {f.includes("b") && <select className={selectCls} aria-label="Nhãn hàng" value={s.brand} onChange={(e) => set({ brand: e.target.value })}>
          <option value="all">Mọi nhãn hàng</option>
          {Object.entries(GROUPS).map(([g, bs]) => <optgroup key={g} label={g}><option value={`g:${g}`}>Cả nhóm {g}</option>{bs.filter((b) => core.brands.includes(b)).map((b) => <option key={b} value={b}>{b}</option>)}</optgroup>)}
        </select>}
        {f.includes("p") && <div className="flex gap-1" role="group" aria-label="Nền tảng">
          <button aria-pressed={s.platform === "all"} className={pill(s.platform === "all")} onClick={() => set({ platform: "all" })}>Mọi kênh</button>
          {PLATFORMS.map((p: Platform) => <button key={p} aria-pressed={s.platform === p} className={`inline-flex items-center gap-1.5 ${pill(s.platform === p)}`} onClick={() => set({ platform: s.platform === p ? "all" : p })}><span className="h-2 w-2 rounded-full" style={{ background: platformColor(p, dark) }} />{p}</button>)}
        </div>}
        {dirty && <button className="inline-flex shrink-0 items-center gap-1 px-1 text-xs text-accent" onClick={reset}><RotateCcw size={12} /> Xóa lọc</button>}
      </div>
      {f.includes("c") && s.cmpOn && <CompareBar />}
    </div>
  );
}

export function Shell({ children, ready }: { children: React.ReactNode; ready: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const { facts } = useData();
  const [open, setOpen] = useState(false);
  const isOn = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const nav = NAV.find((n) => isOn(n.href));
  const last = facts.reduce((m, f) => (f.t > m ? f.t : m), "");
  const logout = async () => { await fetch("/api/logout", { method: "POST" }); router.push("/login"); router.refresh(); };
  return (
    <div className="flex min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col overflow-y-auto border-r border-line bg-card p-4 transition-transform md:sticky md:top-0 md:h-screen md:shrink-0 md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold"><Boxes size={20} className="text-accent" /> Ads Hub</Link>
          <button className="md:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu"><X size={18} /></button>
        </div>
        <nav className="space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={isOn(href) ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${isOn(href) ? "bg-accent/12 font-medium text-accent" : "text-muted hover:bg-card-2 hover:text-ink"}`}><Icon size={16} className="shrink-0" /> {label}</Link>
          ))}
        </nav>
        <div className="mt-auto pt-4">
          <div className="rounded-xl bg-card-2 p-3 text-xs text-muted">Nguồn: <b className="text-ink">35 báo cáo KPI Digital</b><br />Từ T1/24 đến {last ? monthLabel(last) : "–"}</div>
          <button onClick={logout} className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-card-2"><LogOut size={16} /> Đăng xuất</button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-start gap-3 border-b border-line bg-bg/95 px-4 py-2.5 backdrop-blur md:px-6">
          <button className="md:hidden" onClick={() => setOpen(true)} aria-label="Mở menu"><Menu size={20} /></button>
          <div className="min-w-0 flex-1"><Slicers f={nav?.f ?? ""} /></div>
          <ThemeToggle />
        </header>
        <main className="mx-auto max-w-[1440px] p-4 md:p-6">
          {ready ? children : <div className="mx-auto mt-16 max-w-md rounded-2xl border border-line bg-card p-6 text-sm"><h1 className="mb-2 text-base font-semibold">Chưa có số liệu</h1><p className="text-muted">Không mở được file số liệu. Kiểm tra biến môi trường <code>DATA_KEY</code> trên Vercel rồi deploy lại.</p></div>}
        </main>
      </div>
    </div>
  );
}
