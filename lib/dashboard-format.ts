import type { LiveStreamRow } from "@/lib/types/dashboard";

export function formatRp(value: number): string {
  if (!Number.isFinite(value) || value === 0) return "Rp 0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `Rp ${(value / 1_000).toFixed(1)}K`;
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return Math.round(value).toLocaleString("id-ID");
}

export function formatPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "0%";
  return `${value.toFixed(digits)}%`;
}

export function aggregateLiveOverview(rows: LiveStreamRow[]) {
  if (rows.length === 0) {
    return {
      totalGmv: 0,
      totalItemsSold: 0,
      avgCtr: 0,
      avgTtr: 0,
      sessionCount: 0,
    };
  }
  const totalGmv = rows.reduce((a, r) => a + r.gmv, 0);
  const totalItemsSold = rows.reduce((a, r) => a + r.itemsSold, 0);
  const avgCtr = rows.reduce((a, r) => a + r.ctr, 0) / rows.length;
  const avgTtr = rows.reduce((a, r) => a + r.ttr, 0) / rows.length;
  return {
    totalGmv,
    totalItemsSold,
    avgCtr,
    avgTtr,
    sessionCount: rows.length,
  };
}
