export type Platform = "meta" | "tiktok" | "google" | "shopee" | "zalo";

export interface Account {
  id: string;
  platform: Platform;
  name: string;
  currency: "VND";
  status: "active" | "limited" | "disabled";
  billing: "prepaid" | "postpaid";
  /** Prepaid: số dư còn lại. Postpaid: hạn mức chưa dùng (null nếu không theo dõi) */
  balance: number | null;
  /** Giới hạn chi tiêu tài khoản (account spending limit), null nếu không đặt */
  spendCap: number | null;
  spentAgainstCap: number;
  owner: string;
  paymentMethod: string;
  note?: string;
}

export interface Campaign {
  id: string;
  accountId: string;
  platform: Platform;
  name: string;
  objective: string;
  status: "active" | "paused" | "ended";
  dailyBudget: number;
  roasTarget: number | null;
  cpaTarget: number | null;
  startDate: string;
}

export interface BudgetPlan {
  accountId: string;
  month: string; // YYYY-MM
  planned: number;
  revenueTarget: number;
}

export interface DailyRow {
  date: string; // YYYY-MM-DD
  campaignId: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
}

export interface Dataset {
  generatedAt: string;
  today: string;
  source: "demo" | "import" | "mixed";
  accounts: Account[];
  campaigns: Campaign[];
  plans: BudgetPlan[];
  rows: DailyRow[];
}

export const PLATFORMS: { id: Platform; label: string }[] = [
  { id: "meta", label: "Meta (FB/IG)" },
  { id: "tiktok", label: "TikTok" },
  { id: "google", label: "Google" },
  { id: "shopee", label: "Shopee" },
  { id: "zalo", label: "Zalo" },
];

export const platformLabel = (p: Platform) =>
  PLATFORMS.find((x) => x.id === p)?.label ?? p;
