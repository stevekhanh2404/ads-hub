/** Màu theo thực thể (nền tảng), không theo thứ hạng. Đã kiểm tra mù màu mọi cặp trên nền sáng và tối. */
export type Platform = "Facebook" | "Google" | "TikTok" | "Zalo";
export const PLATFORMS: Platform[] = ["Facebook", "Google", "TikTok", "Zalo"];
const LIGHT: Record<Platform, string> = { Facebook: "#257de0", TikTok: "#ec4647", Google: "#f2a600", Zalo: "#008a17" };
const DARK: Record<Platform, string> = { Facebook: "#338ced", TikTok: "#d9434a", Google: "#d28e05", Zalo: "#0f8a5f" };
export const platformColor = (p: Platform, dark: boolean) => (dark ? DARK : LIGHT)[p];

/** Năm là thứ tự: một tông xanh, năm mới đậm nhất (sáng nhất ở nền tối) */
export const yearColor = (y: string, dark: boolean) =>
  (dark ? { "2024": "#2370cd", "2025": "#6aabf1", "2026": "#cce3fd" } : { "2024": "#6aabf1", "2025": "#2370cd", "2026": "#0b2f61" })[y] ?? "#888888";

export const accent = (dark: boolean) => (dark ? "#338ced" : "#257de0");
export const SEQ_BLUE = ["#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96"];
export const chartChrome = (dark: boolean) => ({
  grid: dark ? "#2e3035" : "#e9ebef",
  axis: dark ? "#9c9c9c" : "#666666",
  surface: dark ? "#191919" : "#ffffff",
  plan: dark ? "#c9ccd2" : "#4a4f57",
});
