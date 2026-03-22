"use client";

import { Lightbulb } from "lucide-react";

import type { TimeRangePreset } from "@/lib/time-filter";
import { timePresetLabel } from "@/lib/time-filter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const PRESETS: { id: TimeRangePreset; label: string }[] = [
  { id: "7d", label: "7 hari" },
  { id: "30d", label: "30 hari" },
  { id: "all", label: "Semua" },
];

export function SummaryInsightsSection({
  preset,
  onPresetChange,
  recommendations,
  undatedSkipped,
  uploadedLiveCount,
  filteredLiveCount,
  className,
}: {
  preset: TimeRangePreset;
  onPresetChange: (p: TimeRangePreset) => void;
  recommendations: string[];
  /** Sessions dropped from date filter because `date` is missing */
  undatedSkipped: number;
  uploadedLiveCount: number;
  filteredLiveCount: number;
  className?: string;
}) {
  const showFilterHint = preset !== "all" && uploadedLiveCount > 0 && undatedSkipped > 0;
  const rangeEmpty =
    uploadedLiveCount > 0 && filteredLiveCount === 0 && preset !== "all";

  return (
    <Card className={cn("rounded-2xl shadow-sm print:break-inside-avoid", className)}>
      <CardHeader className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600">
              <Lightbulb className="size-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base sm:text-lg">Summary &amp; Insights</CardTitle>
              <CardDescription className="mt-1">
                Filter rentang waktu untuk grafik dan ringkasan. Saat ini:{" "}
                <span className="font-medium text-zinc-700">{timePresetLabel(preset)}</span>.
              </CardDescription>
            </div>
          </div>
          <div
            className="flex flex-wrap gap-2 sm:justify-end print:hidden"
            role="group"
            aria-label="Rentang waktu"
          >
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={preset === p.id ? "default" : "outline"}
                className="min-w-[5.5rem]"
                onClick={() => onPresetChange(p.id)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 px-5 pb-5 pt-0 sm:px-6 sm:pb-6">
        {showFilterHint ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {undatedSkipped} session tanpa tanggal dilewati untuk filter {timePresetLabel(preset)}. Lengkapi kolom
            tanggal di Excel agar masuk periode ini.
          </p>
        ) : null}

        {uploadedLiveCount === 0 ? (
          <p className="text-sm text-zinc-500">Unggah data live session untuk melihat rekomendasi otomatis.</p>
        ) : rangeEmpty ? (
          <p className="text-sm text-zinc-700">
            Tidak ada session di rentang <span className="font-medium">{timePresetLabel(preset)}</span>. Pilih
            &quot;Semua&quot; atau perbaiki tanggal di file Excel.
          </p>
        ) : recommendations.length === 0 ? (
          <p className="text-sm font-medium text-zinc-800">
            Rata-rata metrik utama sudah memenuhi benchmark internal — fokus ke volume live dan konsistensi
            penawaran.
          </p>
        ) : (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Overview recommendation</h3>
            <ul className="space-y-3 text-sm leading-relaxed text-zinc-800">
              {recommendations.map((text, i) => (
                <li key={i} className="flex gap-2 border-l-2 border-zinc-900 pl-3">
                  <span className="font-semibold text-zinc-400">{i + 1}.</span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
