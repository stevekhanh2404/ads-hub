import "server-only";
import { connection } from "next/server";
import { buildDemoDataset } from "./seed";
import type { Dataset } from "./types";

/**
 * Nguồn dữ liệu phía server. Hiện dùng bộ demo.
 * Giai đoạn 2: thay bằng đọc DB / API (Meta Marketing API, TikTok Business API, Google Ads API).
 */
export async function getDataset(): Promise<Dataset> {
  await connection(); // dữ liệu riêng tư, luôn tính theo thời điểm request
  return buildDemoDataset();
}
