import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { formatNairaSmart } from "../../utils/money";
import { ACCENT, iconFor } from "../../utils/walletStyles";

export default function WalletsList({ wallets }) {
  if (wallets.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white p-5 text-center">
        <p className="text-sm text-muted">You haven't created a wallet yet.</p>
        <Link to="/destination" className="mt-2 inline-block text-sm text-brand-500 hover:underline">
          Create a wallet
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {wallets.map((w) => {
        const a = ACCENT[w.accent] ?? ACCENT.blue;
        const Icon = iconFor(w.category);
        return (
          <li key={w.id}>
            <Link
              to={`/destination/wallets/${w.id}`}
              className={`flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r p-3 ${a.card}`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${a.icon}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{w.name}</span>
                  <span className="block truncate text-xs text-muted">{w.category}</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-base text-ink">
                {formatNairaSmart(w.balance)}
                <ChevronRight className="h-4 w-4" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}