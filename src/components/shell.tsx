"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Bell, Boxes, CalendarRange, LayoutDashboard, LogOut, Menu, Moon, Sun, Table2, Upload, Wallet, Megaphone, X } from "lucide-react";
import { PLATFORMS, type Platform } from "@/lib/types";
import { RANGES, rangeDates, useData, useIsDark, type RangeKey } from "./providers";
import { platformColor } from "@/lib/palette";
import { selectCls } from "./ui";
import { addDays } from "@/lib/dates";

const NAV = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/campaigns", label: "Chiến dịch", icon: Megaphone },
  { href: "/accounts", label: "Tài khoản", icon: Wallet },
  { href: "/plan", label: "Kế hoạch & Ngân sách", icon: CalendarRange },
  { href: "/pivot", label: "Pivot", icon: Table2 },
  { href: "/alerts", label: "Cảnh báo", icon: Bell },
  { href: "/import", label: "Nhập dữ liệu", icon: Upload },
];

function ThemeToggle() {
  const { setTheme } = useTheme();
  const dark = useIsDark();
  return (
    <button onClick={() => setTheme(dark ? "light" : "dark")} className="rounded-lg border border-line p-2 hover:bg-card-2" aria-label={dark ? "Chuyển sang Light mode" : "Chuyển sang Dark mode"} title={dark ? "Light mode" : "Dark mode"}>
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

function Filters() {
  const { ds, range, setRange, platforms, setPlatforms, accountId, setAccountId } = useData();
  const dark = useIsDark();
  const r = rangeDates(range, ds.today);
  const toggle = (p: Platform) => setPlatforms(platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p]);
  const accounts = ds.accounts.filter((a) => platforms.length === 0 || platforms.includes(a.platform));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select className={selectCls} value={range} onChange={(e) => setRange(e.target.value as RangeKey)} aria-label="Khoảng thời gian">
        {RANGES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
      </select>
      <span className="tabular hidden text-xs text-muted lg:inline">{r.from} → {r.to}</span>
      <div className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1 md:flex-wrap" role="group" aria-label="Lọc nền tảng">
        {PLATFORMS.filter((p) => ds.accounts.some((a) => a.platform === p.id)).map((p) => {
          const on = platforms.length === 0 || platforms.includes(p.id);
          return (
            <button key={p.id} onClick={() => toggle(p.id)} aria-pressed={platforms.includes(p.id)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${on ? "border-line bg-card" : "border-transparent bg-card-2 text-muted"}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: on ? platformColor(p.id, dark) : "var(--muted)" }} />
              {p.label}
            </button>
          );
        })}
        {platforms.length > 0 && <button onClick={() => setPlatforms([])} className="px-1 text-xs text-accent">Tất cả</button>}
      </div>
      <select className={`${selectCls} max-w-52`} value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label="Tài khoản">
        <option value="all">Tất cả tài khoản</option>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { ds } = useData();
  const [open, setOpen] = useState(false);
  if (path === "/login") return <>{children}</>;
  const logout = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
  };
  return (
    <div className="flex min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-40 w-60 border-r border-line bg-card p-4 transition-transform md:static md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold"><Boxes size={20} className="text-accent" /> Ads Hub</Link>
          <button className="md:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu"><X size={18} /></button>
        </div>
        <nav className="space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${active ? "bg-accent/12 font-medium text-accent" : "text-muted hover:bg-card-2 hover:text-ink"}`}>
                <Icon size={16} /> {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-6 rounded-xl bg-card-2 p-3 text-xs text-muted">
          Nguồn: <b className="text-ink">{ds.source === "demo" ? "Dữ liệu demo" : ds.source === "import" ? "CSV đã nhập" : "Demo + CSV"}</b>
          <br />Số liệu đến hết: <span className="tabular">{addDays(ds.today, -1)}</span>
        </div>
        <button onClick={logout} className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-card-2"><LogOut size={16} /> Đăng xuất</button>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-bg/85 px-4 py-2.5 backdrop-blur md:px-6">
          <button className="md:hidden" onClick={() => setOpen(true)} aria-label="Mở menu"><Menu size={20} /></button>
          <div className="min-w-0 flex-1"><Filters /></div>
          <ThemeToggle />
        </header>
        <main className="mx-auto max-w-[1400px] p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
