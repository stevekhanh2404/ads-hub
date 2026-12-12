import Papa from "papaparse";
import type { Account, BudgetPlan, Campaign, DailyRow, Dataset, Platform } from "./types";

export interface ImportedData {
  mode: "replace" | "append";
  importedAt: string;
  files: string[];
  accounts: Account[];
  campaigns: Campaign[];
  rows: DailyRow[];
  plans: BudgetPlan[];
}

export const PERF_COLUMNS = ["date", "platform", "account_id", "account_name", "campaign_id", "campaign_name", "objective", "status", "daily_budget", "spend", "impressions", "clicks", "conversions", "revenue"] as const;
export const PLAN_COLUMNS = ["month", "account_id", "planned", "revenue_target"] as const;

export const PERF_TEMPLATE = PERF_COLUMNS.join(",") + "\n2026-12-01,meta,meta-x,Meta · Shop X,cx01,X | Sales | Retarget,Sales,active,2000000,1850000,41000,620,28,13500000\n";
export const PLAN_TEMPLATE = PLAN_COLUMNS.join(",") + "\n2026-12,meta-x,60000000,210000000\n";

const PLATFORM_ALIASES: Record<string, Platform> = { meta: "meta", facebook: "meta", fb: "meta", instagram: "meta", tiktok: "tiktok", tt: "tiktok", google: "google", gg: "google", adwords: "google", shopee: "shopee", zalo: "zalo" };

const num = (v: unknown) => {
  if (v === undefined || v === null || v === "") return 0;
  const n = Number(String(v).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export interface ParseResult { data: Partial<ImportedData>; errors: string[]; kind: "perf" | "plan" }

export function parseCsv(text: string): ParseResult {
  const p = Papa.parse<Record<string, string>>(text.trim(), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase() });
  const errors = p.errors.slice(0, 5).map((e) => `Dòng ${(e.row ?? 0) + 2}: ${e.message}`);
  const fields = p.meta.fields ?? [];
  if (PLAN_COLUMNS.every((c) => fields.includes(c)) && !fields.includes("date")) {
    const plans: BudgetPlan[] = p.data.map((r) => ({ month: r.month.slice(0, 7), accountId: r.account_id, planned: num(r.planned), revenueTarget: num(r.revenue_target) }));
    return { kind: "plan", data: { plans }, errors };
  }
  const missing = ["date", "platform", "account_id", "campaign_id", "spend"].filter((c) => !fields.includes(c));
  if (missing.length) return { kind: "perf", data: {}, errors: [`Thiếu cột bắt buộc: ${missing.join(", ")}`] };
  const accounts = new Map<string, Account>(), campaigns = new Map<string, Campaign>();
  const rows: DailyRow[] = [];
  const seen = new Set<string>();
  p.data.forEach((r, i) => {
    const platform = PLATFORM_ALIASES[(r.platform ?? "").trim().toLowerCase()];
    const date = (r.date ?? "").trim().slice(0, 10);
    if (!platform) return void errors.push(`Dòng ${i + 2}: platform "${r.platform}" không hợp lệ`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return void errors.push(`Dòng ${i + 2}: date phải dạng YYYY-MM-DD`);
    const key = `${date}|${r.campaign_id}`;
    if (seen.has(key)) errors.push(`Dòng ${i + 2}: trùng ngày + campaign_id (${key}) – đã cộng dồn, hãy kiểm tra file`);
    seen.add(key);
    if (!accounts.has(r.account_id))
      accounts.set(r.account_id, { id: r.account_id, platform, name: r.account_name || r.account_id, currency: "VND", status: "active", billing: "postpaid", balance: null, spendCap: null, spentAgainstCap: 0, owner: "", paymentMethod: "" });
    if (!campaigns.has(r.campaign_id))
      campaigns.set(r.campaign_id, { id: r.campaign_id, accountId: r.account_id, platform, name: r.campaign_name || r.campaign_id, objective: r.objective || "–", status: (["active", "paused", "ended"].includes(r.status) ? r.status : "active") as Campaign["status"], dailyBudget: num(r.daily_budget), roasTarget: null, cpaTarget: null, startDate: date });
    rows.push({ date, campaignId: r.campaign_id, spend: num(r.spend), impressions: num(r.impressions), clicks: num(r.clicks), conversions: num(r.conversions), revenue: num(r.revenue) });
  });
  return { kind: "perf", data: { accounts: [...accounts.values()], campaigns: [...campaigns.values()], rows }, errors: errors.slice(0, 30) };
}

export function loadImported(): ImportedData | null {
  try {
    const s = localStorage.getItem("adshub:import");
    return s ? (JSON.parse(s) as ImportedData) : null;
  } catch {
    return null;
  }
}

export function mergeImported(base: Dataset, imp: ImportedData): Dataset {
  if (imp.mode === "replace") {
    const maxDate = imp.rows.reduce((m, r) => (r.date > m ? r.date : m), "");
    const today = maxDate ? new Date(Date.parse(maxDate) + 86400000).toISOString().slice(0, 10) : base.today;
    return { ...base, source: "import", today, accounts: imp.accounts, campaigns: imp.campaigns, rows: imp.rows, plans: imp.plans };
  }
  const byId = <T extends { id: string }>(a: T[], b: T[]) => [...new Map([...a, ...b].map((x) => [x.id, x])).values()];
  const keys = new Set(imp.rows.map((r) => `${r.date}|${r.campaignId}`));
  return {
    ...base,
    source: "mixed",
    accounts: byId(base.accounts, imp.accounts),
    campaigns: byId(base.campaigns, imp.campaigns),
    rows: [...base.rows.filter((r) => !keys.has(`${r.date}|${r.campaignId}`)), ...imp.rows],
    plans: [...base.plans.filter((p) => !imp.plans.some((q) => q.accountId === p.accountId && q.month === p.month)), ...imp.plans],
  };
}
