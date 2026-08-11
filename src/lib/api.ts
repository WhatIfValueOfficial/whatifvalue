import { isFiniteNumber } from "./format";

/**
 * Single live market-data source (CoinGecko). Nothing is hardcoded:
 * prices, market caps and circulating supplies all come from this one API.
 */

export const ASSETS = [
  { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
  { id: "ethereum", name: "Ethereum", symbol: "ETH" },
  { id: "solana", name: "Solana", symbol: "SOL" },
  { id: "xrp", name: "XRP", symbol: "XRP" },
  { id: "dogecoin", name: "Dogecoin", symbol: "DOGE" },
  { id: "kaspa", name: "Kaspa", symbol: "KAS" },
] as const;

export type AssetId = (typeof ASSETS)[number]["id"];

export interface MarketData {
  id: AssetId;
  symbol: string;
  name: string;
  image?: string;
  marketCapRank?: number;
  /** All fields below are optional — when missing the asset is "data unavailable". */
  currentPrice?: number;
  marketCap?: number;
  priceChange24h?: number;
  circulatingSupply?: number;
}

export function isAssetAvailable(asset: MarketData): boolean {
  return (
    isFiniteNumber(asset.currentPrice) &&
    isFiniteNumber(asset.marketCap) &&
    isFiniteNumber(asset.circulatingSupply) &&
    asset.currentPrice > 0 &&
    asset.marketCap > 0 &&
    asset.circulatingSupply > 0
  );
}

export function unavailableAsset(id: AssetId): MarketData {
  const meta = ASSETS.find((a) => a.id === id)!;
  return { id, name: meta.name, symbol: meta.symbol };
}

/** Coerce an unknown value to a finite number, or undefined (never NaN/Infinity). */
function num(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** Coerce to a positive finite number, or undefined (zero/negative is treated as unavailable). */
function pos(v: unknown): number | undefined {
  const n = num(v);
  return n !== undefined && n > 0 ? n : undefined;
}

function sanitize(raw: unknown): MarketData | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" ? (r.id as AssetId) : null;
  if (!id || !ASSETS.some((a) => a.id === id)) return null;
  return {
    id,
    name: typeof r.name === "string" ? r.name : id,
    symbol: typeof r.symbol === "string" ? r.symbol.toUpperCase() : id.toUpperCase(),
    image: typeof r.image === "string" ? r.image : undefined,
    marketCapRank: num(r.market_cap_rank),
    currentPrice: pos(r.current_price),
    marketCap: pos(r.market_cap),
    priceChange24h: num(r.price_change_percentage_24h),
    circulatingSupply: pos(r.circulating_supply),
  };
}

const API_URL =
  "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h&ids=" +
  ASSETS.map((a) => a.id).join(",");

export async function fetchMarketData(): Promise<MarketData[]> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(API_URL, {
      signal: controller.signal,
      headers: { accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`Market data API responded with status ${res.status}`);
    }
    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) {
      throw new Error("Market data API returned an unexpected response");
    }
    const byId = new Map<AssetId, MarketData>();
    for (const item of raw) {
      const m = sanitize(item);
      if (m) byId.set(m.id, m);
    }
    // Canonical order; assets the API omitted become explicit "data unavailable" entries.
    return ASSETS.map((a) => byId.get(a.id) ?? unavailableAsset(a.id));
  } finally {
    window.clearTimeout(timeout);
  }
}

export interface Comparison {
  targetMarketCap: number;
  hypotheticalPrice: number;
  currentPrice: number;
  multiple: number;
  percentChange: number;
}

/**
 * "What if {mover} reached {target}'s market cap?"
 * hypotheticalPrice = target.marketCap / mover.circulatingSupply
 * multiple          = hypotheticalPrice / mover.currentPrice
 * percentChange     = (multiple - 1) * 100
 *
 * Returns null (never NaN/Infinity) when any required value is unavailable.
 */
export function computeComparison(mover: MarketData, target: MarketData): Comparison | null {
  if (!isFiniteNumber(mover.circulatingSupply) || mover.circulatingSupply <= 0) return null;
  if (!isFiniteNumber(mover.currentPrice) || mover.currentPrice <= 0) return null;
  if (!isFiniteNumber(target.marketCap) || target.marketCap <= 0) return null;

  const hypotheticalPrice = target.marketCap / mover.circulatingSupply;
  const multiple = hypotheticalPrice / mover.currentPrice;
  const percentChange = (multiple - 1) * 100;

  if (
    !Number.isFinite(hypotheticalPrice) ||
    !Number.isFinite(multiple) ||
    !Number.isFinite(percentChange)
  ) {
    return null;
  }
  return {
    targetMarketCap: target.marketCap,
    hypotheticalPrice,
    currentPrice: mover.currentPrice,
    multiple,
    percentChange,
  };
}
