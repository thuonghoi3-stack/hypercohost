import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Copy, RefreshCw, X } from "lucide-react";
import { getCohort, getTape, getWallet, tightenCohort, type TightenRow } from "@/lib/hl/api";
import {
  COHORT_SCAN,
  MAX_DRAWDOWN,
  MAX_EQUITY,
  MIN_EQUITY,
  MIN_FILLS_30D,
  MIN_MONTH_ROI,
  MIN_NOTIONAL,
  MIN_PCT_EQUITY,
  fmtClock,
  fmtPx,
  fmtRoi,
  fmtUsd,
  fmtWhen,
  relTime,
  shortAddr,
  suggestWatch,
  type Side,
  type Wallet,
} from "@/lib/hl/logic";

const WATCH_KEY = "hl-cohort-watch-v1";

type Tab = "cohort" | "tape" | "rules";
type Sort = "roi" | "vol" | "pnl";

function tone(n: number): string {
  if (n > 0) return "text-accent";
  if (n < 0) return "text-down";
  return "text-muted";
}

function Mark() {
  return (
    <svg viewBox="0 0 16 16" className="size-8 shrink-0" aria-hidden="true">
      <rect x="0.5" y="0.5" width="6.5" height="6.5" rx="1" className="fill-line" />
      <rect x="9" y="0.5" width="6.5" height="6.5" rx="1" className="fill-accent" />
      <rect x="0.5" y="9" width="6.5" height="6.5" rx="1" className="fill-line" />
      <rect x="9" y="9" width="6.5" height="6.5" rx="1" className="fill-line" />
    </svg>
  );
}

export function HlDesk() {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("cohort");
  const [sort, setSort] = useState<Sort>("roi");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(24);
  const [onlyTight, setOnlyTight] = useState(false);
  const [side, setSide] = useState<Side | "ALL">("ALL");
  const [watch, setWatch] = useState<string[]>([]);
  const [watchReady, setWatchReady] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [fresh, setFresh] = useState(0);
  const stored = useRef<"empty" | "set">("empty");

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem(WATCH_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      if (Array.isArray(parsed)) {
        const next = parsed.filter((x): x is string => typeof x === "string").slice(0, 8);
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
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const cohort = useQuery({
    queryKey: ["hl-cohort", fresh],
    enabled: mounted,
    staleTime: 8 * 60 * 1000,
    queryFn: () => getCohort({ data: { fresh: fresh > 0 } }),
  });

  const wallets = cohort.data?.wallets ?? [];
  const byAddr = useMemo(() => new Map(wallets.map((w) => [w.address, w])), [wallets]);

  const scanAddrs = useMemo(
    () => [...wallets].sort((a, b) => b.roiMonth - a.roiMonth).slice(0, COHORT_SCAN).map((w) => w.address),
    [wallets],
  );

  useEffect(() => {
    if (!watchReady || !wallets.length || stored.current === "set") return;
    const next = suggestWatch(wallets);
    stored.current = "set";
    setWatch(next);
  }, [watchReady, wallets]);

  useEffect(() => {
    if (!watchReady || stored.current !== "set") return;
    localStorage.setItem(WATCH_KEY, JSON.stringify(watch));
  }, [watch, watchReady]);

  const watched = useMemo(
    () => watch.map((a) => byAddr.get(a)).filter((w): w is Wallet => Boolean(w)),
    [watch, byAddr],
  );

  const tape = useQuery({
    queryKey: ["hl-tape", watched.map((w) => `${w.address}:${Math.round(w.equity)}`).join("|")],
    enabled: mounted && watchReady && watched.length > 0,
    staleTime: 10_000,
    retry: 0,
    refetchInterval: 25_000,
    queryFn: () =>
      getTape({
        data: { wallets: watched.map((w) => ({ address: w.address, equity: w.equity })) },
      }),
  });

  const tight = useQuery({
    queryKey: ["hl-tight", scanAddrs],
    enabled: mounted && scanAddrs.length > 0 && (watched.length === 0 || tape.isFetched || tape.isError),
    staleTime: 30 * 60 * 1000,
    retry: 0,
    queryFn: () => tightenCohort({ data: { addresses: scanAddrs } }),
  });

  const tightByAddr = useMemo(() => {
    const map = new Map<string, TightenRow>();
    for (const row of tight.data?.rows ?? []) map.set(row.address, row);
    return map;
  }, [tight.data]);

  const detail = useQuery({
    queryKey: ["hl-wallet", open, byAddr.get(open ?? "")?.equity ?? 0],
    enabled: mounted && Boolean(open),
    staleTime: 15_000,
    retry: 0,
    queryFn: () =>
      getWallet({
        data: { address: open ?? "", equity: byAddr.get(open ?? "")?.equity ?? 0 },
      }),
  });

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase();
    let list = wallets;
    if (onlyTight) list = list.filter((w) => tightByAddr.get(w.address)?.ok);
    if (query) {
      list = list.filter(
        (w) => w.address.includes(query) || (w.name ?? "").toLowerCase().includes(query),
      );
    }
    return [...list].sort((a, b) => {
      if (sort === "vol") return b.vlmDay - a.vlmDay;
      if (sort === "pnl") return b.pnlMonth - a.pnlMonth;
      return b.roiMonth - a.roiMonth;
    });
  }, [wallets, q, sort, onlyTight, tightByAddr]);

  const signals = (tape.data?.signals ?? []).filter((s) => side === "ALL" || s.side === side);
  const kept = (tight.data?.rows ?? []).filter((r) => r.ok).length;

  function toggleWatch(address: string) {
    setWatch((prev) => {
      if (prev.includes(address)) return prev.filter((a) => a !== address);
      if (prev.length >= 8) return prev;
      return [...prev, address];
    });
  }

  async function copyAddr(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(address);
      window.setTimeout(() => setCopied((c) => (c === address ? null : c)), 1400);
    } catch {
      setCopied(null);
    }
  }

  const openWallet = open ? byAddr.get(open) : undefined;

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Mark />
          <div className="min-w-0 flex-1">
            <h1 className="text-balance text-base font-semibold leading-none">HL COHORT</h1>
            <p className="mt-1 truncate text-xs text-muted">Ví top Hyperliquid · lệnh taker còn vị thế</p>
          </div>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg"
            onClick={() => {
              setFresh((n) => n + 1);
              void queryClient.invalidateQueries({ queryKey: ["hl-tape"] });
            }}
            aria-label="Tải lại leaderboard"
          >
            <RefreshCw className={cohort.isFetching ? "size-4 animate-pulse" : "size-4"} />
          </button>
          <div className="text-right">
            <p className="font-mono text-sm tabular-nums">{now ? fmtClock(now) : "––:––:––"}</p>
            <p className="text-xs text-muted">Giờ VN</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-4">
        <p className="max-w-2xl text-pretty text-sm text-muted">
          Cùng ngưỡng với bot cohort: equity {fmtUsd(MIN_EQUITY)}–{fmtUsd(MAX_EQUITY)}, ROI tháng ≥{" "}
          {fmtRoi(MIN_MONTH_ROI).replace("+", "")}, PnL all-time dương. Tape bỏ lệnh maker, lệnh dưới{" "}
          {fmtUsd(MIN_NOTIONAL)} hoặc dưới {MIN_PCT_EQUITY * 100}% equity.
        </p>

        <div className="mt-4 flex rounded-xl bg-surface p-1" role="tablist">
          {(
            [
              ["cohort", "Cohort"],
              ["tape", `Tape${tape.data ? ` ${signals.length}` : ""}`],
              ["rules", "Luật"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-11 flex-1 rounded-lg px-2 text-sm font-medium ${
                tab === id ? "bg-accent text-accent-ink" : "text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={tab === "rules" ? "hidden" : "mt-4 lg:grid lg:grid-cols-2 lg:gap-8"}>
          <section className={tab === "tape" ? "hidden lg:block" : ""} aria-label="Cohort">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["roi", "ROI tháng"],
                  ["vol", "Vol hôm nay"],
                  ["pnl", "PnL tháng"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSort(id);
                    setLimit(24);
                  }}
                  className={`min-h-11 rounded-lg px-3 text-sm ${
                    sort === id ? "bg-accent text-accent-ink" : "bg-surface text-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="mt-3 block">
              <span className="sr-only">Tìm ví</span>
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setLimit(24);
                }}
                placeholder="Tìm địa chỉ hoặc tên"
                className="h-11 w-full rounded-lg bg-surface px-3 text-sm text-fg outline-none ring-1 ring-line placeholder:text-muted focus:ring-accent"
              />
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="tabular-nums">
                {cohort.data ? `${cohort.data.pool.toLocaleString("vi-VN")} ví qua ngưỡng thô` : "Đang đọc leaderboard"}
              </span>
              {cohort.data ? (
                <span className="tabular-nums">· {fmtWhen(cohort.data.fetchedAt)}</span>
              ) : null}
              <button
                type="button"
                onClick={() => setOnlyTight((v) => !v)}
                disabled={!tight.data}
                className={`min-h-11 rounded-lg px-3 text-sm disabled:opacity-60 ${
                  onlyTight ? "bg-accent text-accent-ink" : "text-muted"
                }`}
              >
                {tight.isFetching
                  ? "Đang siết…"
                  : tight.data
                    ? `Đạt siết ${kept}/${tight.data.scanned}`
                    : "Siết DD + fill"}
              </button>
            </div>

            {cohort.isError ? (
              <p className="mt-4 text-sm text-down" role="alert">
                Không tải được leaderboard. Bấm tải lại.
              </p>
            ) : null}

            {cohort.isPending ? <LoadingRows /> : null}

            {!cohort.isPending && shown.length === 0 ? (
              <p className="mt-6 text-sm text-muted">Không có ví khớp bộ lọc này.</p>
            ) : null}

            <ul className="mt-2 divide-y divide-line">
              {shown.slice(0, limit).map((w, i) => {
                const row = tightByAddr.get(w.address);
                const on = watch.includes(w.address);
                const full = !on && watch.length >= 8;
                return (
                  <li key={w.address} className="py-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => setOpen(w.address)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="w-6 shrink-0 font-mono text-xs text-muted tabular-nums">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 flex-1 truncate font-mono text-sm">
                            {w.name ?? shortAddr(w.address)}
                          </span>
                          <span className={`shrink-0 font-mono text-base font-medium tabular-nums ${tone(w.roiMonth)}`}>
                            {fmtRoi(w.roiMonth)}
                          </span>
                        </div>
                        <p className="mt-1 truncate pl-8 text-xs text-muted">
                          {w.name ? `${shortAddr(w.address)} · ` : ""}
                          {fmtUsd(w.equity)} · vol {fmtUsd(w.vlmDay)}
                        </p>
                        <p className="mt-1 pl-8 text-xs text-muted">
                          <span className={tone(w.roiDay)}>ngày {fmtRoi(w.roiDay)}</span>
                          {" · "}
                          <span className={tone(w.roiWeek)}>tuần {fmtRoi(w.roiWeek)}</span>
                          {" · "}
                          <span className={tone(w.pnlMonth)}>PnL {fmtUsd(w.pnlMonth, true)}</span>
                        </p>
                        <div className="pl-8">
                          <TightNote row={row} extreme={w.roiMonth > 5} />
                        </div>
                      </button>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          aria-label="Chép địa chỉ"
                          onClick={() => void copyAddr(w.address)}
                          className="inline-flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg"
                        >
                          {copied === w.address ? <Check className="size-4 text-accent" /> : <Copy className="size-4" />}
                        </button>
                        <button
                          type="button"
                          aria-pressed={on}
                          disabled={full}
                          onClick={() => toggleWatch(w.address)}
                          className={`min-h-11 rounded-lg px-2 text-xs font-medium ${
                            on ? "bg-accent text-accent-ink" : "bg-surface text-fg"
                          } disabled:opacity-40`}
                        >
                          {on ? "Đang xem" : "Theo dõi"}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {shown.length > limit ? (
              <button
                type="button"
                onClick={() => setLimit((n) => n + 24)}
                className="mt-2 min-h-11 w-full rounded-lg bg-surface text-sm text-fg"
              >
                Xem thêm {Math.min(24, shown.length - limit)}
              </button>
            ) : null}
          </section>

          <section className={tab === "cohort" ? "hidden lg:block" : ""} aria-label="Tape">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["ALL", "Tất cả"],
                  ["LONG", "Long"],
                  ["SHORT", "Short"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSide(id)}
                  className={`min-h-11 rounded-lg px-3 text-sm ${
                    side === id
                      ? id === "SHORT"
                        ? "bg-down text-bg"
                        : "bg-accent text-accent-ink"
                      : "bg-surface text-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = suggestWatch(wallets);
                  stored.current = "set";
                  setWatch(next);
                }}
                className="min-h-11 rounded-lg px-3 text-sm text-muted"
                disabled={!wallets.length}
              >
                Gợi ý lại
              </button>
            </div>

            <p className="mt-3 text-pretty text-xs text-muted">
              Đang quét {watched.length}/8 ví. Gợi ý ưu tiên equity ≤ $3M và ROI tháng ≤ 500% — ví quá lớn
              hiếm khi có một fill ≥ 2% equity. Cập nhật mỗi 25 giây.
            </p>

            {watch.length > watched.length && wallets.length > 0 ? (
              <p className="mt-2 text-xs text-muted">
                {watch.length - watched.length} ví đã lưu không còn trong cohort lần này.
              </p>
            ) : null}

            <div className="mt-3 flex gap-2 overflow-x-auto">
              {watch.map((address) => {
                const w = byAddr.get(address);
                return (
                  <button
                    key={address}
                    type="button"
                    onClick={() => toggleWatch(address)}
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-surface px-3 font-mono text-xs"
                  >
                    {w?.name ?? shortAddr(address)}
                    <X className="size-3 text-muted" aria-hidden="true" />
                    <span className="sr-only">Bỏ theo dõi</span>
                  </button>
                );
              })}
            </div>

            {tape.isPending && watched.length > 0 ? <LoadingRows /> : null}
            {tape.isError ? (
              <p className="mt-4 text-sm text-down" role="alert">
                Không đọc được fill. Thử lại sau ít giây.
              </p>
            ) : null}

            {tape.data && signals.length === 0 ? (
              <p className="mt-6 text-pretty text-sm text-muted">
                {tape.data.signals.length > 0
                  ? "Không có lệnh chiều này trong cửa sổ vừa quét."
                  : tape.data.rawPass > 0
                    ? `${tape.data.rawPass} fill đạt ngưỡng tiền, nhưng vị thế đã đóng hoặc còn dưới 50% khối lượng fill.`
                    : "Chưa có lệnh vào (taker) đạt $500 và 2% equity trong 36 giờ qua trên các ví đang xem."}
              </p>
            ) : null}

            <ul className="mt-2 divide-y divide-line">
              {signals.map((s) => {
                const w = byAddr.get(s.address);
                return (
                  <li key={s.id} className="py-3">
                    <button type="button" onClick={() => setOpen(s.address)} className="w-full text-left">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 truncate text-sm font-medium">
                          <span
                            className={`mr-2 inline-block rounded-md px-2 py-0.5 font-mono text-xs ${
                              s.side === "LONG" ? "bg-accent text-accent-ink" : "bg-down text-bg"
                            }`}
                          >
                            {s.side}
                          </span>
                          <span>{s.symbol}</span>
                          {s.hip3 ? <span className="ml-2 text-xs font-normal text-muted">HIP-3</span> : null}
                        </p>
                        <p className="shrink-0 font-mono text-xs tabular-nums text-muted">
                          {now ? relTime(s.time, now) : fmtWhen(s.time)}
                        </p>
                      </div>
                      <p className="mt-2 font-mono text-sm tabular-nums">
                        {fmtUsd(s.notional)} · {(s.pctEquity * 100).toFixed(1)}% equity · px {fmtPx(s.px)}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {w?.name ?? shortAddr(s.address)}
                        {s.leverage ? ` · ${s.leverage}×` : ""} · {s.dir}
                        {s.fills > 1 ? ` · ${s.fills} fill gộp` : ""} · còn vị thế
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <section className={tab === "rules" ? "mt-4 max-w-2xl" : "hidden"} aria-label="Luật lọc">
          <h2 className="text-sm font-semibold">Ngưỡng cohort</h2>
          <ul className="mt-2 space-y-2 text-sm text-muted">
            <li>Bỏ ví HLP và ví ngoài equity {fmtUsd(MIN_EQUITY)} – {fmtUsd(MAX_EQUITY)}.</li>
            <li>ROI tháng ≥ {fmtRoi(MIN_MONTH_ROI).replace("+", "")}. PnL all-time phải dương.</li>
            <li>
              Siết thêm trên {COHORT_SCAN} ví ROI cao nhất: bỏ vault, drawdown equity tháng ≤{" "}
              {Math.round(MAX_DRAWDOWN * 100)}%, ít nhất {MIN_FILLS_30D} fill trong 30 ngày. Bot gốc quét
              rộng hơn; desk dừng ở {COHORT_SCAN} để không nghẽn API.
            </li>
          </ul>
          <h2 className="mt-5 text-sm font-semibold">Ngưỡng fill</h2>
          <ul className="mt-2 space-y-2 text-sm text-muted">
            <li>Chỉ Open Long, Open Short, đảo Long sang Short và Short sang Long. Lệnh đóng bị bỏ.</li>
            <li>Chỉ lệnh taker (crossed). Lệnh maker không tính là quyết định.</li>
            <li>
              Khối lượng ≥ {fmtUsd(MIN_NOTIONAL)} và ≥ {MIN_PCT_EQUITY * 100}% equity trên leaderboard.
            </li>
            <li>Bỏ coin spot dạng @index. kPEPE và các k-coin map sang tên 1000 trên Binance.</li>
            <li>
              Fill cùng ví, cùng coin, cùng chiều trong 90 giây được gộp. Chỉ hiện nếu vị thế còn cùng
              chiều và ≥ 50% khối lượng cụm đó.
            </li>
          </ul>
          <p className="mt-5 text-pretty text-xs text-muted">
            Số liệu từ API công khai Hyperliquid, trễ hơn khớp lệnh thật. Không phải lời khuyên đầu tư.
          </p>
        </section>
      </main>

      <Dialog.Root open={Boolean(open)} onOpenChange={(next) => !next && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-bg/80" />
          <Dialog.Content className="fixed z-50 overflow-y-auto bg-surface px-4 pt-4 pb-8 shadow-card max-sm:inset-x-0 max-sm:top-14 max-sm:bottom-0 max-sm:rounded-t-xl sm:top-16 sm:right-4 sm:bottom-4 sm:w-96 sm:rounded-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Dialog.Title className="truncate font-mono text-sm">
                  {openWallet?.name ?? (open ? shortAddr(open) : "")}
                </Dialog.Title>
                <Dialog.Description className="mt-1 truncate font-mono text-xs text-muted">
                  {open}
                </Dialog.Description>
              </div>
              <Dialog.Close className="inline-flex size-11 items-center justify-center rounded-lg text-muted" aria-label="Đóng">
                <X className="size-4" />
              </Dialog.Close>
            </div>

            {openWallet ? (
              <p className="mt-3 font-mono text-sm tabular-nums">
                <span className={tone(openWallet.roiMonth)}>{fmtRoi(openWallet.roiMonth)}</span>
                <span className="text-muted"> tháng · </span>
                {fmtUsd(openWallet.equity)}
              </p>
            ) : null}

            {detail.isPending ? <p className="mt-4 text-sm text-muted">Đang đọc vị thế…</p> : null}
            {detail.isError ? (
              <p className="mt-4 text-sm text-down" role="alert">
                Không đọc được ví này.
              </p>
            ) : null}

            {detail.data ? (
              <div className="mt-4">
                <p className="text-xs text-muted">
                  Equity lúc này {fmtUsd(detail.data.liveEquity)}
                  {openWallet && Math.abs(detail.data.liveEquity - openWallet.equity) / openWallet.equity > 0.15
                    ? " · lệch leaderboard"
                    : ""}
                </p>
                <h3 className="mt-4 text-sm font-semibold">Vị thế</h3>
                {detail.data.positions.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Không có vị thế perp đang mở.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-line">
                    {detail.data.positions.map((p) => (
                      <li key={p.coin} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                        <span className="min-w-0 truncate">
                          <span className={p.szi > 0 ? "text-accent" : "text-down"}>
                            {p.szi > 0 ? "LONG" : "SHORT"}
                          </span>{" "}
                          {p.symbol}
                          {p.leverage ? <span className="text-muted"> · {p.leverage}×</span> : null}
                        </span>
                        <span className={`shrink-0 font-mono tabular-nums ${tone(p.upnl)}`}>
                          {fmtUsd(p.upnl, true)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <h3 className="mt-4 text-sm font-semibold">Lệnh còn vị thế</h3>
                {detail.data.signals.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Không có cụm fill đạt ngưỡng còn mở.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-line">
                    {detail.data.signals.map((s) => (
                      <li key={s.id} className="py-2 text-sm">
                        <p>
                          <span className={s.side === "LONG" ? "text-accent" : "text-down"}>{s.side}</span>{" "}
                          {s.symbol}
                          <span className="text-muted"> · {fmtUsd(s.notional)}</span>
                        </p>
                        <p className="font-mono text-xs text-muted tabular-nums">{fmtWhen(s.time)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function TightNote({ row, extreme }: { row?: TightenRow; extreme: boolean }) {
  if (!row && !extreme) return null;
  let label = extreme ? "ROI dị thường" : "";
  if (row?.ok) {
    const dd = row.dd == null ? "" : `DD ${Math.round(row.dd * 100)}%`;
    const fills = row.fills30 == null ? "" : `${row.fills30.toLocaleString("vi-VN")} fill`;
    label = ["Đạt siết", dd, fills, extreme ? "ROI dị thường" : ""].filter(Boolean).join(" · ");
  } else if (row?.reason === "vault") label = "Vault — bỏ";
  else if (row?.reason === "drawdown") {
    label = `DD ${Math.round((row.dd ?? 0) * 100)}% — vượt 35%`;
  } else if (row?.reason === "fills") {
    label = `${row.fills30 ?? 0} fill/30d — dưới 200`;
  } else if (row?.reason === "error") label = extreme ? "ROI dị thường · chưa siết được" : "Chưa siết được";
  return <p className={`mt-1 text-xs ${row?.ok ? "text-accent" : "text-muted"}`}>{label}</p>;
}

function LoadingRows() {
  return (
    <div className="mt-4 space-y-3" aria-hidden="true">
      <div className="h-1 overflow-hidden rounded-sm bg-surface">
        <div className="hl-load h-full w-1/3 bg-accent" />
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg bg-surface" />
      ))}
    </div>
  );
}
