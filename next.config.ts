import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Đọc file mã hoá lúc chạy nên phải khai báo để Vercel đóng gói kèm function
  outputFileTracingIncludes: { "/*": ["./secure/data.enc"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
