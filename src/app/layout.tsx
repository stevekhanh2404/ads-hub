import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const font = Be_Vietnam_Pro({ variable: "--font-app", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Ads Hub – KPI Digital 2024–2026",
  description: "Bảng điều khiển nội bộ",
  robots: { index: false, follow: false },
};

/** Layout gốc bọc cả trang đăng nhập nên KHÔNG được nạp số liệu ở đây. Số liệu nằm ở (app)/layout.tsx. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${font.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>{children}</ThemeProvider>
      </body>
    </html>
  );
}
