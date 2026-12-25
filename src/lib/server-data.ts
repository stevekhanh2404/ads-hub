import "server-only";
import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type { CoreRaw } from "./kpi";

/** Repo public chỉ chứa secure/data.enc (AES-256-GCM). Chìa khoá DATA_KEY nằm trong biến môi trường, không nằm trong repo. */
export const SETS = ["ads-2024", "ads-2025", "ads-2026", "posts", "geo", "aware", "products", "ttsdaily"] as const;
export type SetName = (typeof SETS)[number];

let bundle: Promise<Record<string, string> | null> | undefined;

async function open(): Promise<Record<string, string> | null> {
  const key = Buffer.from(process.env.DATA_KEY ?? "", "hex");
  if (key.length !== 32) return null;
  const b = await readFile(path.join(process.cwd(), "secure", "data.enc"));
  const d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])).toString("utf8")) as Record<string, string>;
}

async function read(name: string): Promise<string | null> {
  bundle ??= open().catch((e: Error) => {
    console.error("Không mở được secure/data.enc:", e.message);
    bundle = undefined;
    return null;
  });
  return (await bundle)?.[`data/${name}.json`] ?? null;
}

export async function getCore(): Promise<CoreRaw | null> {
  const t = await read("core");
  return t ? (JSON.parse(t) as CoreRaw) : null;
}
export const getSetText = (name: SetName) => read(name);
