import type { LiveStreamRow } from "@/lib/types/dashboard";

export type TimeRangePreset = "7d" | "30d" | "all";

/** Sessions in [start, end] by local calendar date. Rows without `date` are excluded unless preset is `all`. */
export function filterLiveRowsByTimePreset(rows: LiveStreamRow[], preset: TimeRangePreset): LiveStreamRow[] {
  if (preset === "all") return rows;

  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const start = new Date(end);
  const days = preset === "7d" ? 7 : 30;
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  return rows.filter((r) => {
    if (!r.date) return false;
    const t = r.date.getTime();
    return t >= start.getTime() && t <= end.getTime();
  });
}

export function timePresetLabel(preset: TimeRangePreset): string {
  if (preset === "7d") return "7 hari terakhir";
  if (preset === "30d") return "30 hari terakhir";
  return "Semua data";
}
