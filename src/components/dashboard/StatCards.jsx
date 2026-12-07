import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, ChevronRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { formatNairaSmart } from "../../utils/money";
import { formatDate, maskAccount } from "../../utils/dashboardData";

function StatCard({ title, to, value, left, right, loading }) {
  return (
    <div className="rounded-2xl bg-gradient-to-b from-brand-50 to-white p-5">
      <div className="flex items-center justify-between text-ink">
        <Link to={to} className="text-base">
          {title}
        </Link>
        <Link to={to} aria-label={`Open ${title}`}>
          <ChevronRight className="h-5 w-5" />
        </Link>
      </div>
      <p className={`mt-8 text-3xl font-semibold text-ink ${loading ? "animate-pulse opacity-40" : ""}`}>{value}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-sm text-muted">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}

const Up = ({ children }) => (
  <span className="flex items-center gap-1 text-green-600">
    <ArrowUp className="h-4 w-4" /> {children}
  </span>
);

export default function StatCards({
  summary,
  account,
  fallbackName,
  loading,
  canRun,
  onRun,
  running,
  canReceive,
  onReceive,
}) {
  const [hidden, setHidden] = useState(false);
  const { allocation, wallets, nextRun } = summary;
  const balance = summary.balance || account.balance;

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]">
      <div className="flex flex-col justify-center py-2">
        <p className="text-base text-ink">Salary Account Balance</p>
        <div className="mt-3 flex items-center gap-3">
          <span className={`text-4xl font-semibold text-ink sm:text-5xl ${loading ? "animate-pulse opacity-40" : ""}`}>
            {hidden ? "₦••••••" : formatNairaSmart(balance)}
          </span>
          <button
            type="button"
            onClick={() => setHidden((h) => !h)}
            aria-label={hidden ? "Show balance" : "Hide balance"}
            className="text-ink"
          >
            {hidden ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
          </button>
        </div>
        <p className="mt-3 text-sm text-ink">
          {maskAccount(account.number) ?? "Account not issued yet"} {account.name ?? fallbackName}{" "}
          <Link to="/profile" className="text-brand-500 underline">
            View Account Details
          </Link>
        </p>

        {(canRun || canReceive) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {canRun && (
              <button
                type="button"
                onClick={onRun}
                disabled={running}
                className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {running && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Run Now
              </button>
            )}
            {canReceive && (
              <button
                type="button"
                onClick={onReceive}
                className="rounded-lg border border-brand-500 px-4 py-2 text-xs font-medium text-brand-500 hover:bg-brand-50"
              >
                Simulate salary
              </button>
            )}
          </div>
        )}
      </div>

      <StatCard
        title="Split Allocation"
        to="/split-rules"
        loading={loading}
        value={formatNairaSmart(allocation.total)}
        left={allocation.rules > 0 ? `${allocation.rules} Split running` : "No set rule"}
        right={<Up>{allocation.percent != null ? `${allocation.percent}% of Salary` : "-"}</Up>}
      />
      <StatCard
        title="Total in Wallets"
        to="/destination"
        loading={loading}
        value={formatNairaSmart(wallets.total)}
        left="Active wallets"
        right={wallets.active > 0 || wallets.targets > 0 ? `${wallets.targets} Target wallets` : "No wallet created"}
      />
      <StatCard
        title="Expected Next Split Run"
        to="/split-rules"
        loading={loading}
        value={nextRun.date ? formatDate(nextRun.date) : "-"}
        left="Fund Status:"
        right={
          <span
            className={`rounded-full px-3 py-1 text-xs ${
              nextRun.available ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
            }`}
          >
            {nextRun.available ? "Available" : "Unavailable"}
          </span>
        }
      />
    </div>
  );
}