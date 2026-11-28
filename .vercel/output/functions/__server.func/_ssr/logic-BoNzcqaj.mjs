//#region node_modules/.nitro/vite/services/ssr/assets/logic-BoNzcqaj.js
var MIN_EQUITY = 5e4;
var MAX_EQUITY = 1e8;
var MIN_MONTH_ROI = .1;
var MAX_DRAWDOWN = .35;
var MIN_PCT_EQUITY = .02;
var ENTRY_DIRS = /* @__PURE__ */ new Set([
	"Open Long",
	"Open Short",
	"Long > Short",
	"Short > Long"
]);
var COIN_MAP = {
	kPEPE: "1000PEPE",
	kSHIB: "1000SHIB",
	kDOGE: "1000DOGE",
	kBONK: "1000BONK",
	kFLOKI: "1000FLOKI",
	kLUNC: "1000LUNC",
	kXEC: "1000XEC",
	kSATS: "1000SATS",
	kRATS: "1000RATS"
};
function symbolOf(coin) {
	if (coin.includes(":") || coin.startsWith("@")) return coin;
	return `${COIN_MAP[coin] ?? coin}USDT`;
}
function maxDrawdown(history) {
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
function suggestWatch(wallets, n = 6) {
	const mid = wallets.filter((w) => w.equity <= 3e6 && w.roiMonth <= 5 && w.vlmDay >= 2e4);
	return [...mid.length >= 3 ? mid : wallets.filter((w) => w.vlmDay > 0)].sort((a, b) => b.roiMonth - a.roiMonth).slice(0, n).map((w) => w.address);
}
function fmtUsd(n, sign = false) {
	if (!Number.isFinite(n)) return "—";
	const abs = Math.abs(n);
	return `${sign ? n > 0 ? "+" : n < 0 ? "−" : "" : n < 0 ? "−" : ""}${abs >= 1e9 ? `$${(abs / 1e9).toFixed(2)}B` : abs >= 1e6 ? `$${(abs / 1e6).toFixed(2)}M` : abs >= 1e3 ? `$${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}K` : `$${abs.toFixed(0)}`}`;
}
function fmtRoi(r) {
	if (!Number.isFinite(r)) return "—";
	const pct = r * 100;
	const sign = pct > 0 ? "+" : "";
	if (Math.abs(pct) >= 100) return `${sign}${pct.toFixed(0)}%`;
	return `${sign}${pct.toFixed(1)}%`;
}
function fmtPx(n) {
	if (!Number.isFinite(n)) return "—";
	if (n >= 1e3) return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
	if (n >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
	return n.toLocaleString("en-US", { maximumFractionDigits: 6 });
}
function shortAddr(address) {
	if (address.length < 12) return address;
	return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
function fmtClock(ms) {
	return new Intl.DateTimeFormat("vi-VN", {
		timeZone: "Asia/Ho_Chi_Minh",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	}).format(ms);
}
function fmtWhen(ms) {
	return new Intl.DateTimeFormat("vi-VN", {
		timeZone: "Asia/Ho_Chi_Minh",
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit"
	}).format(ms);
}
function relTime(ms, now) {
	const s = Math.max(0, Math.round((now - ms) / 1e3));
	if (s < 60) return `${s} giây`;
	const m = Math.floor(s / 60);
	if (m < 60) return `${m} phút`;
	const h = Math.floor(m / 60);
	if (h < 48) return `${h} giờ`;
	return `${Math.floor(h / 24)} ngày`;
}
//#endregion
export { MIN_MONTH_ROI as a, fmtPx as c, fmtWhen as d, maxDrawdown as f, symbolOf as g, suggestWatch as h, MIN_EQUITY as i, fmtRoi as l, shortAddr as m, MAX_DRAWDOWN as n, MIN_PCT_EQUITY as o, relTime as p, MAX_EQUITY as r, fmtClock as s, ENTRY_DIRS as t, fmtUsd as u };
