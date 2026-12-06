import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "../../services/dashboardService";
import { bucketLabel, bucketTitle, niceMax, normalizeCashFlow } from "../../utils/dashboardData";
import { formatNairaCompact, formatNairaSmart } from "../../utils/money";

const RANGES = [
  { key: "9m", label: "Last 9 months" },
  { key: "30d", label: "Last 30 days" },
  { key: "7d", label: "Last 7 days" },
];

// No params = the API's default of monthly buckets for the last 9 months.
function rangeParams(key) {
  if (key === "9m") return undefined;
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - (key === "30d" ? 29 : 6));
  const iso = (d) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD
  return { from: iso(from), to: iso(to) };
}

// Empty axis so the chart keeps its shape before there is any data.
function placeholderBuckets() {
  return Array.from({ length: 9 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (8 - i));
    return {
      label: `${d.toLocaleDateString("en-US", { month: "short" })} ${String(d.getFullYear()).slice(2)}`,
      date: "",
      wallets: 0,
      beneficiaries: 0,
    };
  });
}

const delta = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null);

function Change({ value }) {
  if (value === null) return null;
  const up = value >= 0;
  return (
    <span className={`text-[10px] ${up ? "text-green-600" : "text-red-600"}`}>
      {up ? "↑" : "↓"} {Math.abs(value)}%
    </span>
  );
}

export default function CashFlowChart() {
  const [range, setRange] = useState("9m");
  const [hover, setHover] = useState(null);

  const { data } = useQuery({
    queryKey: ["cash-flow", range],
    queryFn: () => dashboardService.cashFlow(rangeParams(range)),
    placeholderData: (prev) => prev,
  });

  const real = normalizeCashFlow(data);
  const buckets = real.length ? real : placeholderBuckets();
  const n = buckets.length;
  const max = niceMax(Math.max(...buckets.map((b) => Math.max(b.wallets, b.beneficiaries)), 0));
  const total = real.reduce((s, b) => s + b.wallets + b.beneficiaries, 0);

  // Highlight the hovered column, or the latest one that has activity.
  let latest = -1;
  real.forEach((b, i) => {
    if (b.wallets > 0 || b.beneficiaries > 0) latest = i;
  });
  const active = hover ?? (latest >= 0 ? latest : null);
  const cur = active !== null ? buckets[active] : null;
  const prev = active > 0 ? buckets[active - 1] : null;

  const headChange =
    latest > 0
      ? delta(
          buckets[latest].wallets + buckets[latest].beneficiaries,
          buckets[latest - 1].wallets + buckets[latest - 1].beneficiaries
        )
      : null;

  const step = Math.ceil(n / 9);
  const ticks = [3, 2, 1, 0, -1, -2, -3].map((k, i) => ({ p: (i / 6) * 100, v: (max / 3) * k }));
  const lineLeft = active !== null ? ((active + 0.5) / n) * 100 : 0;

  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base text-ink">Salary Allocation & Split Cash Flow</h2>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-ink">{formatNairaSmart(total)}</span>
            {headChange !== null && (
              <>
                <span className={`text-xs ${headChange >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {headChange >= 0 ? "+" : ""}
                  {headChange}%
                </span>
                <span className="text-xs text-muted">from {range === "9m" ? "last month" : "previous day"}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm text-ink">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" /> Wallets
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink" /> Beneficiaries
          </span>
          <select
            value={range}
            onChange={(e) => {
              setRange(e.target.value);
              setHover(null);
            }}
            aria-label="Date range"
            className="h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-500"
          >
            {RANGES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <div className="relative h-[280px] w-12 shrink-0 text-xs text-muted">
          {ticks.map((t) => (
            <span key={t.p} className="absolute right-0 -translate-y-1/2" style={{ top: `${t.p}%` }}>
              {t.v < 0 ? "-" : ""}
              {formatNairaCompact(Math.abs(t.v))}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-[280px]" onMouseLeave={() => setHover(null)}>
            {ticks.map((t) => (
              <div
                key={t.p}
                className={`absolute inset-x-0 border-t ${t.v === 0 ? "border-dashed border-slate-400" : "border-line"}`}
                style={{ top: `${t.p}%` }}
              />
            ))}

            <div className="absolute inset-0 flex">
              {buckets.map((b, i) => {
                const on = i === active && real.length > 0;
                return (
                  <div
                    key={`${b.label}-${i}`}
                    tabIndex={0}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="relative flex-1 border-l border-dashed border-line outline-none first:border-l-0"
                  >
                    {b.wallets > 0 && (
                      <div
                        className={`absolute bottom-1/2 left-1/2 w-[64%] -translate-x-1/2 rounded-t-xl border-t-2 border-brand-500 transition-colors ${
                          on ? "bg-brand-500" : "bg-gradient-to-b from-brand-500/20 to-brand-500/0"
                        }`}
                        style={{ height: `${(b.wallets / max) * 50}%` }}
                      />
                    )}
                    {b.beneficiaries > 0 && (
                      <div
                        className={`absolute left-1/2 top-1/2 w-[64%] -translate-x-1/2 rounded-b-xl border-b-2 border-ink transition-colors ${
                          on ? "bg-ink" : "bg-gradient-to-b from-transparent to-slate-200"
                        }`}
                        style={{ height: `${(b.beneficiaries / max) * 50}%` }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {cur && real.length > 0 && (
              <>
                <div
                  className="pointer-events-none absolute inset-y-0 border-l border-dashed border-ink/70"
                  style={{ left: `${lineLeft}%` }}
                />
                <span
                  className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-500 bg-white"
                  style={{ left: `${lineLeft}%` }}
                />
                <div
                  className={`pointer-events-none absolute top-4 z-10 w-48 rounded-xl border border-line bg-white p-3 text-xs shadow-lg ${
                    active > n / 2 ? "-translate-x-full" : ""
                  }`}
                  style={{ left: `calc(${lineLeft}% ${active > n / 2 ? "-" : "+"} 14px)` }}
                >
                  <p className="text-muted">{bucketTitle(cur.date || cur.label)}</p>
                  <p className="mt-2 flex items-center gap-2 font-medium text-ink">
                    <span className="h-2 w-2 rounded-full bg-brand-500" />+{formatNairaSmart(cur.wallets)}
                    <Change value={prev ? delta(cur.wallets, prev.wallets) : null} />
                  </p>
                  <p className="mt-1 flex items-center gap-2 font-medium text-ink">
                    <span className="h-2 w-2 rounded-full bg-ink" />-{formatNairaSmart(cur.beneficiaries)}
                    <Change value={prev ? delta(cur.beneficiaries, prev.beneficiaries) : null} />
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="mt-3 flex text-xs text-muted">
            {buckets.map((b, i) => (
              <span key={`${b.label}-${i}`} className="flex-1 text-center">
                {i % step === 0 ? bucketLabel(b.label) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}