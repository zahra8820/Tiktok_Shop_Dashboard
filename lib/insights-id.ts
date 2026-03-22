/** Industry benchmarks — logic is hardcoded per product brief. */
const BENCHMARK = {
  ttrPct: 3.86,
  ctrPct: 21.94,
  coRatePct: 3.63,
  aovUsd: 5.3,
} as const;

export type InsightInput = {
  ttrPct: number;
  ctrPct: number;
  coRatePct: number;
  aovUsd: number;
};

/**
 * Generates Indonesian insight lines from benchmarks.
 * Tone: professional, straightforward, short hard-selling captions.
 */
export function generateIndonesianInsights(metrics: InsightInput): string[] {
  const out: string[] = [];

  if (metrics.ttrPct < BENCHMARK.ttrPct) {
    out.push("Visual & hook awal live kurang menarik.");
  }
  if (metrics.ctrPct < BENCHMARK.ctrPct) {
    out.push("Product positioning kurang kuat.");
  }
  if (metrics.coRatePct < BENCHMARK.coRatePct) {
    out.push("Offer / urgency kurang kuat.");
  }
  if (metrics.aovUsd < BENCHMARK.aovUsd) {
    out.push("Bundling atau upselling belum optimal.");
  }

  if (out.length === 0) {
    out.push(
      "Performa melewati benchmark utama — pertahankan ritme live, SKU hero, dan CTA yang konsisten."
    );
  }

  return out;
}

export function formatBenchmarkSummary(): string {
  return `Benchmark: TTR ${BENCHMARK.ttrPct}%, CTR ${BENCHMARK.ctrPct}%, CO Rate ${BENCHMARK.coRatePct}%, AOV $${BENCHMARK.aovUsd}.`;
}
