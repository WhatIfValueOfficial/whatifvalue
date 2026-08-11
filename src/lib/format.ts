/**
 * Formatting helpers.
 *
 * Rules:
 * - Never emit NaN, "undefined", "Infinity" or "-Infinity" strings.
 * - A multiple is never displayed as 0× unless the mathematical result is exactly 0.
 * - A percentage is never rounded to a misleading 0%.
 */

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function trimZeros(s: string): string {
  if (!s.includes(".")) return s;
  return s.replace(/\.?0+$/, "");
}

/** Format a value smaller than 1 with ~4 significant digits, falling back to exponential notation if needed. */
function formatSmall(v: number, minDecimals: number, maxDecimals: number): string {
  if (v === 0) return "0";
  const intDigits = Math.floor(Math.log10(Math.abs(v))) + 1; // <= 0 for values < 1
  let decimals = Math.min(maxDecimals, Math.max(minDecimals, 4 - intDigits));
  let s = v.toFixed(decimals);
  if (parseFloat(s) === 0 && v !== 0) {
    s = v.toFixed(maxDecimals);
  }
  if (parseFloat(s) === 0 && v !== 0) {
    return v.toExponential(2); // too small for fixed notation — exact, never a fake 0
  }
  return trimZeros(s);
}

/** Price in USD. */
export function formatPrice(v: number | undefined | null): string {
  if (!isFiniteNumber(v)) return "";
  const abs = Math.abs(v);
  if (abs >= 1000) return "$" + v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (abs >= 1) return "$" + trimZeros(v.toFixed(2));
  return "$" + formatSmall(v, 2, 8);
}

/** Market cap in USD, compact notation (e.g. $1.29T, $735.1M). */
export function formatMarketCap(v: number | undefined | null): string {
  if (!isFiniteNumber(v)) return "";
  const abs = Math.abs(v);
  if (abs >= 1e12) return "$" + trimZeros((v / 1e12).toFixed(2)) + "T";
  if (abs >= 1e9) return "$" + trimZeros((v / 1e9).toFixed(1)) + "B";
  if (abs >= 1e6) return "$" + trimZeros((v / 1e6).toFixed(1)) + "M";
  if (abs >= 1e3) return "$" + trimZeros((v / 1e3).toFixed(1)) + "K";
  return "$" + v.toFixed(2);
}

/**
 * Multiple formatting:
 *   >= 1000x -> 1,234x
 *   >= 10x   -> 12.3x
 *   >= 1x    -> 1.23x
 *   < 1x     -> enough decimals so it never appears as 0x
 *   0x       -> only when the result is mathematically zero
 */
export function formatMultiple(m: number | undefined | null): string {
  if (!isFiniteNumber(m)) return "";
  if (m === 0) return "0×";
  const abs = Math.abs(m);
  if (abs >= 1000) {
    return m.toLocaleString("en-US", { maximumFractionDigits: 0 }) + "×";
  }
  if (abs >= 10) return trimZeros(m.toFixed(1)) + "×";
  if (abs >= 1) return trimZeros(m.toFixed(2)) + "×";
  // < 1x — significant digits; exponential fallback so it can never read as 0×
  const decimals = Math.min(12, Math.max(2, Math.ceil(-Math.log10(abs)) + 3));
  let s = m.toFixed(decimals);
  if (parseFloat(s) === 0) {
    return m.toExponential(2) + "×";
  }
  return trimZeros(s) + "×";
}

/**
 * Percentage change formatting:
 *   |v| >= 100  -> 1 decimal, grouped (+177,785.1%)
 *   1 <= |v| < 100 -> 2 decimals, trimmed (-99.94%, +12.4%, -3.2%)
 *   |v| < 1     -> significant digits; never rounds a meaningful value to 0%
 */
export function formatPercent(p: number | undefined | null): string {
  if (!isFiniteNumber(p)) return "";
  if (p === 0) return "0%";
  const sign = p > 0 ? "+" : "-";
  const abs = Math.abs(p);
  let body: string;
  if (abs >= 100) {
    body = trimZeros(abs.toLocaleString("en-US", { maximumFractionDigits: 1 }));
  } else if (abs >= 1) {
    body = trimZeros(abs.toFixed(2));
  } else {
    const decimals = Math.min(8, Math.max(2, Math.ceil(-Math.log10(abs)) + 2));
    body = abs.toFixed(decimals);
    if (parseFloat(body) === 0) {
      body = abs.toExponential(2);
    } else {
      body = trimZeros(body);
    }
  }
  return sign + body + "%";
}

/** Short time for "last updated" indicators. */
export function formatTime(ts: number | null): string {
  if (!isFiniteNumber(ts)) return "";
  return new Date(ts).toLocaleTimeString("en-US", { hour12: false });
}
