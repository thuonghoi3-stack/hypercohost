import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { f as maxDrawdown, g as symbolOf, t as ENTRY_DIRS } from "./logic-BoNzcqaj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/api-CPJWCzRt.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var INFO = "https://api.hyperliquid.xyz/info";
var STATS = "https://stats-data.hyperliquid.xyz/Mainnet/leaderboard";
var COHORT_TTL = 6e5;
var FILL_TTL = 15e3;
var bag = globalThis.__hlBag ??= {
	fills: /* @__PURE__ */ new Map(),
	states: /* @__PURE__ */ new Map()
};
function num(v) {
	const n = typeof v === "number" ? v : Number(v);
	return Number.isFinite(n) ? n : 0;
}
async function postInfo(payload) {
	let last = "info";
	for (let attempt = 0; attempt < 3; attempt++) {
		const res = await fetch(INFO, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify(payload),
			signal: AbortSignal.timeout(25e3)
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
function windows(hist) {
	const out = {};
	if (Array.isArray(hist)) {
		for (const pair of hist) if (Array.isArray(pair) && typeof pair[0] === "string" && pair[1] && typeof pair[1] === "object") out[pair[0]] = pair[1];
		return out;
	}
	if (hist && typeof hist === "object") return hist;
	return out;
}
async function loadFills(address) {
	const hit = bag.fills.get(address);
	if (hit && Date.now() - hit.at < FILL_TTL) return hit.fills;
	const data = await postInfo({
		type: "userFills",
		user: address
	});
	const fills = Array.isArray(data) ? data : [];
	bag.fills.set(address, {
		at: Date.now(),
		fills
	});
	return fills;
}
async function loadState(address) {
	const hit = bag.states.get(address);
	if (hit && Date.now() - hit.at < FILL_TTL) return {
		equity: hit.equity,
		positions: hit.positions
	};
	const obj = await postInfo({
		type: "clearinghouseState",
		user: address
	}) ?? {};
	const positions = /* @__PURE__ */ new Map();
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
			value: num(p.positionValue)
		});
	}
	const equity = num(obj.marginSummary?.accountValue);
	bag.states.set(address, {
		at: Date.now(),
		equity,
		positions
	});
	return {
		equity,
		positions
	};
}
function clustersFor(fills, equity, now) {
	const rows = [];
	for (const f of fills) {
		const dir = f.dir ?? "";
		if (!ENTRY_DIRS.has(dir) || !f.crossed) continue;
		const coin = f.coin ?? "";
		if (!coin || coin.startsWith("@")) continue;
		const time = num(f.time);
		if (now - time > 1296e5) continue;
		const px = num(f.px);
		const sz = num(f.sz);
		const notional = px * sz;
		if (notional < 500 || equity <= 0 || notional / equity < .02) continue;
		rows.push({
			coin,
			side: f.side === "B" ? "LONG" : "SHORT",
			dir,
			px,
			sz,
			notional,
			time,
			tid: String(f.tid ?? time)
		});
	}
	rows.sort((a, b) => a.time - b.time);
	const clusters = [];
	for (const row of rows) {
		const prev = clusters[clusters.length - 1];
		if (prev && prev.coin === row.coin && prev.side === row.side && row.time - prev.time <= 9e4) {
			const notional = prev.notional + row.notional;
			const sz = prev.sz + row.sz;
			prev.px = sz > 0 ? (prev.px * prev.sz + row.px * row.sz) / sz : row.px;
			prev.sz = sz;
			prev.notional = notional;
			prev.time = row.time;
			prev.dir = row.dir;
			prev.n += 1;
		} else clusters.push({
			...row,
			n: 1
		});
	}
	return {
		clusters,
		rawPass: rows.length
	};
}
function toSignals(address, equity, clusters, positions) {
	const latest = /* @__PURE__ */ new Map();
	for (const c of clusters) {
		const pos = positions.get(c.coin);
		if (!pos || pos.szi === 0) continue;
		const wantLong = c.side === "LONG";
		if (pos.szi > 0 !== wantLong) continue;
		if (Math.abs(pos.szi) < .5 * c.sz) continue;
		const hip3 = c.coin.includes(":");
		const signal = {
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
			positionSz: pos.szi
		};
		const key = `${c.coin}:${c.side}`;
		const prev = latest.get(key);
		if (!prev || signal.time >= prev.time) latest.set(key, signal);
	}
	return [...latest.values()];
}
async function signalsFor(address, equity, now) {
	const [fills, state] = await Promise.all([loadFills(address), loadState(address)]);
	const { clusters, rawPass } = clustersFor(fills, equity, now);
	return {
		signals: toSignals(address, equity, clusters, state.positions),
		rawPass,
		liveEquity: state.equity,
		positions: state.positions
	};
}
async function mapPool(items, limit, fn) {
	const out = new Array(items.length);
	let cursor = 0;
	const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (cursor < items.length) {
			const idx = cursor++;
			out[idx] = await fn(items[idx]);
		}
	});
	await Promise.all(workers);
	return out;
}
var ADDR = /^0x[a-f0-9]{40}$/;
function parseFresh(input) {
	return { fresh: input?.fresh === true };
}
function parseAddresses(input, max) {
	const raw = input?.addresses;
	if (!Array.isArray(raw) || raw.length === 0 || raw.length > max) throw new Error("Danh sách ví không hợp lệ");
	return { addresses: raw.map((a) => {
		const x = String(a).toLowerCase();
		if (!ADDR.test(x)) throw new Error("Địa chỉ ví không hợp lệ");
		return x;
	}) };
}
function parseTape(input) {
	const raw = input?.wallets;
	if (!Array.isArray(raw) || raw.length === 0 || raw.length > 8) throw new Error("Chọn từ 1 đến 8 ví");
	return { wallets: raw.map((w) => {
		const address = String(w?.address ?? "").toLowerCase();
		const equity = Number(w?.equity);
		if (!ADDR.test(address) || !(equity > 0) || equity > 0xe8d4a51000) throw new Error("Ví hoặc equity không hợp lệ");
		return {
			address,
			equity
		};
	}) };
}
var getCohort_createServerFn_handler = createServerRpc({
	id: "dd2cef804b4023f097a763d620006b57bf065ddd7644a28907893f9746ba111e",
	name: "getCohort",
	filename: "src/lib/hl/api.ts"
}, (opts) => getCohort.__executeServer(opts));
var getCohort = createServerFn({ method: "POST" }).validator(parseFresh).handler(getCohort_createServerFn_handler, async ({ data }) => {
	const hit = bag.cohort;
	if (!data.fresh && hit && Date.now() - hit.at < COHORT_TTL) return {
		wallets: hit.wallets,
		pool: hit.pool,
		fetchedAt: hit.at
	};
	const res = await fetch(STATS, { signal: AbortSignal.timeout(6e4) });
	if (!res.ok) throw new Error("Không đọc được leaderboard Hyperliquid");
	const body = await res.json();
	const wallets = [];
	for (const row of body.leaderboardRows ?? []) {
		const address = (row.ethAddress ?? "").toLowerCase();
		if (!address || address === "0xdfc24b077bc1425ad1dea75bcb6f8158e10df303") continue;
		const equity = num(row.accountValue);
		if (equity < 5e4 || equity > 1e8) continue;
		const perf = /* @__PURE__ */ new Map();
		for (const pair of row.windowPerformances ?? []) if (Array.isArray(pair)) perf.set(pair[0], pair[1] ?? {});
		const month = perf.get("month") ?? {};
		const all = perf.get("allTime") ?? {};
		const day = perf.get("day") ?? {};
		const week = perf.get("week") ?? {};
		const roiMonth = num(month.roi);
		if (roiMonth < .1) continue;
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
			vlmMonth: num(month.vlm)
		});
	}
	wallets.sort((a, b) => b.roiMonth - a.roiMonth);
	const pool = wallets.length;
	bag.cohort = {
		at: Date.now(),
		wallets,
		pool
	};
	return {
		wallets,
		pool,
		fetchedAt: bag.cohort.at
	};
});
var getTape_createServerFn_handler = createServerRpc({
	id: "e58c093049fef159b5131a513a8b534e96ec24adaba117c5409cf7c708dbe487",
	name: "getTape",
	filename: "src/lib/hl/api.ts"
}, (opts) => getTape.__executeServer(opts));
var getTape = createServerFn({ method: "POST" }).validator(parseTape).handler(getTape_createServerFn_handler, async ({ data }) => {
	const now = Date.now();
	const parts = await mapPool(data.wallets, 4, async (w) => {
		try {
			const r = await signalsFor(w.address, w.equity, now);
			return {
				signals: r.signals,
				rawPass: r.rawPass
			};
		} catch {
			return {
				signals: [],
				rawPass: 0
			};
		}
	});
	return {
		signals: parts.flatMap((p) => p.signals).sort((a, b) => b.time - a.time).slice(0, 40),
		rawPass: parts.reduce((n, p) => n + p.rawPass, 0),
		at: now
	};
});
var getWallet_createServerFn_handler = createServerRpc({
	id: "2ed5660b1f380dd7b5bafc5c0b05a4eb02f13760aa1cd8c0ac0bd4594fae085a",
	name: "getWallet",
	filename: "src/lib/hl/api.ts"
}, (opts) => getWallet.__executeServer(opts));
var getWallet = createServerFn({ method: "POST" }).validator((input) => {
	const address = String(input?.address ?? "").toLowerCase();
	const equity = Number(input?.equity);
	if (!ADDR.test(address)) throw new Error("Địa chỉ ví không hợp lệ");
	return {
		address,
		equity: equity > 0 && equity <= 0xe8d4a51000 ? equity : 0
	};
}).handler(getWallet_createServerFn_handler, async ({ data }) => {
	const now = Date.now();
	const [state, fills] = await Promise.all([loadState(data.address), loadFills(data.address)]);
	const equity = data.equity > 0 ? data.equity : state.equity;
	const { clusters } = clustersFor(fills, equity, now);
	const signals = equity > 0 ? toSignals(data.address, equity, clusters, state.positions).sort((a, b) => b.time - a.time) : [];
	const positions = [...state.positions.entries()].map(([coin, p]) => ({
		coin,
		symbol: symbolOf(coin),
		szi: p.szi,
		entryPx: p.entryPx,
		leverage: p.leverage,
		upnl: p.upnl,
		value: p.value
	}));
	positions.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
	return {
		positions,
		signals,
		liveEquity: state.equity,
		at: now
	};
});
var tightenCohort_createServerFn_handler = createServerRpc({
	id: "c21fb20e3cd59423e41a55959ef7d2bcef49cfb8d53e30089e60b7806683ed8c",
	name: "tightenCohort",
	filename: "src/lib/hl/api.ts"
}, (opts) => tightenCohort.__executeServer(opts));
var tightenCohort = createServerFn({ method: "POST" }).validator((input) => parseAddresses(input, 12)).handler(tightenCohort_createServerFn_handler, async ({ data }) => {
	const start = Date.now() - 2592e6;
	const rows = await mapPool(data.addresses, 3, async (address) => {
		try {
			if (await postInfo({
				type: "vaultDetails",
				vaultAddress: address
			})) return {
				address,
				ok: false,
				reason: "vault",
				dd: null,
				fills30: null
			};
			const series = windows(await postInfo({
				type: "portfolio",
				user: address
			})).month?.accountValueHistory ?? [];
			const dd = series.length ? maxDrawdown(series) : 0;
			if (dd > .35) return {
				address,
				ok: false,
				reason: "drawdown",
				dd,
				fills30: null
			};
			const fills = await postInfo({
				type: "userFillsByTime",
				user: address,
				startTime: start
			});
			const fills30 = Array.isArray(fills) ? fills.length : 0;
			if (fills30 < 200) return {
				address,
				ok: false,
				reason: "fills",
				dd,
				fills30
			};
			return {
				address,
				ok: true,
				reason: null,
				dd,
				fills30
			};
		} catch {
			return {
				address,
				ok: false,
				reason: "error",
				dd: null,
				fills30: null
			};
		}
	});
	return {
		rows,
		scanned: rows.length
	};
});
//#endregion
export { getCohort_createServerFn_handler, getTape_createServerFn_handler, getWallet_createServerFn_handler, tightenCohort_createServerFn_handler };
