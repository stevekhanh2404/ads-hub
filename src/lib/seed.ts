import type { Account, BudgetPlan, Campaign, DailyRow, Dataset } from "./types";
import { addDays, monthOf, todayVN } from "./dates";

/** PRNG có seed để số liệu demo ổn định giữa server & client */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const accounts: Account[] = [
  { id: "meta-a", platform: "meta", name: "Meta · Brand A", currency: "VND", status: "active", billing: "postpaid", balance: null, spendCap: 600_000_000, spentAgainstCap: 548_000_000, owner: "Khánh", paymentMethod: "Thẻ Visa" },
  { id: "meta-b", platform: "meta", name: "Meta · Brand B", currency: "VND", status: "active", billing: "prepaid", balance: 9_500_000, spendCap: null, spentAgainstCap: 0, owner: "Khánh", paymentMethod: "Nạp trước (prepaid)" },
  { id: "tt-a", platform: "tiktok", name: "TikTok Ads · Brand A", currency: "VND", status: "active", billing: "prepaid", balance: 42_000_000, spendCap: null, spentAgainstCap: 0, owner: "Khánh", paymentMethod: "Nạp trước (prepaid)" },
  { id: "tt-shop", platform: "tiktok", name: "TikTok Shop · GMV Max", currency: "VND", status: "limited", billing: "prepaid", balance: 18_000_000, spendCap: null, spentAgainstCap: 0, owner: "Team Live", paymentMethod: "Nạp trước (prepaid)", note: "Tài khoản bị giới hạn – kiểm tra chính sách" },
  { id: "gg-a", platform: "google", name: "Google Ads · Search & PMax", currency: "VND", status: "active", billing: "postpaid", balance: null, spendCap: null, spentAgainstCap: 0, owner: "Khánh", paymentMethod: "Thẻ Visa" },
  { id: "sp-a", platform: "shopee", name: "Shopee Ads · Mall", currency: "VND", status: "active", billing: "prepaid", balance: 25_000_000, spendCap: null, spentAgainstCap: 0, owner: "Team Ecom", paymentMethod: "Ví ADS Shopee" },
  { id: "zl-a", platform: "zalo", name: "Zalo Ads · OA", currency: "VND", status: "active", billing: "prepaid", balance: 6_000_000, spendCap: null, spentAgainstCap: 0, owner: "Khánh", paymentMethod: "Nạp trước (prepaid)" },
];

type CampSeed = Omit<Campaign, "platform" | "startDate"> & { cpm: number; ctr: number; cvr: number; aov: number };
const camps: CampSeed[] = [
  { id: "c01", accountId: "meta-a", name: "A | Sales | Retarget 30D", objective: "Sales", status: "active", dailyBudget: 3_000_000, roasTarget: 4, cpaTarget: 120_000, cpm: 60_000, ctr: 0.018, cvr: 0.045, aov: 520_000 },
  { id: "c02", accountId: "meta-a", name: "A | Sales | Broad Advantage+", objective: "Sales", status: "active", dailyBudget: 6_000_000, roasTarget: 3, cpaTarget: 160_000, cpm: 45_000, ctr: 0.012, cvr: 0.025, aov: 480_000 },
  { id: "c03", accountId: "meta-a", name: "A | Messages | Inbox", objective: "Messages", status: "active", dailyBudget: 2_000_000, roasTarget: 2.5, cpaTarget: 90_000, cpm: 40_000, ctr: 0.015, cvr: 0.06, aov: 350_000 },
  { id: "c04", accountId: "meta-a", name: "A | Awareness | Video View", objective: "Awareness", status: "paused", dailyBudget: 1_000_000, roasTarget: null, cpaTarget: null, cpm: 18_000, ctr: 0.006, cvr: 0.004, aov: 400_000 },
  { id: "c05", accountId: "meta-b", name: "B | Sales | Lookalike 3%", objective: "Sales", status: "active", dailyBudget: 2_500_000, roasTarget: 3.5, cpaTarget: 130_000, cpm: 55_000, ctr: 0.014, cvr: 0.03, aov: 450_000 },
  { id: "c06", accountId: "meta-b", name: "B | Engagement | Post boost", objective: "Engagement", status: "active", dailyBudget: 800_000, roasTarget: null, cpaTarget: null, cpm: 22_000, ctr: 0.02, cvr: 0.003, aov: 300_000 },
  { id: "c07", accountId: "tt-a", name: "TT | Conversion | Spark Ads UGC", objective: "Sales", status: "active", dailyBudget: 4_000_000, roasTarget: 3, cpaTarget: 140_000, cpm: 35_000, ctr: 0.011, cvr: 0.022, aov: 420_000 },
  { id: "c08", accountId: "tt-a", name: "TT | Traffic | Landing", objective: "Traffic", status: "active", dailyBudget: 1_500_000, roasTarget: null, cpaTarget: 200_000, cpm: 25_000, ctr: 0.009, cvr: 0.01, aov: 400_000 },
  { id: "c09", accountId: "tt-shop", name: "TTS | GMV Max | All products", objective: "GMV Max", status: "active", dailyBudget: 5_000_000, roasTarget: 5, cpaTarget: 90_000, cpm: 30_000, ctr: 0.015, cvr: 0.03, aov: 280_000 },
  { id: "c10", accountId: "tt-shop", name: "TTS | LIVE | Livestream tối", objective: "LIVE GMV", status: "active", dailyBudget: 3_000_000, roasTarget: 4, cpaTarget: 100_000, cpm: 40_000, ctr: 0.02, cvr: 0.025, aov: 300_000 },
  { id: "c11", accountId: "gg-a", name: "GG | Search | Brand keywords", objective: "Search", status: "active", dailyBudget: 1_200_000, roasTarget: 8, cpaTarget: 60_000, cpm: 90_000, ctr: 0.08, cvr: 0.08, aov: 500_000 },
  { id: "c12", accountId: "gg-a", name: "GG | Search | Generic", objective: "Search", status: "active", dailyBudget: 2_500_000, roasTarget: 3, cpaTarget: 180_000, cpm: 120_000, ctr: 0.04, cvr: 0.03, aov: 520_000 },
  { id: "c13", accountId: "gg-a", name: "GG | PMax | Feed", objective: "PMax", status: "active", dailyBudget: 3_500_000, roasTarget: 4, cpaTarget: 140_000, cpm: 30_000, ctr: 0.01, cvr: 0.03, aov: 480_000 },
  { id: "c14", accountId: "gg-a", name: "GG | YouTube | Remarketing", objective: "Video", status: "active", dailyBudget: 1_000_000, roasTarget: 2, cpaTarget: 250_000, cpm: 25_000, ctr: 0.005, cvr: 0.02, aov: 480_000 },
  { id: "c15", accountId: "sp-a", name: "SP | Tìm kiếm | Top SKU", objective: "Search Ads", status: "active", dailyBudget: 1_500_000, roasTarget: 6, cpaTarget: 70_000, cpm: 20_000, ctr: 0.03, cvr: 0.04, aov: 260_000 },
  { id: "c16", accountId: "sp-a", name: "SP | Khám phá | Discovery", objective: "Discovery Ads", status: "active", dailyBudget: 1_000_000, roasTarget: 4, cpaTarget: 90_000, cpm: 12_000, ctr: 0.015, cvr: 0.03, aov: 250_000 },
  { id: "c17", accountId: "zl-a", name: "ZL | Form | Lead OA", objective: "Lead", status: "active", dailyBudget: 700_000, roasTarget: null, cpaTarget: 60_000, cpm: 30_000, ctr: 0.012, cvr: 0.08, aov: 0 },
  { id: "c18", accountId: "zl-a", name: "ZL | Message | Tin nhắn OA", objective: "Messages", status: "active", dailyBudget: 500_000, roasTarget: null, cpaTarget: 40_000, cpm: 28_000, ctr: 0.014, cvr: 0.1, aov: 0 },
];

/** Kịch bản bất thường để demo cảnh báo */
const ANOMALY = {
  stoppedYesterday: "c07", // đang Active nhưng hôm qua 0 đồng
  roasDrop: "c02", // ROAS 3 ngày gần nhất tụt
  cpaSpike: "c12", // CPA tăng vọt
  overspend: "c09", // tiêu vượt ngân sách ngày
};

export function buildDemoDataset(today = todayVN()): Dataset {
  const r = rng(20261212);
  const days = 120;
  const start = addDays(today, -days);
  const campaigns: Campaign[] = camps.map((c) => ({
    id: c.id, accountId: c.accountId, name: c.name, objective: c.objective, status: c.status,
    dailyBudget: c.dailyBudget, roasTarget: c.roasTarget, cpaTarget: c.cpaTarget,
    platform: accounts.find((a) => a.id === c.accountId)!.platform, startDate: start,
  }));
  const rows: DailyRow[] = [];
  const yesterday = addDays(today, -1);
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    if (date >= today) break; // dữ liệu chốt đến hôm qua
    const dow = new Date(date + "T00:00:00Z").getUTCDay();
    const season = 1 + (dow === 5 || dow === 6 ? 0.12 : dow === 1 ? -0.06 : 0) + (date.endsWith("-12") || date.endsWith("-11") ? 0.35 : 0);
    const recent = i > days - 4;
    for (const c of camps) {
      if (c.status === "paused" && i > days - 20) continue;
      let pacing = 0.78 + r() * 0.3;
      if (c.id === ANOMALY.overspend && i > days - 12) pacing = 1.35 + r() * 0.15;
      if (c.id === ANOMALY.stoppedYesterday && date === yesterday) pacing = 0;
      const spend = Math.round(c.dailyBudget * pacing * (0.9 + 0.1 * season));
      if (spend === 0) {
        rows.push({ date, campaignId: c.id, spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 });
        continue;
      }
      const impressions = Math.round((spend / c.cpm) * 1000 * (0.9 + r() * 0.2));
      const clicks = Math.round(impressions * c.ctr * (0.85 + r() * 0.3));
      let cvr = c.cvr * (0.8 + r() * 0.4) * season;
      if (c.id === ANOMALY.roasDrop && recent) cvr *= 0.45;
      if (c.id === ANOMALY.cpaSpike && recent) cvr *= 0.5;
      const conversions = Math.round(clicks * cvr);
      const revenue = Math.round(conversions * c.aov * (0.9 + r() * 0.2));
      rows.push({ date, campaignId: c.id, spend, impressions, clicks, conversions, revenue });
    }
  }
  // Kế hoạch ngân sách theo tháng cho từng tài khoản
  const months = new Set<string>();
  for (let i = 0; i <= days + 31; i += 28) months.add(monthOf(addDays(start, i)));
  months.add(monthOf(addDays(today, 20)));
  const plans: BudgetPlan[] = [];
  for (const a of accounts) {
    const daily = camps.filter((c) => c.accountId === a.id).reduce((s, c) => s + c.dailyBudget, 0);
    for (const m of months) {
      const planned = Math.round((daily * 30 * (0.85 + r() * 0.2)) / 1e6) * 1e6;
      const roas = a.platform === "zalo" ? 0 : 3.5;
      plans.push({ accountId: a.id, month: m, planned, revenueTarget: Math.round(planned * roas) });
    }
  }
  return { generatedAt: new Date().toISOString(), today, source: "demo", accounts, campaigns, plans, rows };
}
