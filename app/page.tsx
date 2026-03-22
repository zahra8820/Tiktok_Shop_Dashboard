"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { Clock, Download, MousePointerClick, ShoppingBag, TrendingUp, Upload } from "lucide-react";

import {
  aggregateBenchmarkStats,
  buildOverviewRecommendationsFromAggregates,
  detectGmvScale,
} from "@/lib/benchmark-insights";
import { buildSessionChartPoints } from "@/lib/chart-data";
import { aggregateLiveOverview, formatCount, formatPercent, formatRp } from "@/lib/dashboard-format";
import { parseDashboardWorkbook } from "@/lib/parse-excel";
import type { LiveStreamRow, SkuRow } from "@/lib/types/dashboard";
import { filterLiveRowsByTimePreset, timePresetLabel, type TimeRangePreset } from "@/lib/time-filter";
import { GmvEngagementSection } from "@/components/dashboard/gmv-engagement-section";
import { LiveSessionComparison } from "@/components/dashboard/live-session-comparison";
import { SummaryInsightsSection } from "@/components/dashboard/summary-insights-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type SummaryMetric = {
  label: string;
  value: string;
  sub: string;
  icon: typeof TrendingUp;
};

function SummaryCard({ label, value, sub, icon: Icon }: SummaryMetric) {
  return (
    <Card className="flex h-44 flex-col justify-between rounded-2xl shadow-sm print:break-inside-avoid">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 p-5 pb-2">
        <CardTitle className="text-sm font-medium text-zinc-500">{label}</CardTitle>
        <Icon className="size-4 shrink-0 text-zinc-400" aria-hidden />
      </CardHeader>
      <CardContent className="p-5 pt-0">
        <p className="text-2xl font-semibold tracking-tight text-zinc-900">{value}</p>
        <CardDescription className="mt-1 text-xs">{sub}</CardDescription>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const [liveRows, setLiveRows] = useState<LiveStreamRow[]>([]);
  const [skuRows, setSkuRows] = useState<SkuRow[]>([]);
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [timePreset, setTimePreset] = useState<TimeRangePreset>("all");

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Live-SKU-Dashboard-${new Date().toISOString().slice(0, 10)}`,
    pageStyle: `@page { size: A4; margin: 10mm; }`,
    onBeforePrint: () => new Promise((resolve) => setTimeout(resolve, 450)),
  });

  const hasData = liveRows.length > 0 || skuRows.length > 0;

  const filteredLiveRows = useMemo(
    () => filterLiveRowsByTimePreset(liveRows, timePreset),
    [liveRows, timePreset]
  );

  const undatedLiveCount = useMemo(
    () => liveRows.filter((r) => !r.date).length,
    [liveRows]
  );

  const overview = useMemo(() => aggregateLiveOverview(filteredLiveRows), [filteredLiveRows]);

  const benchmarkStats = useMemo(() => aggregateBenchmarkStats(filteredLiveRows), [filteredLiveRows]);

  const recommendations = useMemo(
    () => buildOverviewRecommendationsFromAggregates(benchmarkStats),
    [benchmarkStats]
  );

  const sessionTableScale = useMemo(
    () => (liveRows.length > 0 ? detectGmvScale(liveRows) : benchmarkStats.scale),
    [liveRows, benchmarkStats.scale]
  );

  const overviewMetrics: SummaryMetric[] = useMemo(() => {
    if (!hasData) {
      return [
        {
          label: "GMV",
          value: "—",
          sub: "Upload Excel to load",
          icon: TrendingUp,
        },
        {
          label: "Items Sold",
          value: "—",
          sub: "Upload Excel to load",
          icon: ShoppingBag,
        },
        {
          label: "CTR",
          value: "—",
          sub: "Upload Excel to load",
          icon: MousePointerClick,
        },
        {
          label: "TTR",
          value: "—",
          sub: "Upload Excel to load",
          icon: Clock,
        },
      ];
    }
    const rangeNote =
      timePreset === "all" ? "Filtered range: all" : `Filtered: ${timePresetLabel(timePreset)}`;
    return [
      {
        label: "GMV",
        value: formatRp(overview.totalGmv),
        sub:
          overview.sessionCount > 0
            ? `${overview.sessionCount} session${overview.sessionCount === 1 ? "" : "s"} · ${rangeNote}`
            : rangeNote,
        icon: TrendingUp,
      },
      {
        label: "Items Sold",
        value: formatCount(overview.totalItemsSold),
        sub: "Sum across filtered sessions",
        icon: ShoppingBag,
      },
      {
        label: "CTR",
        value: formatPercent(overview.avgCtr),
        sub: "Average per filtered session",
        icon: MousePointerClick,
      },
      {
        label: "TTR",
        value: formatPercent(overview.avgTtr),
        sub: "Average per filtered session",
        icon: Clock,
      },
    ];
  }, [hasData, overview, timePreset]);

  const chartData = useMemo(() => buildSessionChartPoints(filteredLiveRows), [filteredLiveRows]);

  const triggerFileDialog = useCallback(() => {
    setParseError(null);
    fileInputRef.current?.click();
  }, []);

  const onFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setParseError(null);
    try {
      const buffer = await file.arrayBuffer();
      const { liveRows: nextLive, skuRows: nextSku } = await parseDashboardWorkbook(buffer);
      setLiveRows(nextLive);
      setSkuRows(nextSku);
      setFileLabel(file.name);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Could not read that Excel file.");
      setLiveRows([]);
      setSkuRows([]);
      setFileLabel(null);
    }
  }, []);

  return (
    <div className="min-h-full bg-zinc-50">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        onChange={onFileChange}
      />

      <div ref={printRef} className={cn("dashboard-print-root min-h-full bg-zinc-50 print:bg-white")}>
        <header className="sticky top-0 z-10 border-b border-zinc-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 print:static print:break-inside-avoid">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-zinc-900 sm:text-xl">
                Live Streaming &amp; SKU Performance
              </h1>
              <p className="mt-0.5 text-sm text-zinc-500">
                Dashboard overview
                {fileLabel ? (
                  <>
                    {" "}
                    · <span className="text-zinc-700">{fileLabel}</span>
                  </>
                ) : null}
              </p>
              {parseError ? (
                <p className="mt-2 text-sm text-red-600 print:hidden" role="alert">
                  {parseError}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end print:hidden">
              <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={triggerFileDialog}>
                <Upload className="size-4" aria-hidden />
                Upload Excel Data
              </Button>
              <Button type="button" className="w-full sm:w-auto" onClick={() => handlePrint()}>
                <Download className="size-4" aria-hidden />
                Download PDF
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {!hasData ? (
            <div className="mb-8 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600 shadow-sm sm:mb-10 print:hidden">
              <p>
                <span className="font-medium text-zinc-800">Get started:</span> use{" "}
                <span className="font-medium text-zinc-800">Upload Excel Data</span> to load session and SKU
                sheets. Charts and the overview summary will update automatically.
              </p>
            </div>
          ) : null}

          <SummaryInsightsSection
            className="mb-8 sm:mb-10"
            preset={timePreset}
            onPresetChange={setTimePreset}
            recommendations={recommendations}
            undatedSkipped={undatedLiveCount}
            uploadedLiveCount={liveRows.length}
            filteredLiveCount={filteredLiveRows.length}
          />

          <section aria-labelledby="overview-heading" className="mb-8 sm:mb-10">
            <h2 id="overview-heading" className="mb-4 text-sm font-semibold uppercase tracking-wider text-zinc-500">
              Overview
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {overviewMetrics.map((m) => (
                <SummaryCard key={m.label} {...m} />
              ))}
            </div>
          </section>

          <div className="flex flex-col gap-6 sm:gap-8">
            <GmvEngagementSection
              chartData={chartData}
              skuRows={skuRows}
              totalLiveRowsUploaded={liveRows.length}
              timeRangeDescription={timePreset === "all" ? undefined : timePresetLabel(timePreset)}
            />
            <LiveSessionComparison rows={filteredLiveRows} scale={sessionTableScale} />
          </div>
        </main>
      </div>
    </div>
  );
}
