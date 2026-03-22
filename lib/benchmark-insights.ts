import type { LiveStreamRow } from "@/lib/types/dashboard";

import { aggregateLiveOverview } from "@/lib/dashboard-format";

/** Hardcoded benchmark thresholds (percent points for rates). */
export const BENCHMARK_TTR_PCT = 3.86;
export const BENCHMARK_CTR_PCT = 21.94;
export const BENCHMARK_CO_RATE_PCT = 3.63;
/** AOV in USD when GMV scale looks like small-ticket USD. */
export const BENCHMARK_AOV_USD = 5.3;
/** ~ $5.3 USD at assumed IDR/USD for Rupiah-denominated sheets. */
export const BENCHMARK_AOV_IDR = Math.round(BENCHMARK_AOV_USD * 16_000);

const HARD_CLOSE =
  " Ini bukan waktu buat main aman — kompetitor tidak nunggu. Eksekusi besok live, bukan minggu depan.";

function msgTtr() {
  return (
    "Visual & hook awal live kurang menarik." +
    " Kunci layar dalam 2 detik pertama atau penonton scroll pergi — upgrade angle kamera, energi host, dan teaser produk di menit awal." +
    HARD_CLOSE
  );
}

function msgCtr() {
  return (
    "Product positioning kurang kuat." +
    " Taruh hero SKU di depan, demo cepat, harga & manfaat harus kebaca tanpa mikir — paksa klik keranjang dengan proof sosial live." +
    HARD_CLOSE
  );
}

function msgCo() {
  return (
    "Offer / urgency kurang kuat." +
    " Kasih deadline, bundle hemat, atau bonus eksklusif live saja — tanpa tekanan beli, audience cuma nonton gratisan." +
    HARD_CLOSE
  );
}

function msgAov() {
  return (
    "Bundling atau upselling belum optimal." +
    " Naikkan nilai per order: paket 2+1, add-on wajib, atau tier harga — jangan puas satu item kalau margin bisa dobel." +
    HARD_CLOSE
  );
}

export type CurrencyScale = "idr" | "usd";

export function detectGmvScale(rows: LiveStreamRow[]): CurrencyScale {
  if (rows.length === 0) return "idr";
  const sorted = [...rows].sort((a, b) => a.gmv - b.gmv);
  const mid = sorted[Math.floor(sorted.length / 2)]?.gmv ?? 0;
  return mid >= 5_000 ? "idr" : "usd";
}

export type BenchmarkStats = ReturnType<typeof aggregateBenchmarkStats>;

export function aggregateBenchmarkStats(rows: LiveStreamRow[]) {
  const base = aggregateLiveOverview(rows);
  const totalOrders = rows.reduce((a, r) => a + r.orders, 0);
  const aov = totalOrders > 0 ? base.totalGmv / totalOrders : 0;
  const avgCoRate = rows.length ? rows.reduce((a, r) => a + r.coRate, 0) / rows.length : 0;
  const scale = detectGmvScale(rows);
  return {
    ...base,
    totalOrders,
    aov,
    avgCoRate,
    scale,
  };
}

/**
 * Indonesian “overview” recommendations from portfolio averages vs benchmarks.
 * Tone: direct, high-pressure sales leadership.
 */
export function buildOverviewRecommendationsFromAggregates(stats: BenchmarkStats): string[] {
  if (stats.sessionCount === 0) return [];

  const lines: string[] = [];

  if (stats.avgTtr < BENCHMARK_TTR_PCT) lines.push(msgTtr());
  if (stats.avgCtr < BENCHMARK_CTR_PCT) lines.push(msgCtr());
  if (stats.avgCoRate < BENCHMARK_CO_RATE_PCT) lines.push(msgCo());

  if (stats.totalOrders > 0) {
    const threshold = stats.scale === "idr" ? BENCHMARK_AOV_IDR : BENCHMARK_AOV_USD;
    if (stats.aov < threshold) lines.push(msgAov());
  }

  return lines;
}

/** Short bullets for a single session (same benchmarks, session-level values). */
export function buildSessionOverviewRecommendation(row: LiveStreamRow, scale: CurrencyScale): string {
  const parts: string[] = [];

  if (row.ttr < BENCHMARK_TTR_PCT) parts.push("Hook/visual awal lemah — perketat opening.");
  if (row.ctr < BENCHMARK_CTR_PCT) parts.push("CTR rendah — tata ulang penempatan & demo produk.");
  if (row.coRate < BENCHMARK_CO_RATE_PCT) parts.push("CO rate lemah — tekan offer & urgency.");
  if (row.orders > 0) {
    const aov = row.gmv / row.orders;
    const threshold = scale === "idr" ? BENCHMARK_AOV_IDR : BENCHMARK_AOV_USD;
    if (aov < threshold) parts.push("AOV rendah — paketkan & upsell agresif.");
  }

  if (parts.length === 0) {
    return "Metrik sesi di atas benchmark — pertahankan ritme closing & scale creative.";
  }

  return parts.join(" ");
}
