import { createServerFn } from "@tanstack/react-start";
import {
  CLUSTER_MS,
  COHORT_SCAN,
  ENTRY_DIRS,
  HLP,
  MAX_DRAWDOWN,
  MAX_EQUITY,
  MIN_EQUITY,
  MIN_FILLS_30D,
  MIN_MONTH_ROI,
  MIN_NOTIONAL,
  MIN_PCT_EQUITY,
  PERSIST_RATIO,
  SIGNAL_WINDOW_MS,
  maxDrawdown,
  symbolOf,
  type Position,
  type Signal,
  type Side,
  type Wallet,
} from "@/lib/hl/logic";

const INFO = "https://api.hyperliquid.xyz/info";
const STATS = "https://stats-data.hyperliquid.xyz/Mainnet/leaderboard";
const COHORT_TTL = 10 * 60 * 1000;
const FILL_TTL = 15_000;

type RawFill = {
  coin?: string;
  px?: string;
  sz?: string;
  side?: string;
  time?: number;
  dir?: string;
  crossed?: boolean;
  tid?: number | string;
};

type Pos = {
  szi: number;
  leverage: number | null;
  entryPx: number;
  upnl: number;
  value: number;
};

type Bag = {
  cohort?: { at: number; wallets: Wallet[]; pool: number };
  fills: Map<string, { at: number; fills: RawFill[] }>;
  states: Map<string, { at: number; equity: number; positions: Map<string, Pos> }>;
};

const bag: Bag = ((globalThis as { __hlBag?: Bag }).__hlBag ??= {
  fills: new Map(),
  states: new Map(),
});

type Perf = { pnl?: string; roi?: string; vlm?: string };

function num(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

async function postInfo(payload: unknown): Promise<unknown> {
  let last = "info";
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(INFO, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25_000),
    });
    if (res.status === 429) {
      last = "429";
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`Hyperliquid ${res.status}`);
    return res.json();
  }
  throw new Error(last === "429" ? "Hyperliquid đang giới hạn tần suất" : "Hyperliquid lỗi");
}

function windows(hist: unknown): Record<string, { accountValueHistory?: [number, string][] }> {
  const out: Record<string, { accountValueHistory?: [number, string][] }> = {};
  if (Array.isArray(hist)) {
    for (const pair of hist) {
      if (Array.isArray(pair) && typeof pair[0] === "string" && pair[1] && typeof pair[1] === "object") {
        out[pair[0]] = pair[1] as { accountValueHistory?: [number, string][] };
      }
    }
    return out;
  }
  if (hist && typeof hist === "object") return hist as typeof out;
  return out;
}

async function loadFills(address: string): Promise<RawFill[]> {
  const hit = bag.fills.get(address);
  if (hit && Date.now() - hit.at < FILL_TTL) return hit.fills;
  const data = await postInfo({ type: "userFills", user: address });
  const fills = Array.isArray(data) ? (data as RawFill[]) : [];
  bag.fills.set(address, { at: Date.now(), fills });
  return fills;
}

async function loadState(address: string): Promise<{ equity: number; positions: Map<string, Pos> }> {
  const hit = bag.states.get(address);
  if (hit && Date.now() - hit.at < FILL_TTL) {
    return { equity: hit.equity, positions: hit.positions };
  }
  const data = await postInfo({ type: "clearinghouseState", user: address });
  const obj = (data ?? {}) as {
    marginSummary?: { accountValue?: string };
    assetPositions?: {
      position?: {
        coin?: string;
        szi?: string;
        entryPx?: string;
        leverage?: { value?: number | string };
        unrealizedPnl?: string;
        positionValue?: string;
      };
    }[];
  };
  const positions = new Map<string, Pos>();
  for (const ap of obj.assetPositions ?? []) {
    const p = ap.position;
    if (!p?.coin) continue;
    const szi = num(p.szi);
    if (szi === 0) continue;
    const lev = num(p.leverage?.value);
    positions.set(p.coin, {
      szi,
      leverage: lev > 0 ? lev : null,
      entryPx: num(p.entryPx),
      upnl: num(p.unrealizedPnl),
      value: num(p.positionValue),
    });
  }
  const equity = num(obj.marginSummary?.accountValue);
  bag.states.set(address, { at: Date.now(), equity, positions });
  return { equity, positions };
}

type Cluster = {
  coin: string;
  side: Side;
  dir: string;
  px: number;
  sz: number;
  notional: number;
  time: number;
  n: number;
  tid: string;
};

function clustersFor(fills: RawFill[], equity: number, now: number): { clusters: Cluster[]; rawPass: number } {
  const rows: {
    coin: string;
    side: Side;
    dir: string;
    px: number;
    sz: number;
    notional: number;
    time: number;
    tid: string;
  }[] = [];
  for (const f of fills) {
    const dir = f.dir ?? "";
    if (!ENTRY_DIRS.has(dir) || !f.crossed) continue;
    const coin = f.coin ?? "";
    if (!coin || coin.startsWith("@")) continue;
    const time = num(f.time);
    if (now - time > SIGNAL_WINDOW_MS) continue;
    const px = num(f.px);
    const sz = num(f.sz);
    const notional = px * sz;
    if (notional < MIN_NOTIONAL || equity <= 0 || notional / equity < MIN_PCT_EQUITY) continue;
    rows.push({
      coin,
      side: f.side === "B" ? "LONG" : "SHORT",
      dir,
      px,
      sz,
      notional,
      time,
      tid: String(f.tid ?? time),
    });
  }
  rows.sort((a, b) => a.time - b.time);
  const clusters: Cluster[] = [];
  for (const row of rows) {
    const prev = clusters[clusters.length - 1];
    if (
      prev &&
      prev.coin === row.coin &&
      prev.side === row.side &&
      row.time - prev.time <= CLUSTER_MS
    ) {
      const notional = prev.notional + row.notional;
      const sz = prev.sz + row.sz;
      prev.px = sz > 0 ? (prev.px * prev.sz + row.px * row.sz) / sz : row.px;
      prev.sz = sz;
      prev.notional = notional;
      prev.time = row.time;
      prev.dir = row.dir;
      prev.n += 1;
    } else {
      clusters.push({ ...row, n: 1 });
    }
  }
  return { clusters, rawPass: rows.length };
}

function toSignals(
  address: string,
  equity: number,
  clusters: Cluster[],
  positions: Map<string, Pos>,
): Signal[] {
  const latest = new Map<string, Signal>();
  for (const c of clusters) {
    const pos = positions.get(c.coin);
    if (!pos || pos.szi === 0) continue;
    const wantLong = c.side === "LONG";
    if (pos.szi > 0 !== wantLong) continue;
    if (Math.abs(pos.szi) < PERSIST_RATIO * c.sz) continue;
    const hip3 = c.coin.includes(":");
    const signal: Signal = {
      id: `${address}:${c.tid}`,
      address,
      coin: c.coin,
      symbol: symbolOf(c.coin),
      hip3,
      side: c.side,
      dir: c.dir,
      px: c.px,
      sz: c.sz,
      notional: c.notional,
      pctEquity: equity > 0 ? c.notional / equity : 0,
      fills: c.n,
      time: c.time,
      leverage: pos.leverage,
      positionSz: pos.szi,
    };
    const key = `${c.coin}:${c.side}`;
    const prev = latest.get(key);
    if (!prev || signal.time >= prev.time) latest.set(key, signal);
  }
  return [...latest.values()];
}

async function signalsFor(address: string, equity: number, now: number) {
  const [fills, state] = await Promise.all([loadFills(address), loadState(address)]);
  const { clusters, rawPass } = clustersFor(fills, equity, now);
  const signals = toSignals(address, equity, clusters, state.positions);
  return { signals, rawPass, liveEquity: state.equity, positions: state.positions };
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      out[idx] = await fn(items[idx]!);
    }
  });
  await Promise.all(workers);
  return out;
}

const ADDR = /^0x[a-f0-9]{40}$/;

function parseFresh(input: { fresh?: boolean } | undefined) {
  return { fresh: input?.fresh === true };
}

function parseAddresses(input: { addresses?: string[] } | undefined, max: number) {
  const raw = input?.addresses;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > max) {
    throw new Error("Danh sách ví không hợp lệ");
  }
  const addresses = raw.map((a) => {
    const x = String(a).toLowerCase();
    if (!ADDR.test(x)) throw new Error("Địa chỉ ví không hợp lệ");
    return x;
  });
  return { addresses };
}

function parseTape(input: { wallets?: { address?: string; equity?: number }[] } | undefined) {
  const raw = input?.wallets;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 8) {
    throw new Error("Chọn từ 1 đến 8 ví");
  }
  const wallets = raw.map((w) => {
    const address = String(w?.address ?? "").toLowerCase();
    const equity = Number(w?.equity);
    if (!ADDR.test(address) || !(equity > 0) || equity > 1e12) {
      throw new Error("Ví hoặc equity không hợp lệ");
    }
    return { address, equity };
  });
  return { wallets };
}

export const getCohort = createServerFn({ method: "POST" })
  .validator(parseFresh)
  .handler(async ({ data }) => {
    const hit = bag.cohort;
    if (!data.fresh && hit && Date.now() - hit.at < COHORT_TTL) {
      return { wallets: hit.wallets, pool: hit.pool, fetchedAt: hit.at };
    }
    const res = await fetch(STATS, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error("Không đọc được leaderboard Hyperliquid");
    const body = (await res.json()) as {
      leaderboardRows?: {
        ethAddress?: string;
        accountValue?: string;
        displayName?: string | null;
        windowPerformances?: [string, Perf][];
      }[];
    };
    const wallets: Wallet[] = [];
    for (const row of body.leaderboardRows ?? []) {
      const address = (row.ethAddress ?? "").toLowerCase();
      if (!address || address === HLP) continue;
      const equity = num(row.accountValue);
      if (equity < MIN_EQUITY || equity > MAX_EQUITY) continue;
      const perf = new Map<string, Perf>();
      for (const pair of row.windowPerformances ?? []) {
        if (Array.isArray(pair)) perf.set(pair[0], pair[1] ?? {});
      }
      const month = perf.get("month") ?? {};
      const all = perf.get("allTime") ?? {};
      const day = perf.get("day") ?? {};
      const week = perf.get("week") ?? {};
      const roiMonth = num(month.roi);
      if (roiMonth < MIN_MONTH_ROI) continue;
      const pnlAll = num(all.pnl);
      if (pnlAll <= 0) continue;
      const name = row.displayName?.trim() ? row.displayName.trim().slice(0, 32) : null;
      wallets.push({
        address,
        name,
        equity,
        roiDay: num(day.roi),
        roiWeek: num(week.roi),
        roiMonth,
        roiAll: num(all.roi),
        pnlDay: num(day.pnl),
        pnlMonth: num(month.pnl),
        pnlAll,
        vlmDay: num(day.vlm),
        vlmMonth: num(month.vlm),
      });
    }
    wallets.sort((a, b) => b.roiMonth - a.roiMonth);
    const pool = wallets.length;
    bag.cohort = { at: Date.now(), wallets, pool };
    return { wallets, pool, fetchedAt: bag.cohort.at };
  });

export const getTape = createServerFn({ method: "POST" })
  .validator(parseTape)
  .handler(async ({ data }) => {
    const now = Date.now();
    const parts = await mapPool(data.wallets, 4, async (w) => {
      try {
        const r = await signalsFor(w.address, w.equity, now);
        return { signals: r.signals, rawPass: r.rawPass };
      } catch {
        return { signals: [] as Signal[], rawPass: 0 };
      }
    });
    const signals = parts
      .flatMap((p) => p.signals)
      .sort((a, b) => b.time - a.time)
      .slice(0, 40);
    const rawPass = parts.reduce((n, p) => n + p.rawPass, 0);
    return { signals, rawPass, at: now };
  });

export const getWallet = createServerFn({ method: "POST" })
  .validator((input: { address?: string; equity?: number } | undefined) => {
    const address = String(input?.address ?? "").toLowerCase();
    const equity = Number(input?.equity);
    if (!ADDR.test(address)) throw new Error("Địa chỉ ví không hợp lệ");
    return { address, equity: equity > 0 && equity <= 1e12 ? equity : 0 };
  })
  .handler(async ({ data }) => {
    const now = Date.now();
    const [state, fills] = await Promise.all([loadState(data.address), loadFills(data.address)]);
    const equity = data.equity > 0 ? data.equity : state.equity;
    const { clusters } = clustersFor(fills, equity, now);
    const signals =
      equity > 0
        ? toSignals(data.address, equity, clusters, state.positions).sort((a, b) => b.time - a.time)
        : [];
    const positions: Position[] = [...state.positions.entries()].map(([coin, p]) => ({
      coin,
      symbol: symbolOf(coin),
      szi: p.szi,
      entryPx: p.entryPx,
      leverage: p.leverage,
      upnl: p.upnl,
      value: p.value,
    }));
    positions.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
    return { positions, signals, liveEquity: state.equity, at: now };
  });

export type TightenRow = {
  address: string;
  ok: boolean;
  reason: "vault" | "drawdown" | "fills" | "error" | null;
  dd: number | null;
  fills30: number | null;
};

export const tightenCohort = createServerFn({ method: "POST" })
  .validator((input: { addresses?: string[] } | undefined) => parseAddresses(input, COHORT_SCAN))
  .handler(async ({ data }) => {
    const start = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const rows = await mapPool(data.addresses, 3, async (address): Promise<TightenRow> => {
      try {
        const vault = await postInfo({ type: "vaultDetails", vaultAddress: address });
        if (vault) return { address, ok: false, reason: "vault", dd: null, fills30: null };
        const hist = await postInfo({ type: "portfolio", user: address });
        const series = windows(hist).month?.accountValueHistory ?? [];
        const dd = series.length ? maxDrawdown(series) : 0;
        if (dd > MAX_DRAWDOWN) {
          return { address, ok: false, reason: "drawdown", dd, fills30: null };
        }
        const fills = await postInfo({
          type: "userFillsByTime",
          user: address,
          startTime: start,
        });
        const fills30 = Array.isArray(fills) ? fills.length : 0;
        if (fills30 < MIN_FILLS_30D) {
          return { address, ok: false, reason: "fills", dd, fills30 };
        }
        return { address, ok: true, reason: null, dd, fills30 };
      } catch {
        return { address, ok: false, reason: "error", dd: null, fills30: null };
      }
    });
    return { rows, scanned: rows.length };
  });
