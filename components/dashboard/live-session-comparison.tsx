"use client";

import { Radio } from "lucide-react";

import type { LiveStreamRow } from "@/lib/types/dashboard";
import type { CurrencyScale } from "@/lib/benchmark-insights";
import { buildSessionOverviewRecommendation } from "@/lib/benchmark-insights";
import { formatPercent, formatRp } from "@/lib/dashboard-format";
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

function pickTopBottom(rows: LiveStreamRow[], n: number) {
  if (rows.length === 0) return { top: [] as LiveStreamRow[], bottom: [] as LiveStreamRow[] };
  const sorted = [...rows].sort((a, b) => b.gmv - a.gmv);
  const top = sorted.slice(0, n);
  const bottom = [...sorted].reverse().slice(0, n);
  return { top, bottom };
}

function SessionTable({
  title,
  rows,
  scale,
  tone,
}: {
  title: string;
  rows: LiveStreamRow[];
  scale: CurrencyScale;
  tone: "up" | "down";
}) {
  const border =
    tone === "up" ? "border-emerald-200/80 bg-emerald-50/40" : "border-rose-200/80 bg-rose-50/40";

  return (
    <div className={cn("min-w-0 rounded-xl border", border)}>
      <p className="border-b border-zinc-200/80 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-700">
        {title}
      </p>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="min-w-[120px]">Session</TableHead>
              <TableHead className="text-right whitespace-nowrap">GMV</TableHead>
              <TableHead className="text-right whitespace-nowrap">Durasi (min)</TableHead>
              <TableHead className="text-right whitespace-nowrap">CTR</TableHead>
              <TableHead className="text-right whitespace-nowrap">CO rate</TableHead>
              <TableHead className="min-w-[220px]">Overview recommendation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="max-w-[140px] truncate font-medium" title={row.sessionLabel}>
                  {row.sessionLabel}
                </TableCell>
                <TableCell className="text-right tabular-nums whitespace-nowrap">{formatRp(row.gmv)}</TableCell>
                <TableCell className="text-right tabular-nums whitespace-nowrap">
                  {row.durationMin.toLocaleString("id-ID", { maximumFractionDigits: 1 })}
                </TableCell>
                <TableCell className="text-right tabular-nums whitespace-nowrap">
                  {formatPercent(row.ctr)}
                </TableCell>
                <TableCell className="text-right tabular-nums whitespace-nowrap">
                  {formatPercent(row.coRate)}
                </TableCell>
                <TableCell className="max-w-[320px] text-xs leading-snug text-zinc-700">
                  {buildSessionOverviewRecommendation(row, scale)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function LiveSessionComparison({
  rows,
  scale,
  className,
}: {
  rows: LiveStreamRow[];
  scale: CurrencyScale;
  className?: string;
}) {
  const { top, bottom } = pickTopBottom(rows, 3);

  return (
    <Card className={cn("rounded-2xl shadow-sm print:break-inside-avoid", className)}>
      <CardHeader className="p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600">
            <Radio className="size-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base sm:text-lg">Live Time Session Analysis</CardTitle>
            <CardDescription className="mt-1">
              Perbandingan horizontal: 3 session terbaik vs 3 terendah berdasarkan GMV (sesuai filter waktu).
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-5 pb-5 pt-0 sm:px-6 sm:pb-6">
        {rows.length === 0 ? (
          <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-4 text-center text-sm text-zinc-500">
            Tidak ada session dalam rentang ini. Ubah filter waktu atau unggah data dengan tanggal session.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SessionTable title="Top 3 performing" rows={top} scale={scale} tone="up" />
            <SessionTable title="Bottom 3 performing" rows={bottom} scale={scale} tone="down" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
