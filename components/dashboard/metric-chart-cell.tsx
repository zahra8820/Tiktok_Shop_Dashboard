"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@/lib/utils";

import type { SessionChartPoint } from "@/lib/chart-data";

type MetricKey = keyof Omit<SessionChartPoint, "name" | "fullName">;

const TOOLTIP_STYLE = {
  backgroundColor: "white",
  border: "1px solid rgb(228 228 231)",
  borderRadius: "0.75rem",
  fontSize: 12,
  boxShadow: "0 1px 2px rgb(0 0 0 / 0.05)",
};

function formatTooltipValue(key: MetricKey, v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (key === "ctr" || key === "coRate" || key === "conversionRate" || key === "engagementRate" || key === "ttr") {
    return `${v.toFixed(1)}%`;
  }
  if (key === "gmv" || key === "roi") {
    return v.toLocaleString("id-ID", { maximumFractionDigits: 0 });
  }
  return v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

export function MetricChartCell({
  data,
  dataKey,
  label,
  variant,
  className,
}: {
  data: SessionChartPoint[];
  dataKey: MetricKey;
  label: string;
  variant: "bar" | "line";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[180px] flex-col rounded-xl border border-zinc-100 bg-white p-3 shadow-sm sm:min-h-[200px]",
        className
      )}
    >
      <p className="mb-2 truncate text-xs font-medium text-zinc-600">{label}</p>
      <div className="min-h-0 flex-1 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minHeight={140}>
          {variant === "bar" ? (
            <BarChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
              <XAxis dataKey="name" tick={false} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 10, fill: "#71717a" }}
                tickLine={false}
                axisLine={false}
                width={36}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value) => [
                  formatTooltipValue(dataKey, Number(value ?? 0)),
                  label,
                ]}
                labelFormatter={(_, payload) => {
                  const p = payload?.[0]?.payload as SessionChartPoint | undefined;
                  return p?.fullName ?? "";
                }}
              />
              <Bar dataKey={dataKey} fill="#18181b" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          ) : (
            <LineChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
              <XAxis dataKey="name" tick={false} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 10, fill: "#71717a" }}
                tickLine={false}
                axisLine={false}
                width={36}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value) => [
                  formatTooltipValue(dataKey, Number(value ?? 0)),
                  label,
                ]}
                labelFormatter={(_, payload) => {
                  const p = payload?.[0]?.payload as SessionChartPoint | undefined;
                  return p?.fullName ?? "";
                }}
              />
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke="#3f3f46"
                strokeWidth={2}
                dot={{ r: 2, fill: "#3f3f46" }}
                activeDot={{ r: 3 }}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
