import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ProgressBar from "./ProgressBar";
import { formatCreated } from "../../utils/destinationData";
import { formatNairaSmart } from "../../utils/money";
import { ACCENT, iconFor } from "../../utils/walletStyles";

export default function WalletCard({ wallet: w }) {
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
        <p className="shrink-0 text-2xl font-medium text-ink sm:text-3xl">{formatNairaSmart(w.balance)}</p>
      </div>

      <div className="mt-6 min-h-[64px]">
        {w.target ? (
          <>
            <div className="flex justify-between text-xs text-ink">
              <span>Target: {formatNairaSmart(w.target)}</span>
              <span>{w.progress}%</span>
            </div>
            <div className="mt-2">
              <ProgressBar percent={w.progress} />
            </div>
          </>
        ) : (
          <p className="text-xs text-muted">No target amount set</p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-dashed border-ink/10 pt-4 text-sm">
        <span className="text-muted">
          Created: <span className="ml-1">{formatCreated(w.createdAt)}</span>
        </span>
        <Link to={`/destination/wallets/${w.id}`} className="flex items-center gap-1 text-ink hover:text-brand-500">
          View wallet <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}