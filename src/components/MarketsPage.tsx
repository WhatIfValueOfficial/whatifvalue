import type { AssetId, MarketData } from "../lib/api";
import type { DataStatus } from "../hooks/useMarketData";
import AssetCard from "./AssetCard";

interface Props {
  data: Record<AssetId, MarketData> | null;
  status: DataStatus;
  onCompare: (id: AssetId) => void;
  onSetTarget: (id: AssetId) => void;
  onRetry: () => void;
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-slate-900/60 p-5">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 animate-pulse rounded-xl bg-white/[0.06]" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-24 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-2.5 w-14 animate-pulse rounded bg-white/[0.05]" />
        </div>
      </div>
      <div className="my-4 h-px bg-white/[0.06]" />
      <div className="space-y-3">
        <div className="h-6 w-3/4 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-6 w-2/3 animate-pulse rounded bg-white/[0.06]" />
      </div>
      <div className="mt-5 flex gap-2">
        <div className="h-8 flex-1 animate-pulse rounded-xl bg-white/[0.06]" />
        <div className="h-8 flex-1 animate-pulse rounded-xl bg-white/[0.06]" />
      </div>
    </div>
  );
}

export default function MarketsPage({ data, status, onCompare, onSetTarget, onRetry }: Props) {
  if (status === "loading" && !data) {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <h2 className="text-lg font-semibold text-slate-200">Top assets</h2>
        <p className="mt-1 text-sm text-slate-500">Fetching live market data…</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (status === "error" && !data) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border border-rose-500/20 bg-rose-500/[0.05] p-10 text-center">
        <svg className="h-9 w-9 text-rose-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        </svg>
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Unable to load live market data</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            The price feed did not respond. The app only shows real live values — no estimates are substituted.
            Please retry.
          </p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-110"
        >
          Retry
        </button>
      </div>
    );
  }

  const assets = Object.values(data ?? {});

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-200">Top assets</h2>
          <p className="mt-1 text-sm text-slate-500">
            Live prices from CoinGecko. Choose any asset for a &ldquo;what if&rdquo; comparison.
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {assets.map((asset) => (
          <AssetCard key={asset.id} asset={asset} onCompare={onCompare} onSetTarget={onSetTarget} />
        ))}
      </div>
    </div>
  );
}
