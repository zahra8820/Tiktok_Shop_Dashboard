"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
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
import {
  BarChart3,
  Download,
  LineChart as LineChartIcon,
  Loader2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  chartSeries,
  filterLiveByRange,
  highPotentialStreams,
  overviewFromLive,
  topN,
  topSkusBy,
} from "@/lib/aggregates";
import { formatBenchmarkSummary, generateIndonesianInsights } from "@/lib/insights-id";
import { parseLiveWorkbook, parseSkuWorkbook } from "@/lib/parse-excel";
import type { DatePreset, LiveStreamRow, SkuRow } from "@/lib/types/dashboard";

const fmtMoney = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "USD", maximumFractionDigits: 1 }).format(
    n || 0
  );
const fmtNum = (n: number, d = 1) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: d }).format(n || 0);
const fmtPct = (n: number) => `${fmtNum(n, 2)}%`;

type ChartDef = {
  label: string;
  dataKey: string;
  pick: (r: LiveStreamRow, i: number) => number;
  line: boolean;
};

function MiniChart({
  data,
  dataKey,
  line,
}: {
  data: Record<string, string | number>[];
  dataKey: string;
  line: boolean;
}) {
  if (data.length === 0) {
    return <div className="flex h-[88px] items-center justify-center text-xs text-zinc-400">No data</div>;
  }
  return (
    <div className="h-[88px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
      {line ? (
        <LineChart data={data} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis dataKey="name" hide tick={{ fontSize: 10 }} />
          <YAxis hide width={24} tick={{ fontSize: 10 }} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e4e4e7" }}
            labelStyle={{ color: "#52525b" }}
          />
          <Line type="monotone" dataKey={dataKey} stroke="#18181b" strokeWidth={2} dot={false} />
        </LineChart>
      ) : (
        <BarChart data={data} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis dataKey="name" hide />
          <YAxis hide width={24} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e4e4e7" }}
            labelStyle={{ color: "#52525b" }}
          />
          <Bar dataKey={dataKey} fill="#52525b" radius={[4, 4, 0, 0]} />
        </BarChart>
      )}
      </ResponsiveContainer>
    </div>
  );
}

function ChartGrid4x4({
  rows,
  defs,
}: {
  rows: LiveStreamRow[];
  defs: ChartDef[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {defs.map((d, idx) => {
        const series = chartSeries(rows, d.pick, d.dataKey);
        return (
          <Card key={`${d.label}-${idx}`} className="overflow-hidden rounded-xl border-zinc-200/80 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
              <CardTitle className="text-xs font-medium text-zinc-600">{d.label}</CardTitle>
              {d.line ? (
                <LineChartIcon className="h-3.5 w-3.5 text-zinc-400" aria-hidden />
              ) : (
                <BarChart3 className="h-3.5 w-3.5 text-zinc-400" aria-hidden />
              )}
            </CardHeader>
            <CardContent className="p-2 pt-0">
              <MiniChart data={series} dataKey={d.dataKey} line={d.line} />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

const ACTIONABLE_STRATEGIES = [
  "Buka live dengan produk hero + bukti sosial 15 detik pertama — naikkan retensi & TTR.",
  "Tempatkan SKU di frame tengah dengan harga & stok jelas setiap rotasi 8–12 menit.",
  "Pakai flash voucher terbatas + countdown untuk dorong checkout rate.",
  "Bundling 2–3 SKU komplementer + gratis ongkir threshold untuk angkat AOV.",
  "Highlight komentar pembeli & jawab cepat — konversi naik saat interaksi terasa hidup.",
];

function buildGmvChartDefs(): ChartDef[] {
  const metrics: Pick<ChartDef, "label" | "pick">[] = [
    { label: "Durasi (mnt)", pick: (r) => r.durationMin },
    { label: "GMV", pick: (r) => r.gmv },
    { label: "GMV / jam", pick: (r) => (r.durationMin > 0 ? r.gmv / (r.durationMin / 60) : 0) },
    { label: "Orders", pick: (r) => r.orders },
    { label: "Item sold", pick: (r) => r.itemsSold },
    { label: "CTR %", pick: (r) => r.ctr },
    { label: "CO rate %", pick: (r) => r.coRate },
    { label: "Conv. %", pick: (r) => r.conversionRate },
    { label: "ROI", pick: (r) => r.roi },
  ];
  const out: ChartDef[] = [];
  for (let i = 0; i < 16; i++) {
    const m = metrics[i % metrics.length];
    out.push({
      label: m.label,
      dataKey: `gmvC${i}`,
      line: i % 2 === 0,
      pick: m.pick,
    });
  }
  return out;
}

function buildEngagementChartDefs(): ChartDef[] {
  const metrics: Pick<ChartDef, "label" | "pick">[] = [
    { label: "Impresi produk", pick: (r) => r.productImpression },
    { label: "Klik produk", pick: (r) => r.productClick },
    { label: "Views", pick: (r) => r.views },
    { label: "Peak view", pick: (r) => r.highestView },
    { label: "Like", pick: (r) => r.likes },
    { label: "Share", pick: (r) => r.shares },
    { label: "Komentar", pick: (r) => r.comments },
    { label: "Follower baru", pick: (r) => r.newFollowers },
    { label: "Engagement %", pick: (r) => r.engagementRate },
    { label: "TTR %", pick: (r) => r.ttr },
  ];
  const out: ChartDef[] = [];
  for (let i = 0; i < 16; i++) {
    const m = metrics[i % metrics.length];
    out.push({
      label: m.label,
      dataKey: `engC${i}`,
      line: i % 2 === 0,
      pick: m.pick,
    });
  }
  return out;
}

function SessionMiniTable({
  title,
  rows,
}: {
  title: string;
  rows: LiveStreamRow[];
}) {
  return (
    <Card className="rounded-xl border-zinc-200/80 shadow-sm">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-2 pt-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Stream</TableHead>
              <TableHead className="text-right">Item</TableHead>
              <TableHead className="text-right">Foll.</TableHead>
              <TableHead>Highlight</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-zinc-400">
                  —
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="max-w-[120px] truncate text-xs font-medium">{r.sessionLabel}</TableCell>
                  <TableCell className="text-right text-xs">{fmtNum(r.itemsSold, 0)}</TableCell>
                  <TableCell className="text-right text-xs">{fmtNum(r.newFollowers, 0)}</TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs text-zinc-500">
                    {r.highlight || "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function LiveStreamDashboard() {
  const printRef = useRef<HTMLDivElement>(null);
  const liveInputRef = useRef<HTMLInputElement>(null);
  const skuInputRef = useRef<HTMLInputElement>(null);

  const [liveRows, setLiveRows] = useState<LiveStreamRow[]>([]);
  const [skuRows, setSkuRows] = useState<SkuRow[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [loadingSku, setLoadingSku] = useState(false);
  const [datePreset, setDatePreset] = useState<DatePreset>("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Live-Streaming-SKU-Report",
  });

  const onLiveFile = useCallback(async (file: File | null) => {
    if (!file) return;
    setLoadingLive(true);
    try {
      const buf = await file.arrayBuffer();
      const parsed = await parseLiveWorkbook(buf);
      setLiveRows(parsed);
    } finally {
      setLoadingLive(false);
    }
  }, []);

  const onSkuFile = useCallback(async (file: File | null) => {
    if (!file) return;
    setLoadingSku(true);
    try {
      const buf = await file.arrayBuffer();
      const parsed = await parseSkuWorkbook(buf);
      setSkuRows(parsed);
    } finally {
      setLoadingSku(false);
    }
  }, []);

  const filteredLive = useMemo(
    () => filterLiveByRange(liveRows, datePreset, customStart, customEnd),
    [liveRows, datePreset, customStart, customEnd]
  );

  const overview = useMemo(() => overviewFromLive(filteredLive), [filteredLive]);

  const insightLines = useMemo(
    () =>
      generateIndonesianInsights({
        ttrPct: overview.ttr,
        ctrPct: overview.ctr,
        coRatePct: overview.coRatePct,
        aovUsd: overview.aovUsd,
      }),
    [overview]
  );

  const trendGmv = useMemo(() => chartSeries(filteredLive, (r) => r.gmv, "gmv"), [filteredLive]);
  const trendMerged = useMemo(() => {
    return filteredLive.map((r, i) => ({
      name: r.date
        ? r.date.toLocaleDateString("id-ID", { month: "short", day: "numeric" })
        : `#${i + 1}`,
      gmv: r.gmv,
      orders: r.orders,
    }));
  }, [filteredLive]);

  const top3 = useMemo(() => topN(filteredLive, 3, (r) => r.itemsSold, true), [filteredLive]);
  const bottom3 = useMemo(() => topN(filteredLive, 3, (r) => r.itemsSold, false), [filteredLive]);
  const potential3 = useMemo(() => highPotentialStreams(filteredLive, 3), [filteredLive]);

  const topGmvSku = useMemo(() => topSkusBy(skuRows, 5, "liveDirectGmv"), [skuRows]);
  const topSoldSku = useMemo(() => topSkusBy(skuRows, 5, "liveProductSold"), [skuRows]);
  const topOrderSku = useMemo(() => topSkusBy(skuRows, 5, "liveOrders"), [skuRows]);

  const gmvChartDefs = useMemo(() => buildGmvChartDefs(), []);
  const engagementChartDefs = useMemo(() => buildEngagementChartDefs(), []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 print:hidden sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Live & SKU Performance</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Dashboard laporan live streaming, engagement, dan performa SKU.
            </p>
          </div>
          <Button type="button" variant="default" className="gap-2 self-start sm:self-auto" onClick={() => handlePrint()}>
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
        </div>

        <div ref={printRef} className="space-y-10 bg-zinc-50 print:bg-white">
          <section className="print:hidden space-y-3">
            <h2 className="text-sm font-semibold text-zinc-800">Data upload</h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <input
                ref={liveInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => onLiveFile(e.target.files?.[0] ?? null)}
              />
              <input
                ref={skuInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => onSkuFile(e.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={loadingLive}
                onClick={() => liveInputRef.current?.click()}
              >
                {loadingLive ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Live / Engagement (.xlsx)
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={loadingSku}
                onClick={() => skuInputRef.current?.click()}
              >
                {loadingSku ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Product SKU (.xlsx)
              </Button>
              <p className="text-xs text-zinc-500 sm:ml-2 sm:self-center">
                Header fleksibel: GMV, CTR, TTR, orders, impressions, dll. Sheet pertama dipakai.
              </p>
            </div>
          </section>

          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-10">
              <section>
                <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Overview</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {[
                    { label: "GMV", value: fmtMoney(overview.gmv) },
                    { label: "Items sold", value: fmtNum(overview.itemsSold, 0) },
                    { label: "CTR", value: fmtPct(overview.ctr) },
                    { label: "TTR", value: fmtPct(overview.ttr) },
                  ].map((c) => (
                    <Card
                      key={c.label}
                      className="h-44 rounded-2xl border-zinc-200/80 shadow-sm"
                    >
                      <CardHeader className="pb-2">
                        <CardDescription className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                          {c.label}
                        </CardDescription>
                        <CardTitle className="text-2xl font-semibold tabular-nums text-zinc-900">{c.value}</CardTitle>
                      </CardHeader>
                      <CardContent className="text-xs text-zinc-400">
                        Berdasarkan filter waktu aktif
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-zinc-900">GMV performance</h2>
                    <p className="text-sm text-zinc-500">Tabel sesi & grid chart 4×4 (line / bar).</p>
                  </div>
                </div>
                <Card className="rounded-2xl border-zinc-200/80 shadow-sm">
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Session</TableHead>
                          <TableHead className="text-right">Durasi</TableHead>
                          <TableHead className="text-right">GMV</TableHead>
                          <TableHead className="text-right">GMV/jam</TableHead>
                          <TableHead className="text-right">Orders</TableHead>
                          <TableHead className="text-right">Item</TableHead>
                          <TableHead className="text-right">CTR</TableHead>
                          <TableHead className="text-right">CO</TableHead>
                          <TableHead className="text-right">Conv.</TableHead>
                          <TableHead className="text-right">ROI</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredLive.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={10} className="h-24 text-center text-zinc-400">
                              Unggah Excel live untuk mengisi tabel.
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredLive.map((r) => (
                            <TableRow key={r.id}>
                              <TableCell className="max-w-[160px] truncate font-medium">{r.sessionLabel}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.durationMin, 0)} m</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtMoney(r.gmv)}</TableCell>
                              <TableCell className="text-right tabular-nums">
                                {fmtMoney(r.durationMin > 0 ? r.gmv / (r.durationMin / 60) : 0)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.orders, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.itemsSold, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtPct(r.ctr)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtPct(r.coRate)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtPct(r.conversionRate)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.roi, 2)}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <ChartGrid4x4 rows={filteredLive} defs={gmvChartDefs} />
              </section>

              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-900">Engagement performance</h2>
                  <p className="text-sm text-zinc-500">Metrik interaksi & reach per sesi.</p>
                </div>
                <Card className="rounded-2xl border-zinc-200/80 shadow-sm">
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Session</TableHead>
                          <TableHead className="text-right">Impresi</TableHead>
                          <TableHead className="text-right">Klik</TableHead>
                          <TableHead className="text-right">Views</TableHead>
                          <TableHead className="text-right">Peak</TableHead>
                          <TableHead className="text-right">Like</TableHead>
                          <TableHead className="text-right">Share</TableHead>
                          <TableHead className="text-right">Komen</TableHead>
                          <TableHead className="text-right">Foll.</TableHead>
                          <TableHead className="text-right">ER</TableHead>
                          <TableHead className="text-right">TTR</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredLive.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={11} className="h-24 text-center text-zinc-400">
                              Unggah Excel live untuk mengisi tabel.
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredLive.map((r) => (
                            <TableRow key={r.id}>
                              <TableCell className="max-w-[160px] truncate font-medium">{r.sessionLabel}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.productImpression, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.productClick, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.views, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.highestView, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.likes, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.shares, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.comments, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtNum(r.newFollowers, 0)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtPct(r.engagementRate)}</TableCell>
                              <TableCell className="text-right tabular-nums">{fmtPct(r.ttr)}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                <ChartGrid4x4 rows={filteredLive} defs={engagementChartDefs} />
              </section>

              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-zinc-900">Product SKU — Top 5</h2>
                <div className="grid gap-4 lg:grid-cols-3">
                  {[
                    { title: "Live direct GMV", rows: topGmvSku, k: "liveDirectGmv" as const, money: true },
                    { title: "Live product sold", rows: topSoldSku, k: "liveProductSold" as const, money: false },
                    { title: "Live orders", rows: topOrderSku, k: "liveOrders" as const, money: false },
                  ].map((block) => (
                    <Card key={block.title} className="rounded-2xl border-zinc-200/80 shadow-sm">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold">{block.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0 px-2 pb-4">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>#</TableHead>
                              <TableHead>Produk</TableHead>
                              <TableHead className="text-right">Nilai</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {block.rows.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={3} className="text-center text-zinc-400">
                                  Unggah SKU
                                </TableCell>
                              </TableRow>
                            ) : (
                              block.rows.map((s, idx) => (
                                <TableRow key={s.id}>
                                  <TableCell className="text-xs text-zinc-500">{idx + 1}</TableCell>
                                  <TableCell className="max-w-[140px] truncate text-sm font-medium">{s.productName}</TableCell>
                                  <TableCell className="text-right text-sm tabular-nums">
                                    {block.money ? fmtMoney(s[block.k] as number) : fmtNum(s[block.k] as number, 0)}
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-zinc-900">Live time session analysis</h2>
                <p className="text-sm text-zinc-500">Bandingkan top, bottom, dan high potential berdasarkan data terfilter.</p>
                <div className="grid gap-4 lg:grid-cols-3">
                  <SessionMiniTable title="Top 3 performing" rows={top3} />
                  <SessionMiniTable title="Bottom 3 performing" rows={bottom3} />
                  <SessionMiniTable title="High potential" rows={potential3} />
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-zinc-900">Summary & insights</h2>
                    <p className="text-sm text-zinc-500">{formatBenchmarkSummary()}</p>
                  </div>
                  <div className="flex w-full max-w-xl flex-col gap-3 sm:items-end">
                    <Tabs
                      value={datePreset}
                      onValueChange={(v) => setDatePreset(v as DatePreset)}
                      className="w-full"
                    >
                      <TabsList className="grid h-auto w-full grid-cols-2 gap-1 p-1 sm:grid-cols-4">
                        <TabsTrigger value="7d" className="text-xs">
                          7 hari
                        </TabsTrigger>
                        <TabsTrigger value="30d" className="text-xs">
                          30 hari
                        </TabsTrigger>
                        <TabsTrigger value="all" className="text-xs">
                          Semua
                        </TabsTrigger>
                        <TabsTrigger value="custom" className="text-xs">
                          Custom
                        </TabsTrigger>
                      </TabsList>
                      <TabsContent value="custom" className="mt-3">
                        <div className="flex flex-wrap items-end gap-2">
                          <div className="space-y-1">
                            <Label htmlFor="start">Mulai</Label>
                            <Input
                              id="start"
                              type="date"
                              value={customStart}
                              onChange={(e) => setCustomStart(e.target.value)}
                              className="w-[160px]"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor="end">Akhir</Label>
                            <Input
                              id="end"
                              type="date"
                              value={customEnd}
                              onChange={(e) => setCustomEnd(e.target.value)}
                              className="w-[160px]"
                            />
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <Card className="rounded-2xl border-zinc-200/80 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-sm font-semibold">Trend GMV</CardTitle>
                      <CardDescription className="text-xs">Per sesi / baris data</CardDescription>
                    </CardHeader>
                    <CardContent className="h-56 min-w-0">
                      <div className="h-full w-full min-h-[224px] min-w-0">
                        <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendGmv} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                          <YAxis tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                          <Tooltip
                            contentStyle={{ borderRadius: 8, border: "1px solid #e4e4e7", fontSize: 12 }}
                          />
                          <Line type="monotone" dataKey="gmv" stroke="#18181b" strokeWidth={2} dot />
                        </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="rounded-2xl border-zinc-200/80 shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-sm font-semibold">GMV vs orders</CardTitle>
                      <CardDescription className="text-xs">Korelasi singkat performa</CardDescription>
                    </CardHeader>
                    <CardContent className="h-56 min-w-0">
                      <div className="h-full w-full min-h-[224px] min-w-0">
                        <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={trendMerged} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                          <YAxis yAxisId="left" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                          <Tooltip
                            contentStyle={{ borderRadius: 8, border: "1px solid #e4e4e7", fontSize: 12 }}
                          />
                          <Bar yAxisId="left" dataKey="gmv" fill="#27272a" radius={[4, 4, 0, 0]} />
                          <Bar yAxisId="right" dataKey="orders" fill="#a1a1aa" radius={[4, 4, 0, 0]} />
                        </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="rounded-2xl border-zinc-200/80 shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-semibold">Auto-generated insight</CardTitle>
                    <Badge variant="secondary" className="text-[10px]">
                      ID
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm leading-relaxed text-zinc-700">
                    {insightLines.map((line) => (
                      <p key={line}>• {line}</p>
                    ))}
                    <p className="text-xs text-zinc-400">
                      AOV periode: {fmtMoney(overview.aovUsd)} · Orders: {fmtNum(overview.orders, 0)}
                    </p>
                  </CardContent>
                </Card>
              </section>
            </div>

            <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
              <Card className="rounded-2xl border-zinc-200/80 shadow-sm print:break-inside-avoid">
                <CardHeader>
                  <CardTitle className="text-base font-semibold">Recommendation</CardTitle>
                  <CardDescription className="text-xs">Strategi eksekusi cepat</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Dari benchmark</p>
                    <ul className="space-y-2 text-zinc-700">
                      {insightLines.map((t) => (
                        <li key={t} className="rounded-lg bg-zinc-50 px-3 py-2 text-xs leading-snug">
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Action list</p>
                    <ul className="list-disc space-y-2 pl-4 text-xs text-zinc-600">
                      {ACTIONABLE_STRATEGIES.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
