import { useState } from "react";
import MarketsPage from "./components/MarketsPage";
import ComparePage from "./components/ComparePage";
import { useMarketData } from "./hooks/useMarketData";
import type { AssetId } from "./lib/api";
import { formatTime } from "./lib/format";

type Tab = "markets" | "compare";

function StatusPill({
  status,
  hasData,
  refreshing,
  lastUpdated,
  error,
  onRetry,
}: {
  status: "loading" | "ready" | "error";
  hasData: boolean;
  refreshing: boolean;
  lastUpdated: number | null;
  error: string | null;
  onRetry: () => void;
}) {
  const failedRefresh = status === "ready" && error !== null;
  const dot =
    status === "error" && !hasData
      ? "bg-rose-400"
      : failedRefresh
        ? "bg-amber-400"
        : status === "ready"
          ? "bg-emerald-400"
          : "bg-slate-500";
  const label =
    status === "error" && !hasData
      ? "Offline"
      : failedRefresh
        ? "Refresh failed"
        : refreshing
          ? "Updating…"
          : status === "ready"
            ? "Live"
            : "Connecting…";

  return (
    <div className="flex items-center gap-3">
      <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-slate-900/80 px-3 py-1.5 sm:flex">
        <span className={`h-2 w-2 rounded-full ${dot} ${status === "ready" && !refreshing ? "animate-pulse" : ""}`} />
        <span className="text-xs font-medium text-slate-400">
          {label}
          {lastUpdated && status === "ready" ? (
            <span className="text-slate-600"> · {formatTime(lastUpdated)}</span>
          ) : null}
        </span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={refreshing}
        title="Refresh live market data"
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-slate-900/80 text-slate-400 transition hover:border-violet-400/40 hover:text-white disabled:opacity-50"
      >
        {refreshing ? (
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
            <path d="M8 16H3v5" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("markets");
  const { data, status, error, lastUpdated, refreshing, refresh } = useMarketData();
  const [presetMover, setPresetMover] = useState<AssetId | null>(null);
  const [presetTarget, setPresetTarget] = useState<AssetId | null>(null);

  const openCompare = (mover: AssetId) => {
    setPresetMover(mover);
    setTab("compare");
  };
  const setTarget = (target: AssetId) => {
    setPresetTarget(target);
    setTab("compare");
  };

  const failedRefresh = status === "ready" && error !== null && data !== null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 [background-image:radial-gradient(ellipse_at_top,rgba(139,92,246,0.08),transparent_55%)]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/25">
              <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 17l6-6 4 4 8-8" />
                <path d="M15 7h6v6" />
              </svg>
            </div>
            <div className="leading-tight">
              <h1 className="text-base font-bold tracking-tight text-white">
                WhatIf<span className="text-violet-400">Value</span>
              </h1>
              <p className="hidden text-[11px] text-slate-500 sm:block">What if your coin hit another market cap?</p>
            </div>
          </div>

          {/* Tabs */}
          <nav className="flex rounded-xl border border-white/[0.08] bg-slate-900/70 p-1">
            {(
              [
                ["markets", "Markets"],
                ["compare", "Compare"],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  tab === id ? "bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <StatusPill
            status={status}
            hasData={data !== null}
            refreshing={refreshing}
            lastUpdated={lastUpdated}
            error={error}
            onRetry={refresh}
          />
        </div>
      </header>

      {/* Stale-data refresh failure banner */}
      {failedRefresh && (
        <div className="border-b border-amber-500/20 bg-amber-500/[0.07]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
            <p className="text-xs text-amber-300/90">
              Live refresh failed{error ? ` (${error})` : ""} — showing data from {formatTime(lastUpdated)}. No values were
              replaced with estimates.
            </p>
            <button
              type="button"
              onClick={refresh}
              className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/20"
            >
              Retry now
            </button>
          </div>
        </div>
      )}

      {/* Main */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {tab === "markets" ? (
          <MarketsPage data={data} status={status} onCompare={openCompare} onSetTarget={setTarget} onRetry={refresh} />
        ) : (
          <ComparePage
            data={data}
            status={status}
            initialMover={presetMover}
            initialTarget={presetTarget}
            onConsumePreset={() => {
              setPresetMover(null);
              setPresetTarget(null);
            }}
            onRetry={refresh}
          />
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
        <p className="text-center text-[11px] text-slate-600">
          All prices, market caps and supplies are live values from the CoinGecko API. If an asset&apos;s data is
          unavailable, the app says so and disables calculations — it never shows estimates as real values.
        </p>
      </footer>
    </div>
  );
}
