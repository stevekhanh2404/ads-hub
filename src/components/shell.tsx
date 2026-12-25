"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Bell, Boxes, ClipboardList, FileText, Globe, LayoutDashboard, LogOut, MapPin, Megaphone, Menu, Moon, Package, RotateCcw, ShieldCheck, ShoppingCart, Sun, Table2, TrendingUp, Users, Wallet, X } from "lucide-react";
import { GROUPS, monthLabel, YEARS } from "@/lib/kpi";
import { PLATFORMS, platformColor, type Platform } from "@/lib/palette";
import { useData, useIsDark } from "./providers";
import { selectCls } from "./ui";

/** Trang nào dùng bộ lọc nào: ẩn slicer không có tác dụng để không gây hiểu nhầm */
const NAV = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard, f: "ymbp" },
  { href: "/growth", label: "Tăng trưởng & đơn giá", icon: TrendingUp, f: "mbp" },
  { href: "/kpi", label: "KPI chi tiết từng tháng", icon: ClipboardList, f: "" },
  { href: "/budget", label: "Ngân sách & kế hoạch", icon: Wallet, f: "ymbp" },
  { href: "/pivot", label: "Pivot", icon: Table2, f: "ymbp" },
  { href: "/campaigns", label: "Chiến dịch", icon: Megaphone, f: "ymbp" },
  { href: "/sales", label: "Đơn hàng & doanh số", icon: ShoppingCart, f: "" },
  { href: "/website", label: "Website", icon: Globe, f: "" },
  { href: "/content", label: "Bài đăng fanpage", icon: FileText, f: "ym" },
  { href: "/products", label: "Sản phẩm đặc trưng", icon: Package, f: "ym" },
  { href: "/reach", label: "Tiếp cận người mới", icon: Users, f: "" },
  { href: "/geo", label: "Khu vực", icon: MapPin, f: "ymb" },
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

function Slicers({ f }: { f: string }) {
  const { s, set, reset, core } = useData();
  const dark = useIsDark();
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const toggle = (y: string) => { const n = s.years.includes(y) ? s.years.filter((x) => x !== y) : [...s.years, y].sort(); if (n.length) set({ years: n }); };
  const dirty = s.years.length < 3 || s.from > 1 || s.to < 12 || s.brand !== "all" || s.platform !== "all";
  if (!f) return <span className="text-xs text-muted">Trang này không dùng bộ lọc chung</span>;
  const pill = (on: boolean) => `shrink-0 rounded-full border px-2.5 py-1 text-xs ${on ? "border-accent bg-accent/12 font-medium text-accent" : "border-line text-muted hover:bg-card-2"}`;
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible">
      {f.includes("y") && <div className="flex gap-1" role="group" aria-label="Năm">{YEARS.map((y) => <button key={y} aria-pressed={s.years.includes(y)} className={pill(s.years.includes(y))} onClick={() => toggle(y)}>{y}</button>)}</div>}
      {f.includes("m") && <div className="flex items-center gap-1 text-xs text-muted">
        <select className={selectCls} aria-label="Từ tháng" value={s.from} onChange={(e) => { const v = Number(e.target.value); set({ from: v, to: Math.max(v, s.to) }); }}>{months.map((m) => <option key={m} value={m}>T{m}</option>)}</select>→
        <select className={selectCls} aria-label="Đến tháng" value={s.to} onChange={(e) => { const v = Number(e.target.value); set({ to: v, from: Math.min(v, s.from) }); }}>{months.map((m) => <option key={m} value={m}>T{m}</option>)}</select>
      </div>}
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
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-bg/90 px-4 py-2.5 backdrop-blur md:px-6">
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
