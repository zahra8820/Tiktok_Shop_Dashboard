import type { DatePreset, LiveStreamRow, SkuRow } from "@/lib/types/dashboard";

export function filterLiveByRange(
  rows: LiveStreamRow[],
  preset: DatePreset,
  customStart: string,
  customEnd: string
): LiveStreamRow[] {
  if (preset === "all") return rows;

  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  let start: Date;

  if (preset === "7d") {
    start = new Date(end);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (preset === "30d") {
    start = new Date(end);
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  } else {
    const s = customStart ? new Date(customStart) : null;
    const e = customEnd ? new Date(customEnd) : null;
    if (!s || !e || Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
      return rows;
    }
    start = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 0, 0, 0, 0);
    const endD = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 23, 59, 59, 999);
    return rows.filter((r) => {
      if (!r.date) return true;
      return r.date >= start && r.date <= endD;
    });
  }

  return rows.filter((r) => {
    if (!r.date) return true;
    return r.date >= start && r.date <= end;
  });
}

export function overviewFromLive(rows: LiveStreamRow[]) {
  const gmv = rows.reduce((a, r) => a + r.gmv, 0);
  const itemsSold = rows.reduce((a, r) => a + r.itemsSold, 0);
  const orders = rows.reduce((a, r) => a + r.orders, 0);
  const impressions = rows.reduce((a, r) => a + r.productImpression, 0);
  const clicks = rows.reduce((a, r) => a + r.productClick, 0);

  const weightedCtr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const avgCtrRow = rows.length > 0 ? rows.reduce((a, r) => a + r.ctr, 0) / rows.length : 0;
  const avgCtr = impressions > 0 && clicks > 0 ? weightedCtr : avgCtrRow;
  const avgTtr = rows.length > 0 ? rows.reduce((a, r) => a + r.ttr, 0) / rows.length : 0;

  const aovUsd = orders > 0 ? gmv / orders : 0;
  const coRatePct =
    rows.length > 0 ? rows.reduce((a, r) => a + r.coRate, 0) / rows.length : 0;

  return {
    gmv,
    itemsSold,
    ctr: avgCtr,
    ttr: avgTtr,
    orders,
    aovUsd,
    coRatePct,
  };
}

export function topN<T>(arr: T[], n: number, score: (t: T) => number, desc = true): T[] {
  const s = [...arr].sort((a, b) => (desc ? score(b) - score(a) : score(a) - score(b)));
  return s.slice(0, n);
}

/** High potential: strong reach (impressions) but GMV below median of non-zero rows. */
export function highPotentialStreams(rows: LiveStreamRow[], n: number): LiveStreamRow[] {
  if (rows.length === 0) return [];
  const gmvs = rows.map((r) => r.gmv).filter((g) => g > 0);
  const medianGmv =
    gmvs.length === 0
      ? 0
      : [...gmvs].sort((a, b) => a - b)[Math.floor(gmvs.length / 2)] ?? 0;
  const candidates = rows.filter((r) => r.productImpression > 0 && r.gmv <= medianGmv);
  const pool = candidates.length > 0 ? candidates : rows;
  return topN(pool, n, (r) => r.productImpression + r.views * 0.1, true);
}

export function topSkusBy(
  skus: SkuRow[],
  n: number,
  key: keyof Pick<SkuRow, "liveDirectGmv" | "liveProductSold" | "liveOrders">
): SkuRow[] {
  return topN(skus, n, (s) => s[key], true);
}

export function chartSeries(
  rows: LiveStreamRow[],
  pick: (r: LiveStreamRow, idx: number) => number,
  label: string
) {
  return rows.map((r, i) => ({
    name: r.date ? r.date.toLocaleDateString("id-ID", { month: "short", day: "numeric" }) : `#${i + 1}`,
    [label]: pick(r, i),
  }));
}
