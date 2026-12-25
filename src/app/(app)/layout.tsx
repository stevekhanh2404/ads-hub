import { Suspense } from "react";
import { DataProvider } from "@/components/providers";
import { Shell } from "@/components/shell";
import { requireSession } from "@/lib/session";
import { getCore } from "@/lib/server-data";
import type { CoreRaw } from "@/lib/kpi";

const EMPTY: CoreRaw = { updated: "", brands: [], facts: [], notes: {}, vat: [], plan: [], shopee: [], tts: [], ttsAds: [], orders: [], web: [], src: [] };

async function DataRoot({ children }: { children: React.ReactNode }) {
  await requireSession(); // chốt chặn thứ hai, không chỉ dựa vào proxy.ts
  const core = await getCore();
  return (
    <DataProvider core={core ?? EMPTY}>
      <Shell ready={core !== null}>{children}</Shell>
    </DataProvider>
  );
}

function Loading() {
  return <div className="flex min-h-screen items-center justify-center text-sm text-muted">Đang tải số liệu…</div>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Loading />}><DataRoot>{children}</DataRoot></Suspense>;
}
