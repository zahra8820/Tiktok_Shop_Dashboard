"use client";

import { BarChart3 } from "lucide-react";

import type { SessionChartPoint } from "@/lib/chart-data";
import type { SkuRow } from "@/lib/types/dashboard";
import { formatRp, formatCount } from "@/lib/dashboard-format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { MetricChartCell } from "./metric-chart-cell";

const GRID_METRICS: {
  dataKey: keyof Omit<SessionChartPoint, "name" | "fullName">;
  label: string;
  variant: "bar" | "line";
}[] = [
  { dataKey: "durationMin", label: "Duration (min)", variant: "bar" },
  { dataKey: "gmv", label: "GMV", variant: "bar" },
  { dataKey: "orders", label: "Orders", variant: "bar" },
  { dataKey: "productImpression", label: "Product impression", variant: "bar" },
  { dataKey: "views", label: "Views", variant: "line" },
  { dataKey: "ctr", label: "CTR", variant: "line" },
  { dataKey: "ttr", label: "TTR", variant: "line" },
  { dataKey: "coRate", label: "CO rate", variant: "line" },
  { dataKey: "conversionRate", label: "Conversion rate", variant: "line" },
  { dataKey: "roi", label: "ROI", variant: "bar" },
  { dataKey: "highestView", label: "Highest view", variant: "bar" },
  { dataKey: "productClick", label: "Product clicks", variant: "bar" },
  { dataKey: "engagementRate", label: "Engagement rate", variant: "line" },
  { dataKey: "likes", label: "Likes", variant: "bar" },
  { dataKey: "shares", label: "Shares", variant: "bar" },
  { dataKey: "comments", label: "Comments", variant: "bar" },
];

function topSkuByGmv(rows: SkuRow[], limit: number): SkuRow[] {
  return [...rows].sort((a, b) => b.liveDirectGmv - a.liveDirectGmv).slice(0, limit);
}

function SkuTableBlock({ topSku }: { topSku: SkuRow[] }) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-zinc-900">Top 5 product SKU</h3>
      <p className="mb-4 text-xs text-zinc-500">
        Ranked by Live Direct GMV. Items Sold uses live product sold from your SKU sheet.
      </p>
      {topSku.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-4 py-8 text-center text-sm text-zinc-500">
          No SKU sheet detected. Add a sheet with product name and Live Direct GMV columns, or include SKU data
          in the same workbook.
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">#</TableHead>
              <TableHead>Product / SKU</TableHead>
              <TableHead className="text-right">Live Direct GMV</TableHead>
              <TableHead className="text-right">Items sold</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topSku.map((row, i) => (
              <TableRow key={row.id}>
                <TableCell className="text-zinc-500">{i + 1}</TableCell>
                <TableCell className="max-w-[200px] truncate font-medium">{row.productName}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRp(row.liveDirectGmv)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCount(row.liveProductSold)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

export function GmvEngagementSection({
  chartData,
  skuRows,
  totalLiveRowsUploaded,
  timeRangeDescription,
  className,
}: {
  chartData: SessionChartPoint[];
  skuRows: SkuRow[];
  /** Total live rows after upload (before time filter) — used to detect empty range vs no upload. */
  totalLiveRowsUploaded: number;
  timeRangeDescription?: string;
  className?: string;
}) {
  const hasSessions = chartData.length > 0;
  const isRangeEmpty = !hasSessions && totalLiveRowsUploaded > 0;
  const isNoUpload = totalLiveRowsUploaded === 0;
  const topSku = topSkuByGmv(skuRows, 5);

  return (
    <Card className={cn("rounded-2xl shadow-sm print:break-inside-avoid", className)}>
      <CardHeader className="p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600">
            <BarChart3 className="size-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base sm:text-lg">GMV &amp; Engagement Charts</CardTitle>
            <CardDescription className="mt-1">
              Session-level metrics from your uploaded workbook
              {timeRangeDescription ? (
                <>
                  {" "}
                  · <span className="text-zinc-600">{timeRangeDescription}</span>
                </>
              ) : null}
              .
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-8 px-5 pb-5 pt-0 sm:px-6 sm:pb-6">
        {isNoUpload ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-zinc-200 bg-gradient-to-b from-zinc-50 to-white px-6 py-12 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500">
              <BarChart3 className="size-7" aria-hidden />
            </div>
            <div className="max-w-sm space-y-1">
              <p className="text-sm font-medium text-zinc-900">No session data yet</p>
              <p className="text-sm leading-relaxed text-zinc-500">
                Upload an Excel file using <span className="font-medium text-zinc-700">Upload Excel Data</span>{" "}
                in the header. We&apos;ll chart GMV, engagement, and SKU performance from your sheets.
              </p>
            </div>
          </div>
        ) : isRangeEmpty ? (
          <div className="space-y-8">
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-amber-200 bg-amber-50/50 px-6 py-10 text-center">
              <BarChart3 className="size-8 text-amber-700/80" aria-hidden />
              <p className="text-sm font-medium text-zinc-900">Tidak ada session di rentang waktu ini</p>
              <p className="max-w-md text-sm text-zinc-600">
                Ubah filter di <span className="font-medium">Summary &amp; Insights</span> ke &quot;Semua&quot; atau
                pastikan kolom tanggal di Excel mengisi periode yang dipilih.
              </p>
            </div>
            <SkuTableBlock topSku={topSku} />
          </div>
        ) : hasSessions ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {GRID_METRICS.map((m) => (
                <MetricChartCell
                  key={m.dataKey}
                  data={chartData}
                  dataKey={m.dataKey}
                  label={m.label}
                  variant={m.variant}
                />
              ))}
            </div>

            <SkuTableBlock topSku={topSku} />
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
