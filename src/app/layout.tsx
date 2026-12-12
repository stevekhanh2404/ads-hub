import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { Providers } from "@/components/providers";
import { Shell } from "@/components/shell";
import { getDataset } from "@/lib/data";

const font = Be_Vietnam_Pro({ variable: "--font-app", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Ads Hub – Quản lý quảng cáo đa kênh",
  description: "Theo dõi ngân sách, kế hoạch, tài khoản quảng cáo Meta, TikTok, Google, Shopee, Zalo",
  robots: { index: false, follow: false },
};

async function DataRoot({ children }: { children: React.ReactNode }) {
  const ds = await getDataset();
  return (
    <Providers initial={ds}>
      <Shell>{children}</Shell>
    </Providers>
  );
}

function Loading() {
  return <div className="flex min-h-screen items-center justify-center text-sm text-muted">Đang tải dữ liệu…</div>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${font.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Suspense fallback={<Loading />}>
          <DataRoot>{children}</DataRoot>
        </Suspense>
      </body>
    </html>
  );
}
