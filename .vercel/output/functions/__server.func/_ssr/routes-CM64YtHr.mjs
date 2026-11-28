import { i as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { a as DialogOverlay, i as DialogDescription, n as DialogClose, o as DialogPortal, r as DialogContent, s as DialogTitle, t as Dialog } from "../_libs/@radix-ui/react-dialog+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { a as MIN_MONTH_ROI, c as fmtPx, d as fmtWhen, h as suggestWatch, i as MIN_EQUITY, l as fmtRoi, m as shortAddr, n as MAX_DRAWDOWN, o as MIN_PCT_EQUITY, p as relTime, r as MAX_EQUITY, s as fmtClock, u as fmtUsd } from "./logic-BoNzcqaj.mjs";
import { a as Check, i as Copy, r as RefreshCw, t as X } from "../_libs/lucide-react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CM64YtHr.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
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
var getCohort = createServerFn({ method: "POST" }).validator(parseFresh).handler(createSsrRpc("dd2cef804b4023f097a763d620006b57bf065ddd7644a28907893f9746ba111e"));
var getTape = createServerFn({ method: "POST" }).validator(parseTape).handler(createSsrRpc("e58c093049fef159b5131a513a8b534e96ec24adaba117c5409cf7c708dbe487"));
var getWallet = createServerFn({ method: "POST" }).validator((input) => {
	const address = String(input?.address ?? "").toLowerCase();
	const equity = Number(input?.equity);
	if (!ADDR.test(address)) throw new Error("Địa chỉ ví không hợp lệ");
	return {
		address,
		equity: equity > 0 && equity <= 0xe8d4a51000 ? equity : 0
	};
}).handler(createSsrRpc("2ed5660b1f380dd7b5bafc5c0b05a4eb02f13760aa1cd8c0ac0bd4594fae085a"));
var tightenCohort = createServerFn({ method: "POST" }).validator((input) => parseAddresses(input, 12)).handler(createSsrRpc("c21fb20e3cd59423e41a55959ef7d2bcef49cfb8d53e30089e60b7806683ed8c"));
var WATCH_KEY = "hl-cohort-watch-v1";
function tone(n) {
	if (n > 0) return "text-accent";
	if (n < 0) return "text-down";
	return "text-muted";
}
function Mark() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 16 16",
		className: "size-8 shrink-0",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "0.5",
				y: "0.5",
				width: "6.5",
				height: "6.5",
				rx: "1",
				className: "fill-line"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "9",
				y: "0.5",
				width: "6.5",
				height: "6.5",
				rx: "1",
				className: "fill-accent"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "0.5",
				y: "9",
				width: "6.5",
				height: "6.5",
				rx: "1",
				className: "fill-line"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "9",
				y: "9",
				width: "6.5",
				height: "6.5",
				rx: "1",
				className: "fill-line"
			})
		]
	});
}
function HlDesk() {
	const queryClient = useQueryClient();
	const [mounted, setMounted] = (0, import_react.useState)(false);
	const [now, setNow] = (0, import_react.useState)(null);
	const [tab, setTab] = (0, import_react.useState)("cohort");
	const [sort, setSort] = (0, import_react.useState)("roi");
	const [q, setQ] = (0, import_react.useState)("");
	const [limit, setLimit] = (0, import_react.useState)(24);
	const [onlyTight, setOnlyTight] = (0, import_react.useState)(false);
	const [side, setSide] = (0, import_react.useState)("ALL");
	const [watch, setWatch] = (0, import_react.useState)([]);
	const [watchReady, setWatchReady] = (0, import_react.useState)(false);
	const [open, setOpen] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(null);
	const [fresh, setFresh] = (0, import_react.useState)(0);
	const stored = (0, import_react.useRef)("empty");
	(0, import_react.useEffect)(() => {
		setMounted(true);
		try {
			const raw = localStorage.getItem(WATCH_KEY);
			const parsed = raw ? JSON.parse(raw) : null;
			if (Array.isArray(parsed)) {
				const next = parsed.filter((x) => typeof x === "string").slice(0, 8);
				if (next.length) {
					stored.current = "set";
					setWatch(next);
				}
			}
		} catch {
			stored.current = "empty";
		}
		setWatchReady(true);
		const tick = () => setNow(Date.now());
		tick();
		const id = window.setInterval(tick, 1e3);
		return () => window.clearInterval(id);
	}, []);
	const cohort = useQuery({
		queryKey: ["hl-cohort", fresh],
		enabled: mounted,
		staleTime: 48e4,
		queryFn: () => getCohort({ data: { fresh: fresh > 0 } })
	});
	const wallets = cohort.data?.wallets ?? [];
	const byAddr = (0, import_react.useMemo)(() => new Map(wallets.map((w) => [w.address, w])), [wallets]);
	const scanAddrs = (0, import_react.useMemo)(() => [...wallets].sort((a, b) => b.roiMonth - a.roiMonth).slice(0, 12).map((w) => w.address), [wallets]);
	(0, import_react.useEffect)(() => {
		if (!watchReady || !wallets.length || stored.current === "set") return;
		const next = suggestWatch(wallets);
		stored.current = "set";
		setWatch(next);
	}, [watchReady, wallets]);
	(0, import_react.useEffect)(() => {
		if (!watchReady || stored.current !== "set") return;
		localStorage.setItem(WATCH_KEY, JSON.stringify(watch));
	}, [watch, watchReady]);
	const watched = (0, import_react.useMemo)(() => watch.map((a) => byAddr.get(a)).filter((w) => Boolean(w)), [watch, byAddr]);
	const tape = useQuery({
		queryKey: ["hl-tape", watched.map((w) => `${w.address}:${Math.round(w.equity)}`).join("|")],
		enabled: mounted && watchReady && watched.length > 0,
		staleTime: 1e4,
		retry: 0,
		refetchInterval: 25e3,
		queryFn: () => getTape({ data: { wallets: watched.map((w) => ({
			address: w.address,
			equity: w.equity
		})) } })
	});
	const tight = useQuery({
		queryKey: ["hl-tight", scanAddrs],
		enabled: mounted && scanAddrs.length > 0 && (watched.length === 0 || tape.isFetched || tape.isError),
		staleTime: 18e5,
		retry: 0,
		queryFn: () => tightenCohort({ data: { addresses: scanAddrs } })
	});
	const tightByAddr = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const row of tight.data?.rows ?? []) map.set(row.address, row);
		return map;
	}, [tight.data]);
	const detail = useQuery({
		queryKey: [
			"hl-wallet",
			open,
			byAddr.get(open ?? "")?.equity ?? 0
		],
		enabled: mounted && Boolean(open),
		staleTime: 15e3,
		retry: 0,
		queryFn: () => getWallet({ data: {
			address: open ?? "",
			equity: byAddr.get(open ?? "")?.equity ?? 0
		} })
	});
	const shown = (0, import_react.useMemo)(() => {
		const query = q.trim().toLowerCase();
		let list = wallets;
		if (onlyTight) list = list.filter((w) => tightByAddr.get(w.address)?.ok);
		if (query) list = list.filter((w) => w.address.includes(query) || (w.name ?? "").toLowerCase().includes(query));
		return [...list].sort((a, b) => {
			if (sort === "vol") return b.vlmDay - a.vlmDay;
			if (sort === "pnl") return b.pnlMonth - a.pnlMonth;
			return b.roiMonth - a.roiMonth;
		});
	}, [
		wallets,
		q,
		sort,
		onlyTight,
		tightByAddr
	]);
	const signals = (tape.data?.signals ?? []).filter((s) => side === "ALL" || s.side === side);
	const kept = (tight.data?.rows ?? []).filter((r) => r.ok).length;
	function toggleWatch(address) {
		setWatch((prev) => {
			if (prev.includes(address)) return prev.filter((a) => a !== address);
			if (prev.length >= 8) return prev;
			return [...prev, address];
		});
	}
	async function copyAddr(address) {
		try {
			await navigator.clipboard.writeText(address);
			setCopied(address);
			window.setTimeout(() => setCopied((c) => c === address ? null : c), 1400);
		} catch {
			setCopied(null);
		}
	}
	const openWallet = open ? byAddr.get(open) : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-bg text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "sticky top-0 z-30 border-b border-line bg-bg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl items-center gap-3 px-4 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-balance text-base font-semibold leading-none",
								children: "HL COHORT"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 truncate text-xs text-muted",
								children: "Ví top Hyperliquid · lệnh taker còn vị thế"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "inline-flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg",
							onClick: () => {
								setFresh((n) => n + 1);
								queryClient.invalidateQueries({ queryKey: ["hl-tape"] });
							},
							"aria-label": "Tải lại leaderboard",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: cohort.isFetching ? "size-4 animate-pulse" : "size-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-sm tabular-nums",
								children: now ? fmtClock(now) : "––:––:––"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: "Giờ VN"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "mx-auto max-w-6xl px-4 py-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "max-w-2xl text-pretty text-sm text-muted",
						children: [
							"Cùng ngưỡng với bot cohort: equity ",
							fmtUsd(MIN_EQUITY),
							"–",
							fmtUsd(MAX_EQUITY),
							", ROI tháng ≥",
							" ",
							fmtRoi(MIN_MONTH_ROI).replace("+", ""),
							", PnL all-time dương. Tape bỏ lệnh maker, lệnh dưới",
							" ",
							fmtUsd(500),
							" hoặc dưới ",
							MIN_PCT_EQUITY * 100,
							"% equity."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 flex rounded-xl bg-surface p-1",
						role: "tablist",
						children: [
							["cohort", "Cohort"],
							["tape", `Tape${tape.data ? ` ${signals.length}` : ""}`],
							["rules", "Luật"]
						].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": tab === id,
							onClick: () => setTab(id),
							className: `min-h-11 flex-1 rounded-lg px-2 text-sm font-medium ${tab === id ? "bg-accent text-accent-ink" : "text-muted"}`,
							children: label
						}, id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: tab === "rules" ? "hidden" : "mt-4 lg:grid lg:grid-cols-2 lg:gap-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: tab === "tape" ? "hidden lg:block" : "",
							"aria-label": "Cohort",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										["roi", "ROI tháng"],
										["vol", "Vol hôm nay"],
										["pnl", "PnL tháng"]
									].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setSort(id);
											setLimit(24);
										},
										className: `min-h-11 rounded-lg px-3 text-sm ${sort === id ? "bg-accent text-accent-ink" : "bg-surface text-muted"}`,
										children: label
									}, id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "mt-3 block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "sr-only",
										children: "Tìm ví"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: q,
										onChange: (e) => {
											setQ(e.target.value);
											setLimit(24);
										},
										placeholder: "Tìm địa chỉ hoặc tên",
										className: "h-11 w-full rounded-lg bg-surface px-3 text-sm text-fg outline-none ring-1 ring-line placeholder:text-muted focus:ring-accent"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 flex flex-wrap items-center gap-2 text-xs text-muted",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums",
											children: cohort.data ? `${cohort.data.pool.toLocaleString("vi-VN")} ví qua ngưỡng thô` : "Đang đọc leaderboard"
										}),
										cohort.data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "tabular-nums",
											children: ["· ", fmtWhen(cohort.data.fetchedAt)]
										}) : null,
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setOnlyTight((v) => !v),
											disabled: !tight.data,
											className: `min-h-11 rounded-lg px-3 text-sm disabled:opacity-60 ${onlyTight ? "bg-accent text-accent-ink" : "text-muted"}`,
											children: tight.isFetching ? "Đang siết…" : tight.data ? `Đạt siết ${kept}/${tight.data.scanned}` : "Siết DD + fill"
										})
									]
								}),
								cohort.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-sm text-down",
									role: "alert",
									children: "Không tải được leaderboard. Bấm tải lại."
								}) : null,
								cohort.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingRows, {}) : null,
								!cohort.isPending && shown.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-6 text-sm text-muted",
									children: "Không có ví khớp bộ lọc này."
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-2 divide-y divide-line",
									children: shown.slice(0, limit).map((w, i) => {
										const row = tightByAddr.get(w.address);
										const on = watch.includes(w.address);
										const full = !on && watch.length >= 8;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
											className: "py-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setOpen(w.address),
													className: "min-w-0 flex-1 text-left",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-baseline justify-between gap-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "min-w-0 truncate font-mono text-sm",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "mr-2 text-muted tabular-nums",
																	children: String(i + 1).padStart(2, "0")
																}), w.name ?? shortAddr(w.address)]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: `shrink-0 font-mono text-base font-medium tabular-nums ${tone(w.roiMonth)}`,
																children: fmtRoi(w.roiMonth)
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "mt-1 truncate text-xs text-muted",
															children: [
																w.name ? `${shortAddr(w.address)} · ` : "",
																"equity ",
																fmtUsd(w.equity),
																" · vol ngày ",
																fmtUsd(w.vlmDay)
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "mt-1 text-xs text-muted",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: tone(w.roiDay),
																	children: ["ngày ", fmtRoi(w.roiDay)]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "mx-1",
																	children: "·"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: tone(w.roiWeek),
																	children: ["tuần ", fmtRoi(w.roiWeek)]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "mx-1",
																	children: "·"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: tone(w.pnlMonth),
																	children: ["PnL ", fmtUsd(w.pnlMonth, true)]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TightNote, {
															row,
															extreme: w.roiMonth > 5
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex shrink-0 flex-col gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														"aria-label": "Chép địa chỉ",
														onClick: () => void copyAddr(w.address),
														className: "inline-flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg",
														children: copied === w.address ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4 text-accent" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-4" })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														"aria-pressed": on,
														disabled: full,
														onClick: () => toggleWatch(w.address),
														className: `min-h-11 rounded-lg px-2 text-xs font-medium ${on ? "bg-accent text-accent-ink" : "bg-surface text-fg"} disabled:opacity-40`,
														children: on ? "Đang xem" : "Theo dõi"
													})]
												})]
											})
										}, w.address);
									})
								}),
								shown.length > limit ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setLimit((n) => n + 24),
									className: "mt-2 min-h-11 w-full rounded-lg bg-surface text-sm text-fg",
									children: ["Xem thêm ", Math.min(24, shown.length - limit)]
								}) : null
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: tab === "cohort" ? "hidden lg:block" : "",
							"aria-label": "Tape",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [[
										["ALL", "Tất cả"],
										["LONG", "Long"],
										["SHORT", "Short"]
									].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setSide(id),
										className: `min-h-11 rounded-lg px-3 text-sm ${side === id ? id === "SHORT" ? "bg-down text-bg" : "bg-accent text-accent-ink" : "bg-surface text-muted"}`,
										children: label
									}, id)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											const next = suggestWatch(wallets);
											stored.current = "set";
											setWatch(next);
										},
										className: "min-h-11 rounded-lg px-3 text-sm text-muted",
										disabled: !wallets.length,
										children: "Gợi ý lại"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-3 text-pretty text-xs text-muted",
									children: [
										"Đang quét ",
										watched.length,
										"/8 ví. Gợi ý ưu tiên equity ≤ $3M và ROI tháng ≤ 500% — ví quá lớn hiếm khi có một fill ≥ 2% equity. Cập nhật mỗi 25 giây."
									]
								}),
								watch.length > watched.length && wallets.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 text-xs text-muted",
									children: [watch.length - watched.length, " ví đã lưu không còn trong cohort lần này."]
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-3 flex gap-2 overflow-x-auto",
									children: watch.map((address) => {
										const w = byAddr.get(address);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => toggleWatch(address),
											className: "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-surface px-3 font-mono text-xs",
											children: [
												w?.name ?? shortAddr(address),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
													className: "size-3 text-muted",
													"aria-hidden": "true"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "sr-only",
													children: "Bỏ theo dõi"
												})
											]
										}, address);
									})
								}),
								tape.isPending && watched.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingRows, {}) : null,
								tape.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-sm text-down",
									role: "alert",
									children: "Không đọc được fill. Thử lại sau ít giây."
								}) : null,
								tape.data && signals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-6 text-pretty text-sm text-muted",
									children: tape.data.signals.length > 0 ? "Không có lệnh chiều này trong cửa sổ vừa quét." : tape.data.rawPass > 0 ? `${tape.data.rawPass} fill đạt ngưỡng tiền, nhưng vị thế đã đóng hoặc còn dưới 50% khối lượng fill.` : "Chưa có lệnh vào (taker) đạt $500 và 2% equity trong 36 giờ qua trên các ví đang xem."
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-2 divide-y divide-line",
									children: signals.map((s) => {
										const w = byAddr.get(s.address);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
											className: "py-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setOpen(s.address),
												className: "w-full text-left",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-baseline justify-between gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "min-w-0 truncate text-sm font-medium",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: `mr-2 inline-block rounded-md px-2 py-0.5 font-mono text-xs ${s.side === "LONG" ? "bg-accent text-accent-ink" : "bg-down text-bg"}`,
																	children: s.side
																}),
																s.symbol,
																s.hip3 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "ml-2 text-xs font-normal text-muted",
																	children: "HIP-3"
																}) : null
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "shrink-0 font-mono text-xs tabular-nums text-muted",
															children: now ? relTime(s.time, now) : fmtWhen(s.time)
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "mt-2 font-mono text-sm tabular-nums",
														children: [
															fmtUsd(s.notional),
															" · ",
															(s.pctEquity * 100).toFixed(1),
															"% equity · px ",
															fmtPx(s.px)
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "mt-1 text-xs text-muted",
														children: [
															w?.name ?? shortAddr(s.address),
															s.leverage ? ` · ${s.leverage}×` : "",
															" · ",
															s.dir,
															s.fills > 1 ? ` · ${s.fills} fill gộp` : "",
															" · còn vị thế"
														]
													})
												]
											})
										}, s.id);
									})
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: tab === "rules" ? "mt-4 max-w-2xl" : "hidden",
						"aria-label": "Luật lọc",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold",
								children: "Ngưỡng cohort"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "mt-2 space-y-2 text-sm text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Bỏ ví HLP và ví ngoài equity ",
										fmtUsd(MIN_EQUITY),
										" – ",
										fmtUsd(MAX_EQUITY),
										"."
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"ROI tháng ≥ ",
										fmtRoi(MIN_MONTH_ROI).replace("+", ""),
										". PnL all-time phải dương."
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Siết thêm trên ",
										12,
										" ví ROI cao nhất: bỏ vault, drawdown equity tháng ≤",
										" ",
										Math.round(MAX_DRAWDOWN * 100),
										"%, ít nhất ",
										200,
										" fill trong 30 ngày. Bot gốc quét rộng hơn; desk dừng ở ",
										12,
										" để không nghẽn API."
									] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mt-5 text-sm font-semibold",
								children: "Ngưỡng fill"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "mt-2 space-y-2 text-sm text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Chỉ Open Long, Open Short, đảo Long sang Short và Short sang Long. Lệnh đóng bị bỏ." }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Chỉ lệnh taker (crossed). Lệnh maker không tính là quyết định." }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Khối lượng ≥ ",
										fmtUsd(500),
										" và ≥ ",
										MIN_PCT_EQUITY * 100,
										"% equity trên leaderboard."
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Bỏ coin spot dạng @index. kPEPE và các k-coin map sang tên 1000 trên Binance." }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Fill cùng ví, cùng coin, cùng chiều trong 90 giây được gộp. Chỉ hiện nếu vị thế còn cùng chiều và ≥ 50% khối lượng cụm đó." })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-5 text-pretty text-xs text-muted",
								children: "Số liệu từ API công khai Hyperliquid, trễ hơn khớp lệnh thật. Không phải lời khuyên đầu tư."
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(open),
				onOpenChange: (next) => !next && setOpen(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "fixed inset-0 z-40 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "fixed inset-x-0 top-14 bottom-0 z-50 overflow-y-auto rounded-t-xl bg-surface px-4 pt-4 pb-8 shadow-card sm:inset-y-16 sm:right-4 sm:left-auto sm:w-96 sm:rounded-xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
									className: "truncate font-mono text-sm",
									children: openWallet?.name ?? (open ? shortAddr(open) : "")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
									className: "mt-1 truncate font-mono text-xs text-muted",
									children: open
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
								className: "inline-flex size-11 items-center justify-center rounded-lg text-muted",
								"aria-label": "Đóng",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
							})]
						}),
						openWallet ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 font-mono text-sm tabular-nums",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: tone(openWallet.roiMonth),
									children: fmtRoi(openWallet.roiMonth)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted",
									children: " tháng · "
								}),
								fmtUsd(openWallet.equity)
							]
						}) : null,
						detail.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 text-sm text-muted",
							children: "Đang đọc vị thế…"
						}) : null,
						detail.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 text-sm text-down",
							role: "alert",
							children: "Không đọc được ví này."
						}) : null,
						detail.data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted",
									children: [
										"Equity lúc này ",
										fmtUsd(detail.data.liveEquity),
										openWallet && Math.abs(detail.data.liveEquity - openWallet.equity) / openWallet.equity > .15 ? " · lệch leaderboard" : ""
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "mt-4 text-sm font-semibold",
									children: "Vị thế"
								}),
								detail.data.positions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm text-muted",
									children: "Không có vị thế perp đang mở."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-2 divide-y divide-line",
									children: detail.data.positions.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-baseline justify-between gap-3 py-2 text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "min-w-0 truncate",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: p.szi > 0 ? "text-accent" : "text-down",
													children: p.szi > 0 ? "LONG" : "SHORT"
												}),
												" ",
												p.symbol,
												p.leverage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-muted",
													children: [
														" · ",
														p.leverage,
														"×"
													]
												}) : null
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `shrink-0 font-mono tabular-nums ${tone(p.upnl)}`,
											children: fmtUsd(p.upnl, true)
										})]
									}, p.coin))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "mt-4 text-sm font-semibold",
									children: "Lệnh còn vị thế"
								}),
								detail.data.signals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm text-muted",
									children: "Không có cụm fill đạt ngưỡng còn mở."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-2 divide-y divide-line",
									children: detail.data.signals.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "py-2 text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: s.side === "LONG" ? "text-accent" : "text-down",
												children: s.side
											}),
											" ",
											s.symbol,
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-muted",
												children: [" · ", fmtUsd(s.notional)]
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-xs text-muted tabular-nums",
											children: fmtWhen(s.time)
										})]
									}, s.id))
								})
							]
						}) : null
					]
				})] })
			})
		]
	});
}
function TightNote({ row, extreme }) {
	if (!row && !extreme) return null;
	let label = extreme ? "ROI dị thường" : "";
	if (row?.ok) label = [
		"Đạt siết",
		row.dd == null ? "" : `DD ${Math.round(row.dd * 100)}%`,
		row.fills30 == null ? "" : `${row.fills30.toLocaleString("vi-VN")} fill`
	].filter(Boolean).join(" · ");
	else if (row?.reason === "vault") label = "Vault — bỏ";
	else if (row?.reason === "drawdown") label = `DD ${Math.round((row.dd ?? 0) * 100)}% — vượt 35%`;
	else if (row?.reason === "fills") label = `${row.fills30 ?? 0} fill/30d — dưới 200`;
	else if (row?.reason === "error") label = extreme ? "ROI dị thường · chưa siết được" : "Chưa siết được";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: `mt-1 text-xs ${row?.ok ? "text-accent" : "text-muted"}`,
		children: label
	});
}
function LoadingRows() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 space-y-3",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-1 overflow-hidden rounded-sm bg-surface",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hl-load h-full w-1/3 bg-accent" })
		}), Array.from({ length: 5 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 animate-pulse rounded-lg bg-surface" }, i))]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HlDesk, {});
}
//#endregion
export { Home as component };
