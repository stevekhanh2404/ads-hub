import { channelLabel, COST_ROWS, groupBy, metricLabel, ratio, sum, unitCost, type Fact } from "./kpi";
import { fmtCost, fmtDelta, fmtPct, fmtVND } from "./format";

export interface Insight { tone: "good" | "warn" | "info"; head: string; body: string }

/** Nhận xét sinh thẳng từ hai kỳ đang so. Không có câu nào viết tay kèm số cố định. */
export function buildInsights(A: Fact[], B: Fact[], labelA: string, labelB: string, na: number, nb: number): Insight[] {
  if (!A.length) return [];
  const out: Insight[] = [];
  const a = sum(A), b = sum(B);
  // hai kỳ dài khác nhau thì so bình quân tháng
  const k = nb ? nb / na : 1, per = na !== nb ? " (bình quân tháng)" : "";
  if (b.spend) {
    const grew = (a.spend * k) / b.spend - 1;
    out.push({ tone: "info", head: `Chi ${labelA} ${grew >= 0 ? "tăng" : "giảm"} ${fmtPct(Math.abs(grew))}${per}`, body: `${labelB} ${fmtVND(b.spend / nb * (per ? 1 : nb), true)} → ${fmtVND(a.spend / na * (per ? 1 : na), true)}. Giải ngân ${fmtPct(ratio(a.spend, a.budget))} ngân sách, ${a.hit}/${a.items} hạng mục đạt KPI (kỳ so sánh ${b.hit}/${b.items}).` });
    const costs = COST_ROWS.map((r) => ({ r, x: unitCost(A, r.channel, r.metric), y: unitCost(B, r.channel, r.metric) }))
      .filter(({ x, y }) => x.spend > a.spend * 0.02 && y.spend > b.spend * 0.02 && Number.isFinite(x.cost) && Number.isFinite(y.cost))
      .map((o) => ({ ...o, d: o.x.cost / o.y.cost - 1 })).sort((p, q) => p.d - q.d);
    const nm = (o: (typeof costs)[number]) => `${channelLabel[o.r.channel]} · ${metricLabel[o.r.metric]}`;
    const best = costs[0], worst = costs.at(-1);
    if (best && best.d < -0.02) out.push({ tone: "good", head: `${nm(best)} rẻ hơn ${fmtPct(-best.d)}`, body: `${fmtCost(best.y.cost)} → ${fmtCost(best.x.cost)}, trong khi kết quả ${fmtDelta((best.x.actual * k) / best.y.actual - 1)}.` });
    if (worst && worst.d > 0.02) out.push({ tone: "warn", head: `${nm(worst)} đắt lên ${fmtPct(worst.d)}`, body: `${fmtCost(worst.y.cost)} → ${fmtCost(worst.x.cost)}, kết quả ${fmtDelta((worst.x.actual * k) / worst.y.actual - 1)}, chi ${fmtDelta((worst.x.spend * k) / worst.y.spend - 1)}.` });
    const pa = groupBy(A, (f) => f.platform), pb = groupBy(B, (f) => f.platform);
    const mix = [...pa].map(([p, s]) => ({ p, now: s.spend / a.spend, was: (pb.get(p)?.spend ?? 0) / b.spend })).sort((x, y) => Math.abs(y.now - y.was) - Math.abs(x.now - x.was));
    if (mix.length > 1) { const m = mix[0]; out.push({ tone: "info", head: `Tỷ trọng ${m.p} đổi mạnh nhất`, body: `${fmtPct(m.was)} → ${fmtPct(m.now)} tổng chi. ${mix.slice(1, 3).map((x) => `${x.p} ${fmtPct(x.was)} → ${fmtPct(x.now)}`).join(", ")}.` }); }
  }
  const br = [...groupBy(A, (f) => f.brand)].map(([n, s]) => ({ n, s, r: ratio(s.hit, s.items) })).filter((x) => x.s.items >= 2).sort((x, y) => x.r - y.r);
  if (br.length > 2 && br[0].r < 1) {
    const low = br.filter((x) => x.r === br[0].r && x.s.items === br[0].s.items).map((x) => x.n), top = br.at(-1)!;
    out.push({ tone: "warn", head: `${low.slice(0, 3).join(", ")} hụt KPI nhiều nhất`, body: `${low.length > 1 ? "Mỗi nhãn chỉ" : "Chỉ"} ${br[0].s.hit}/${br[0].s.items} hạng mục đạt (${fmtPct(br[0].r, 0)}). Đều nhất là ${top.n} với ${fmtPct(top.r, 0)}.` });
  }
  return out;
}
