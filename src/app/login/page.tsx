"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Boxes, Lock } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") || "/";
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: String(new FormData(e.currentTarget as HTMLFormElement).get("password") ?? "") }) });
    setBusy(false);
    if (r.ok) router.replace(/^\/(?![/\\])/.test(next) ? next : "/"); // chặn chuyển hướng sang trang ngoài (//evil.com)
    else {
      const body = (await r.json().catch(() => null)) as { error?: unknown } | null;
      setErr(typeof body?.error === "string" ? body.error : r.status === 429 ? "Nhập sai quá nhiều lần. Thử lại sau khoảng 10 phút." : "Không đăng nhập được. Thử lại sau.");
    }
  };
  return (
    <form method="post" onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-card p-6">
      <div className="mb-5 flex items-center gap-2 text-lg font-semibold"><Boxes className="text-accent" /> Ads Hub</div>
      <label className="text-sm text-muted" htmlFor="pw">Mật khẩu truy cập</label>
      <div className="mt-1 flex items-center gap-2 rounded-lg border border-line px-3"><Lock size={16} className="text-muted" /><input id="pw" type="password" autoFocus name="password" required className="w-full bg-transparent py-2 outline-none" /></div>
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
      <button disabled={busy} className="mt-4 w-full rounded-lg bg-accent py-2 font-medium text-white disabled:opacity-50">{busy ? "Đang kiểm tra…" : "Đăng nhập"}</button>
    </form>
  );
}

export default function Login() {
  return <div className="flex min-h-screen items-center justify-center p-4"><Suspense><LoginForm /></Suspense></div>;
}
