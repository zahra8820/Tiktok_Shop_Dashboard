export type LiveStreamRow = {
  id: string;
  date: Date | null;
  sessionLabel: string;
  durationMin: number;
  gmv: number;
  orders: number;
  itemsSold: number;
  ctr: number;
  coRate: number;
  conversionRate: number;
  roi: number;
  productImpression: number;
  productClick: number;
  views: number;
  highestView: number;
  likes: number;
  shares: number;
  comments: number;
  newFollowers: number;
  engagementRate: number;
  ttr: number;
  highlight: string;
};

export type SkuRow = {
  id: string;
  productName: string;
  liveDirectGmv: number;
  liveProductSold: number;
  liveOrders: number;
};

export type DatePreset = "7d" | "30d" | "custom" | "all";
