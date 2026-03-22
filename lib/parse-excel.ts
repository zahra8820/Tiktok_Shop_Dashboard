import type { LiveStreamRow, SkuRow } from "@/lib/types/dashboard";

function normKey(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

function cellToString(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return String(v).trim();
}

function cellToNumber(v: unknown): number {
  if (v == null || v === "") return 0;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const s = String(v).replace(/[%$,]/g, "").trim();
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

function cellToDate(v: unknown): Date | null {
  if (v == null || v === "") return null;
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v;
  if (typeof v === "number" && Number.isFinite(v)) {
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = String(v).trim();
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function pctOrRatio(n: number): number {
  if (n > 0 && n <= 1) return n * 100;
  return n;
}

const LIVE_ALIASES: Record<string, keyof LiveStreamRow | "skip"> = {
  date: "date",
  tanggal: "date",
  session_date: "date",
  live_date: "date",
  session: "sessionLabel",
  title: "sessionLabel",
  stream: "sessionLabel",
  nama_session: "sessionLabel",
  duration: "durationMin",
  durasi: "durationMin",
  duration_min: "durationMin",
  duration_minutes: "durationMin",
  menit: "durationMin",
  gmv: "gmv",
  revenue: "gmv",
  pendapatan: "gmv",
  orders: "orders",
  order: "orders",
  pesanan: "orders",
  items_sold: "itemsSold",
  item_sold: "itemsSold",
  sold: "itemsSold",
  terjual: "itemsSold",
  ctr: "ctr",
  click_through: "ctr",
  co_rate: "coRate",
  checkout_rate: "coRate",
  corate: "coRate",
  co: "coRate",
  conversion_rate: "conversionRate",
  cvr: "conversionRate",
  konversi: "conversionRate",
  roi: "roi",
  product_impression: "productImpression",
  impression: "productImpression",
  impressions: "productImpression",
  product_click: "productClick",
  clicks: "productClick",
  click: "productClick",
  views: "views",
  view: "views",
  highest_view: "highestView",
  peak_viewers: "highestView",
  max_viewers: "highestView",
  like: "likes",
  likes: "likes",
  share: "shares",
  shares: "shares",
  comment: "comments",
  comments: "comments",
  new_followers: "newFollowers",
  followers: "newFollowers",
  engagement_rate: "engagementRate",
  er: "engagementRate",
  ttr: "ttr",
  highlight: "highlight",
  highlights: "highlight",
  catatan: "highlight",
};

const SKU_ALIASES: Record<string, keyof SkuRow | "skip"> = {
  product: "productName",
  sku: "productName",
  nama_produk: "productName",
  produk: "productName",
  item: "productName",
  live_direct_gmv: "liveDirectGmv",
  gmv: "liveDirectGmv",
  live_gmv: "liveDirectGmv",
  live_product_sold: "liveProductSold",
  sold: "liveProductSold",
  terjual: "liveProductSold",
  live_orders: "liveOrders",
  orders: "liveOrders",
  order: "liveOrders",
};

function emptyLiveRow(id: string): LiveStreamRow {
  return {
    id,
    date: null,
    sessionLabel: "",
    durationMin: 0,
    gmv: 0,
    orders: 0,
    itemsSold: 0,
    ctr: 0,
    coRate: 0,
    conversionRate: 0,
    roi: 0,
    productImpression: 0,
    productClick: 0,
    views: 0,
    highestView: 0,
    likes: 0,
    shares: 0,
    comments: 0,
    newFollowers: 0,
    engagementRate: 0,
    ttr: 0,
    highlight: "",
  };
}

function emptySkuRow(id: string): SkuRow {
  return {
    id,
    productName: "",
    liveDirectGmv: 0,
    liveProductSold: 0,
    liveOrders: 0,
  };
}

function mapRowsToLive(rows: Record<string, unknown>[], idPrefix: string): LiveStreamRow[] {
  if (rows.length === 0) return [];

  return rows.map((raw, i) => {
    const row = raw as Record<string, unknown>;
    const out = emptyLiveRow(`${idPrefix}-${i}`);

    for (const [excelKey, val] of Object.entries(row)) {
      const alias = LIVE_ALIASES[normKey(excelKey)];
      if (!alias || alias === "skip") continue;

      if (alias === "date") {
        out.date = cellToDate(val);
        continue;
      }
      if (alias === "sessionLabel" || alias === "highlight") {
        (out as Record<string, unknown>)[alias] = cellToString(val);
        continue;
      }
      let n = cellToNumber(val);
      if (alias === "ctr" || alias === "coRate" || alias === "conversionRate" || alias === "engagementRate" || alias === "ttr") {
        n = pctOrRatio(n);
      }
      (out as Record<string, unknown>)[alias] = n;
    }

    if (!out.sessionLabel) {
      out.sessionLabel = out.date
        ? `Session ${out.date.toLocaleDateString("id-ID")}`
        : `Session ${i + 1}`;
    }

    return out;
  });
}

function mapRowsToSku(rows: Record<string, unknown>[], idPrefix: string): SkuRow[] {
  return rows.map((raw, i) => {
    const row = raw as Record<string, unknown>;
    const out = emptySkuRow(`${idPrefix}-${i}`);
    for (const [excelKey, val] of Object.entries(row)) {
      const alias = SKU_ALIASES[normKey(excelKey)];
      if (!alias || alias === "skip") continue;
      if (alias === "productName") {
        out.productName = cellToString(val);
        continue;
      }
      (out as Record<string, unknown>)[alias] = cellToNumber(val);
    }
    if (!out.productName) out.productName = `Produk ${i + 1}`;
    return out;
  });
}

function sheetHeaders(rows: Record<string, unknown>[]): string[] {
  if (rows.length === 0) return [];
  return Object.keys(rows[0]).map(normKey);
}

/** Classify sheet as live sessions vs SKU performance from header keys. */
export function scoreSheetKind(rows: Record<string, unknown>[]): "live" | "sku" | "none" {
  const headers = sheetHeaders(rows);
  if (headers.length === 0) return "none";
  const set = new Set(headers);

  let liveScore = 0;
  let skuScore = 0;
  for (const h of headers) {
    const la = LIVE_ALIASES[h];
    const sa = SKU_ALIASES[h];
    if (la && la !== "skip") liveScore++;
    if (sa && sa !== "skip") skuScore++;
  }

  const skuStrong =
    set.has("live_direct_gmv") || set.has("live_product_sold") || set.has("live_orders");
  const liveStrong =
    set.has("duration") ||
    set.has("durasi") ||
    set.has("duration_min") ||
    set.has("product_impression") ||
    set.has("impression") ||
    set.has("views") ||
    set.has("ctr") ||
    set.has("ttr");

  if (skuStrong && !liveStrong) return "sku";
  if (liveStrong && !skuStrong) return "live";
  if (skuScore >= 3 && skuScore > liveScore) return "sku";
  if (liveScore >= 3 && liveScore >= skuScore) return "live";
  if (skuScore >= 2 && skuScore > liveScore) return "sku";
  if (liveScore >= 2) return "live";
  return "none";
}

export type ParsedDashboard = {
  liveRows: LiveStreamRow[];
  skuRows: SkuRow[];
};

/** Read all sheets: live-like sheets → sessions, SKU-like sheets → products. */
export async function parseDashboardWorkbook(buffer: ArrayBuffer): Promise<ParsedDashboard> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const liveRows: LiveStreamRow[] = [];
  const skuRows: SkuRow[] = [];
  let sheetIndex = 0;

  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
      raw: false,
    });
    const kind = scoreSheetKind(rows);
    const prefix = `${normKey(name) || "sheet"}-${sheetIndex}`;
    if (kind === "live") {
      liveRows.push(...mapRowsToLive(rows, `live-${prefix}`));
    } else if (kind === "sku") {
      skuRows.push(...mapRowsToSku(rows, `sku-${prefix}`));
    }
    sheetIndex++;
  }

  if (liveRows.length === 0 && skuRows.length === 0 && wb.SheetNames.length > 0) {
    const sheet = wb.Sheets[wb.SheetNames[0]];
    if (sheet) {
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
        raw: false,
      });
      if (rows.length > 0) {
        return {
          liveRows: mapRowsToLive(rows, "live-fallback"),
          skuRows: [],
        };
      }
    }
  }

  return { liveRows, skuRows };
}

export async function parseLiveWorkbook(buffer: ArrayBuffer): Promise<LiveStreamRow[]> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return [];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });
  return mapRowsToLive(rows, "live");
}

export async function parseSkuWorkbook(buffer: ArrayBuffer): Promise<SkuRow[]> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(buffer, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return [];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });
  return mapRowsToSku(rows, "sku");
}
