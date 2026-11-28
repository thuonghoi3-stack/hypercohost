export const MIN_EQUITY = 50_000;
export const MAX_EQUITY = 100_000_000;
export const MIN_MONTH_ROI = 0.1;
export const MAX_DRAWDOWN = 0.35;
export const MIN_FILLS_30D = 200;
export const COHORT_SCAN = 12;
export const MIN_NOTIONAL = 500;
export const MIN_PCT_EQUITY = 0.02;
export const PERSIST_RATIO = 0.5;
export const CLUSTER_MS = 90_000;
export const SIGNAL_WINDOW_MS = 36 * 60 * 60 * 1000;
export const HLP = "0xdfc24b077bc1425ad1dea75bcb6f8158e10df303";

export const ENTRY_DIRS = new Set([
  "Open Long",
  "Open Short",
  "Long > Short",
  "Short > Long",
]);

const COIN_MAP: Record<string, string> = {
  kPEPE: "1000PEPE",
  kSHIB: "1000SHIB",
  kDOGE: "1000DOGE",
  kBONK: "1000BONK",
  kFLOKI: "1000FLOKI",
  kLUNC: "1000LUNC",
  kXEC: "1000XEC",
  kSATS: "1000SATS",
  kRATS: "1000RATS",
};

export type Side = "LONG" | "SHORT";

export type Wallet = {
  address: string;
  name: string | null;
  equity: number;
  roiDay: number;
  roiWeek: number;
  roiMonth: number;
  roiAll: number;
  pnlDay: number;
  pnlMonth: number;
  pnlAll: number;
  vlmDay: number;
  vlmMonth: number;
};

export type Signal = {
  id: string;
  address: string;
  coin: string;
  symbol: string;
  hip3: boolean;
  side: Side;
  dir: string;
  px: number;
  sz: number;
  notional: number;
  pctEquity: number;
  fills: number;
  time: number;
  leverage: number | null;
  positionSz: number;
};

export type Position = {
  coin: string;
  symbol: string;
  szi: number;
  entryPx: number;
  leverage: number | null;
  upnl: number;
  value: number;
};

export function symbolOf(coin: string): string {
  if (coin.includes(":") || coin.startsWith("@")) return coin;
  const base = COIN_MAP[coin] ?? coin;
  return `${base}USDT`;
}

export function maxDrawdown(history: ReadonlyArray<readonly [number, string | number]>): number {
  let peak = 0;
  let worst = 0;
  for (const row of history) {
    const v = Number(row[1]);
    if (!Number.isFinite(v)) continue;
    peak = Math.max(peak, v);
    if (peak > 0) worst = Math.max(worst, (peak - v) / peak);
  }
  return worst;
}

export function suggestWatch(wallets: Wallet[], n = 6): string[] {
  const mid = wallets.filter(
    (w) => w.equity <= 3_000_000 && w.roiMonth <= 5 && w.vlmDay >= 20_000,
  );
  const pool = mid.length >= 3 ? mid : wallets.filter((w) => w.vlmDay > 0);
  return [...pool]
    .sort((a, b) => b.roiMonth - a.roiMonth)
    .slice(0, n)
    .map((w) => w.address);
}

export function fmtUsd(n: number, sign = false): string {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  const prefix = sign ? (n > 0 ? "+" : n < 0 ? "−" : "") : n < 0 ? "−" : "";
  const body = abs >= 1e3 ? `${compact(abs)}` : `$${abs.toFixed(0)}`;
  return `${prefix}${body}`;
}

function compact(abs: number): string {
  const [div, suffix] = abs >= 1e9 ? [1e9, "B"] : abs >= 1e6 ? [1e6, "M"] : [1e3, "K"];
  const v = abs / div;
  const digits = v >= 100 || (suffix === "K" && abs >= 10_000) ? 0 : v >= 10 ? 1 : 2;
  return `$${v.toFixed(digits)}${suffix}`;
}

export function fmtRoi(r: number): string {
  if (!Number.isFinite(r)) return "—";
  const pct = r * 100;
  const sign = pct > 0 ? "+" : "";
  if (Math.abs(pct) >= 100) return `${sign}${pct.toFixed(0)}%`;
  return `${sign}${pct.toFixed(1)}%`;
}

export function fmtPx(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
  if (n >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
  return n.toLocaleString("en-US", { maximumFractionDigits: 6 });
}

export function shortAddr(address: string): string {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function fmtClock(ms: number): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(ms);
}

export function fmtWhen(ms: number): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(ms);
}

export function relTime(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return `${s} giây`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} giờ`;
  return `${Math.floor(h / 24)} ngày`;
}
