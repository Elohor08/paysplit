import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { formatNairaSmart } from "../../utils/money";

// pathLength=1 lets us describe each arc as a fraction of the full circle.
function Arc({ start, size, className }) {
  if (size <= 0) return null;
  return (
    <circle
      cx="100"
      cy="100"
      r="88"
      fill="none"
      strokeWidth="14"
      pathLength="1"
      strokeDasharray={`${size} ${1 - size}`}
      strokeDashoffset={-start}
      transform="rotate(-90 100 100)"
      className={className}
    />
  );
}

export default function SalaryPartition({ partition: p }) {
  const base = p.salary || p.wallets + p.beneficiaries + p.remaining;
  const w = base ? Math.min(p.wallets / base, 1) : 0;
  const b = base ? Math.min(p.beneficiaries / base, 1 - w) : 0;
  const pctLeft =
    p.percentLeft != null ? Math.round(Number(p.percentLeft)) : base ? Math.round((p.remaining / base) * 100) : null;

  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg text-ink">Salary Partition</h2>
        <Link to="/split-rules" className="flex items-center gap-1 text-sm text-brand-500 hover:underline">
          See rules <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="relative mx-auto mt-6 h-[220px] w-[220px]">
        <svg viewBox="0 0 200 200" className="h-full w-full">
          <circle cx="100" cy="100" r="88" fill="none" strokeWidth="14" className="stroke-slate-200" />
          <circle cx="100" cy="100" r="70" fill="none" strokeWidth="1" strokeDasharray="2 4" className="stroke-slate-300" />
          <Arc start={0} size={w} className="stroke-brand-500" />
          <Arc start={w} size={b} className="stroke-ink" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] text-ink">Salary Remaining</span>
          <span className="mt-1 text-2xl font-semibold text-ink">{formatNairaSmart(p.remaining)}</span>
          <span className="mt-1 text-[11px] text-green-600">{pctLeft != null ? `${pctLeft}%` : "-%"} Left</span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4">
        {[
          { label: "Wallets", value: p.wallets, bar: "bg-brand-500", to: "/destination" },
          { label: "Beneficiaries", value: p.beneficiaries, bar: "bg-ink", to: "/destination" },
        ].map((r) => (
          <Link key={r.label} to={r.to} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-3">
              <span className={`h-9 w-1 rounded-full ${r.bar}`} />
              <span>
                <span className="block text-base font-semibold text-ink">{formatNairaSmart(r.value)}</span>
                <span className="block text-xs text-muted">{r.label}</span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-ink" />
          </Link>
        ))}
      </div>
    </section>
  );
}