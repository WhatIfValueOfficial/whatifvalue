import { useState } from "react";
import type { MarketData } from "../lib/api";
import { formatMarketCap, formatPercent, formatPrice } from "../lib/format";

interface Props {
  asset: MarketData;
  /** Navigates to Compare with this asset as the mover. Disabled when mover data is unavailable. */
  onCompare: (id: MarketData["id"]) => void;
  /** Navigates to Compare with this asset as the target. Disabled when market cap is unavailable. */
  onSetTarget: (id: MarketData["id"]) => void;
}

function Unavailable() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400/90">
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      </svg>
      Data unavailable
    </span>
  );
}

export default function AssetCard({ asset, onCompare, onSetTarget }: Props) {
  const [imgError, setImgError] = useState(false);

  const hasPrice = asset.currentPrice !== undefined;
  const hasCap = asset.marketCap !== undefined;
  const canCompare = asset.currentPrice !== undefined && asset.circulatingSupply !== undefined;
  const canTarget = asset.marketCap !== undefined;
  const unavailable = !hasPrice && !hasCap;

  const change = asset.priceChange24h;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-slate-900/60 p-5 transition-colors hover:border-violet-400/30">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 ring-1 ring-white/10">
          {asset.image && !imgError ? (
            <img
              src={asset.image}
              alt={asset.name}
              className="h-7 w-7 rounded-full"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="text-sm font-bold text-violet-300">{asset.symbol.slice(0, 2)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-slate-100">{asset.name}</h3>
            {asset.marketCapRank !== undefined && (
              <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                #{asset.marketCapRank}
              </span>
            )}
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{asset.symbol}</p>
        </div>
        {change !== undefined ? (
          <span
            className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold tabular-nums ${
              change > 0
                ? "bg-emerald-500/10 text-emerald-400"
                : change < 0
                  ? "bg-rose-500/10 text-rose-400"
                  : "bg-slate-500/10 text-slate-400"
            }`}
          >
            {formatPercent(change)}
          </span>
        ) : (
          <span className="shrink-0 rounded-lg bg-slate-500/10 px-2 py-1 text-[10px] font-medium text-slate-500">
            No 24h data
          </span>
        )}
      </div>

      <div className="my-4 h-px bg-white/[0.06]" />

      {/* Rows */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-xs font-medium text-slate-500">Price</span>
          {hasPrice ? (
            <span className="text-lg font-bold tabular-nums text-slate-100">{formatPrice(asset.currentPrice)}</span>
          ) : (
            <Unavailable />
          )}
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-xs font-medium text-slate-500">Market cap</span>
          {hasCap ? (
            <span className="text-lg font-bold tabular-nums text-slate-100">{formatMarketCap(asset.marketCap)}</span>
          ) : (
            <Unavailable />
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => canCompare && onCompare(asset.id)}
          disabled={!canCompare}
          title={
            canCompare
              ? `What if ${asset.name} reached another asset's market cap?`
              : "Live data unavailable — calculations disabled"
          }
          className="flex-1 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 disabled:shadow-none"
        >
          What if?
        </button>
        <button
          type="button"
          onClick={() => canTarget && onSetTarget(asset.id)}
          disabled={!canTarget}
          title={
            canTarget
              ? `Use ${asset.name}'s market cap as the target`
              : "Live market cap unavailable — cannot use as target"
          }
          className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-violet-400/40 hover:text-white disabled:cursor-not-allowed disabled:border-white/5 disabled:text-slate-600"
        >
          As target
        </button>
      </div>

      {unavailable && (
        <p className="mt-3 text-[11px] leading-relaxed text-amber-400/70">
          Live market data for {asset.name} is temporarily unavailable. Values will appear once the API responds.
        </p>
      )}
    </div>
  );
}
