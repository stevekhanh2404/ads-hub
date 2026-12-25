// Đóng gói số liệu thành file mã hoá AES-256-GCM để repo có thể public.
//   DATA_KEY=<64 ký tự hex> node scripts/data-pack.mjs pack     data/ + etl/  -> secure/data.enc
//   DATA_KEY=<64 ký tự hex> node scripts/data-pack.mjs unpack   secure/data.enc -> data/ + etl/
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const FILE = "secure/data.enc";
const key = Buffer.from(process.env.DATA_KEY ?? "", "hex");
if (key.length !== 32) { console.error("DATA_KEY phải là 64 ký tự hex"); process.exit(1); }

if (process.argv[2] === "pack") {
  const files = {};
  for (const dir of ["data", "etl"]) if (existsSync(dir)) for (const f of readdirSync(dir).sort()) if (/\.(json|py)$/.test(f)) files[`${dir}/${f}`] = readFileSync(path.join(dir, f), "utf8");
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([c.update(gzipSync(JSON.stringify(files), { level: 9 })), c.final()]);
  mkdirSync("secure", { recursive: true });
  writeFileSync(FILE, Buffer.concat([iv, c.getAuthTag(), body])); // 12 byte iv | 16 byte tag | dữ liệu
  console.log(`${Object.keys(files).length} file -> ${FILE} (${(body.length / 1024).toFixed(0)} KB)`);
} else if (process.argv[2] === "unpack") {
  const b = readFileSync(FILE), d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  const files = JSON.parse(gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])).toString("utf8"));
  for (const [f, t] of Object.entries(files)) {
    if (!/^(data|etl)\/[\w.-]+$/.test(f)) throw new Error(`Tên file lạ: ${f}`);
    mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, t);
  }
  console.log(`Đã mở ${Object.keys(files).length} file`);
} else { console.error("Dùng: pack | unpack"); process.exit(1); }
