import TransactionsTable from "./TransactionsTable";
import ProgressBar from "../destinations/ProgressBar";
import { naira } from "../../utils/adminData";
import { ACCENT, iconFor } from "../../utils/walletStyles";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "in", label: "Money in" },
  { key: "out", label: "Money out" },
];

function AdminWalletCard({ wallet: w }) {
  const a = ACCENT[w.accent] ?? ACCENT.blue;
  const Icon = iconFor(w.category);

  return (
    <div className={`flex flex-col rounded-3xl bg-gradient-to-b p-5 ${a.card}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl text-white ${a.icon}`}>
            <Icon className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-medium text-ink">{w.name}</p>
            <p className="text-sm text-muted">{w.category}</p>
          </div>
        </div>
        <p className="shrink-0 text-2xl font-medium text-ink">{naira(w.balance)}</p>
      </div>

      <div className="mt-6">
        <div className="flex justify-between text-xs text-ink">
          <span>Target: {w.target ? naira(w.target) : "None"}</span>
          <span>{w.progress}%</span>
        </div>
        <div className="mt-2">
          <ProgressBar percent={w.progress} />
        </div>
      </div>

      <p className="mt-5 border-t border-dashed border-ink/10 pt-4 text-center text-sm text-muted">
        Created: <span className="ml-1">{w.createdAt}</span>
      </p>
    </div>
  );
}

// activity: rows from the wallet-activity endpoint, signed from the wallet's side (+ in, - out).
export default function UserWalletsTab({ wallets, activity, userId }) {
  return (
    <div className="space-y-6">
      {wallets.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 py-10 text-center text-sm text-muted">No wallets yet</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {wallets.map((w) => (
            <AdminWalletCard key={w.id} wallet={w} />
          ))}
        </div>
      )}

      <TransactionsTable
        title="All Wallet Activity"
        userId={userId}
        rows={activity}
        filters={FILTERS}
        filterRow={(t, f) => f === "all" || (f === "in" ? t.amount > 0 : t.amount < 0)}
      />
    </div>
  );
}
