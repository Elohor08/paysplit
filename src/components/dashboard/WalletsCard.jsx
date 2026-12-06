import { Link } from "react-router-dom";
import {
  Activity,
  Briefcase,
  ChevronRight,
  GraduationCap,
  Home,
  PiggyBank,
  Plane,
  Receipt,
  Wallet,
} from "lucide-react";
import Button from "../common/Button";
import { formatNairaSmart } from "../../utils/money";

// Full class names so Tailwind can see them at build time.
const ACCENTS = {
  green: { card: "from-green-100 to-green-50/30", icon: "bg-green-500" },
  orange: { card: "from-orange-100 to-orange-50/30", icon: "bg-orange-500" },
  purple: { card: "from-purple-100 to-purple-50/30", icon: "bg-purple-500" },
  blue: { card: "from-blue-100 to-blue-50/30", icon: "bg-blue-500" },
  red: { card: "from-red-100 to-red-50/30", icon: "bg-red-500" },
  yellow: { card: "from-yellow-100 to-yellow-50/30", icon: "bg-yellow-500" },
  teal: { card: "from-teal-100 to-teal-50/30", icon: "bg-teal-500" },
  pink: { card: "from-pink-100 to-pink-50/30", icon: "bg-pink-500" },
};

const ICONS = {
  savings: PiggyBank,
  emergency: Activity,
  rent: Home,
  bills: Receipt,
  education: GraduationCap,
  travel: Plane,
  vacation: Plane,
  investment: Briefcase,
};

const iconFor = (category) => ICONS[String(category ?? "").toLowerCase()] ?? Wallet;

export default function WalletsCard({ wallets, onCreateWallet }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg text-ink">Wallets</h2>
        <Link to="/destination" aria-label="Open wallets">
          <ChevronRight className="h-5 w-5 text-ink" />
        </Link>
      </div>

      {wallets.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-lg font-medium text-ink">No wallet yet</p>
          <p className="mt-1 text-sm text-muted">You have no wallet to display yet. Create a wallet</p>
          <Button onClick={onCreateWallet} className="mx-auto mt-4 !h-9 !w-auto px-4">
            Create Wallet
          </Button>
        </div>
      ) : (
        <ul className="mt-4 max-h-[270px] space-y-2 overflow-y-auto pr-1">
          {wallets.map((w) => {
            const a = ACCENTS[w.accent] ?? ACCENTS.blue;
            const Icon = iconFor(w.category);
            return (
              <li
                key={w.id}
                className={`flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r p-3 ${a.card}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${a.icon}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{w.name}</p>
                    <p className="truncate text-xs text-muted">{w.category}</p>
                  </div>
                </div>
                <span className="shrink-0 text-base font-semibold text-ink">{formatNairaSmart(w.balance)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}