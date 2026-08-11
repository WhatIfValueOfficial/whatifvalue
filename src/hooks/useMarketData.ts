import { useCallback, useEffect, useRef, useState } from "react";
import { ASSETS, type AssetId, type MarketData, fetchMarketData } from "../lib/api";

export type DataStatus = "loading" | "ready" | "error";

export interface MarketDataState {
  data: Record<AssetId, MarketData> | null;
  status: DataStatus;
  error: string | null;
  lastUpdated: number | null;
  refreshing: boolean;
  refresh: () => void;
}

/**
 * Loads live market data once, then refreshes every 60s.
 * - First load fails  -> status "error" (full retry state).
 * - Later refresh fails while stale data exists -> keeps stale data and
 *   reports the error so the UI can show a clear retry banner.
 */
export function useMarketData(): MarketDataState {
  const [data, setData] = useState<Record<AssetId, MarketData> | null>(null);
  const [status, setStatus] = useState<DataStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const inFlight = useRef<AbortController | null>(null);

  const load = useCallback(async (initial = false) => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;

    if (initial) setStatus("loading");
    else setRefreshing(true);
    try {
      const list = await fetchMarketData();
      if (controller.signal.aborted) return;
      const map = Object.fromEntries(list.map((m) => [m.id, m])) as Record<AssetId, MarketData>;
      setData(map);
      setLastUpdated(Date.now());
      setError(null);
      setStatus("ready");
    } catch (e) {
      if (controller.signal.aborted) return;
      const msg = e instanceof Error && e.name === "AbortError"
        ? "Request timed out"
        : e instanceof Error
          ? e.message
          : "Unknown network error";
      setError(msg);
      // Keep showing stale data if we already have it; otherwise go to error state.
      setStatus((prev) => (prev === "ready" ? "ready" : "error"));
    } finally {
      if (!controller.signal.aborted) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    const t = window.setInterval(() => void load(false), 60_000);
    return () => window.clearInterval(t);
  }, [load]);

  const refresh = useCallback(() => void load(false), [load]);

  return { data, status, error, lastUpdated, refreshing, refresh };
}

export function assetName(id: AssetId): string {
  return ASSETS.find((a) => a.id === id)?.name ?? id;
}
