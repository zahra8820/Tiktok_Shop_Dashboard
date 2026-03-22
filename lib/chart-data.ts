import type { LiveStreamRow } from "@/lib/types/dashboard";

const MAX_LABEL = 16;

function truncateLabel(s: string, max = MAX_LABEL): string {
  const t = s.trim();
  if (t.length <= max) return t || "—";
  return `${t.slice(0, max - 1)}…`;
}

/** Rows keyed for Recharts (one point per live session). */
export function buildSessionChartPoints(rows: LiveStreamRow[]) {
  return rows.map((r, i) => ({
    name: truncateLabel(r.sessionLabel || `Session ${i + 1}`),
    fullName: r.sessionLabel || `Session ${i + 1}`,
    durationMin: r.durationMin,
    gmv: r.gmv,
    orders: r.orders,
    productImpression: r.productImpression,
    views: r.views,
    ctr: r.ctr,
    ttr: r.ttr,
    coRate: r.coRate,
    conversionRate: r.conversionRate,
    roi: r.roi,
    highestView: r.highestView,
    productClick: r.productClick,
    engagementRate: r.engagementRate,
    likes: r.likes,
    shares: r.shares,
    comments: r.comments,
  }));
}

export type SessionChartPoint = ReturnType<typeof buildSessionChartPoints>[number];
