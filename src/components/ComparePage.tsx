import { useMemo, useState } from "react";
import { computeComparison, isAssetAvailable, type AssetId, type MarketData } from "../lib/api";
import type { DataStatus } from "../hooks/useMarketData";
import { formatMarketCap, formatMultiple, formatPercent, formatPrice } from "../lib/format";

interface Props {
  data: Record<AssetId, MarketData> | null;
  status: DataStatus;
  /** Preselected mover coming from a card's "What if?" button. */
  initialMover: AssetId | null;
  /** Preselected target coming from a card's "As target" button. */
  initialTarget: AssetId | null;
  onConsumePreset: () => void;
  onRetry: () => void;
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: AssetId;
  onChange: (id: AssetId) => void;
  options: MarketData[];
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as AssetId)}
          className="w-full cursor-pointer appearance-none rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 pr-9 text-sm font-medium text-slate-100 outline-none transition focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20"
        >
          {options.map((a) => (
            <option key={a.id} value={a.id} disabled={!isAssetAvailable(a)}>
              {a.name} ({a.symbol})
              {!isAssetAvailable(a) ? " — data unavailable" : ""}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </label>
  );
}

function ResultRow({ label, value, accent }: { label: string; value: string; accent?: "violet" | "up" | "down" | "neutral" }) {
  const color =
    accent === "violet"
      ? "text-violet-300"
      : accent === "up"
        ? "text-emerald-400"
        : accent === "down"
          ? "text-rose-400"
          : "text-slate-100";
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.05] py-3 last:border-0">
      <span className="text-sm text-slate-400">{label}</span>
      <span className={`text-base font-semibold tabular-nums ${color}`}>{value}</span>
    </div>
  );
}

export default function ComparePage({ data, status, initialMover, initialTarget, onConsumePreset, onRetry }: Props) {
  const [moverId, setMoverId] = useState<AssetId>("bitcoin");
  const [targetId, setTargetId] = useState<AssetId>("kaspa");

  // Apply presets coming from the markets page (cards), then clear them.
  const [applied, setApplied] = useState(false);
  if (!applied && (initialMover || initialTarget)) {
    if (initialMover) setMoverId(initialMover);
    if (initialTarget) setTargetId(initialTarget);
    setApplied(true);
    onConsumePreset();
  }

  const mover = data?.[moverId];
  const target = data?.[targetId];

  // Fall back to the first available asset if the current selection is unavailable.
  const available = useMemo(() => (data ? Object.values(data).filter(isAssetAvailable) : []), [data]);
  if (mover && !isAssetAvailable(mover) && available.length > 0) {
    setMoverId(available[0].id);
  }
  if (target && !isAssetAvailable(target) && available.length > 0) {
    setTargetId(available[0].id);
  }

  const result = useMemo(
    () => (mover && target ? computeComparison(mover, target) : null),
    [mover, target]
  );

  const moverUnavailable = mover !== undefined && !isAssetAvailable(mover);
  const targetUnavailable = target !== undefined && !isAssetAvailable(target);

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Selectors */}
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
        <Select label="Asset" value={moverId} onChange={setMoverId} options={Object.values(data ?? {})} />
        <div className="hidden pb-2.5 text-slate-600 sm:block">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </div>
        <Select label="Target market cap" value={targetId} onChange={setTargetId} options={Object.values(data ?? {})} />
      </div>

      {/* Result */}
      {status === "loading" && !data ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-white/[0.06] bg-slate-900/60 p-10">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-500/30 border-t-violet-400" />
          <p className="text-sm text-slate-400">Loading live market data…</p>
        </div>
      ) : status === "error" && !data ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-rose-500/20 bg-rose-500/[0.05] p-10 text-center">
          <svg className="h-8 w-8 text-rose-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          </svg>
          <div>
            <h3 className="text-base font-semibold text-slate-100">Unable to load live market data</h3>
            <p className="mt-1 text-sm text-slate-400">
              The price feed did not respond. No calculations can run until live data is available.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-110"
          >
            Retry
          </button>
        </div>
      ) : moverUnavailable || targetUnavailable ? (
        <div className="mt-8 rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] p-6">
          <div className="flex items-start gap-3">
            <svg className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            </svg>
            <div>
              <h3 className="text-sm font-semibold text-amber-300">Data unavailable — calculation disabled</h3>
              <p className="mt-1 text-sm leading-relaxed text-amber-200/70">
                {moverUnavailable && targetUnavailable
                  ? `Live data for both ${mover?.name ?? "the asset"} and ${target?.name ?? "the target"} is currently unavailable.`
                  : moverUnavailable
                    ? `Live price and supply data for ${mover?.name} is currently unavailable, so no hypothetical can be calculated.`
                    : `Live market cap data for ${target?.name} is currently unavailable, so it cannot be used as a target.`}
                {" "}The app never substitutes estimated or fake values — please retry when the feed responds.
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/20"
              >
                Retry now
              </button>
            </div>
          </div>
        </div>
      ) : result ? (
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.06] bg-slate-900/60">
          {/* Headline */}
          <div className="border-b border-white/[0.06] bg-gradient-to-r from-violet-500/[0.08] via-transparent to-indigo-500/[0.08] p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">Hypothetical</p>
            <h2 className="mt-1.5 text-xl font-bold text-slate-100">
              What if {mover?.name} reached {target?.name}&apos;s market cap?
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              That&apos;s a <span className="font-semibold tabular-nums text-violet-300">{formatMultiple(result.multiple)}</span>{" "}
              move from today&apos;s price.
            </p>
          </div>

          {/* Metrics */}
          <div className="px-6 py-4">
            <ResultRow label="Target market cap" value={formatMarketCap(result.targetMarketCap)} accent="neutral" />
            <ResultRow label={`Hypothetical ${mover?.name} price`} value={formatPrice(result.hypotheticalPrice)} accent="violet" />
            <ResultRow label={`Current ${mover?.name} price`} value={formatPrice(result.currentPrice)} accent="neutral" />
            <ResultRow label="Multiple" value={formatMultiple(result.multiple)} accent="neutral" />
            <ResultRow
              label="Percentage change"
              value={formatPercent(result.percentChange)}
              accent={result.percentChange > 0 ? "up" : result.percentChange < 0 ? "down" : "neutral"}
            />
          </div>

          <p className="border-t border-white/[0.06] px-6 py-3 text-[11px] text-slate-500">
            Calculated from live CoinGecko data: hypothetical price = {target?.name} market cap ÷ {mover?.name} circulating
            supply. Multiple and percentage change derive from that same data — no hardcoded values.
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-white/10 bg-slate-900/30 p-10 text-center">
          <p className="text-sm text-slate-500">Select an asset and a target to see the hypothetical.</p>
        </div>
      )}
    </div>
  );
}
