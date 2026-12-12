import type { Platform } from "./types";

/** Bảng màu phân loại đã kiểm tra CVD (dataviz reference palette). Màu theo thực thể, không theo thứ hạng. */
const LIGHT = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
const DARK = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];
const SLOT: Record<Platform, number> = { meta: 0, tiktok: 1, google: 2, shopee: 3, zalo: 4 };

export const seriesColors = (dark: boolean) => (dark ? DARK : LIGHT);
export const platformColor = (p: Platform, dark: boolean) => seriesColors(dark)[SLOT[p]];
export const SEQ_BLUE = ["#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96"];
export const chartChrome = (dark: boolean) => ({
  grid: dark ? "#2e3035" : "#e9ebef",
  axis: dark ? "#9c9c9c" : "#666666",
  surface: dark ? "#191919" : "#ffffff",
  plan: dark ? "#5a5d63" : "#c3c7ce",
});
