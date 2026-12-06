import { formatNairaSmart } from "../../utils/money";

// Colours taken from the design. Stripes are laid over every segment.
const PALETTE = ["#33a7f5", "#2ee8e0", "#111111", "#0d4a6e", "#1536a8", "#4aa9f0"];
const STRIPES = "repeating-linear-gradient(135deg, rgba(255,255,255,0.14) 0 4px, transparent 4px 8px)";

export default function AllocationSummary({ summary: s, loading }) {
  // Clamp so the bar can never overflow if the percentages add up to more than 100.
  let used = 0;
  const bars = s.segments.map((seg, i) => {
    const width = Math.max(0, Math.min(seg.percent, 100 - used));
    used += width;
    return { ...seg, width, color: PALETTE[i % PALETTE.length] };
  });

  return (
    <section className="rounded-3xl bg-gradient-to-b from-brand-50 to-white p-5 sm:p-6">
      <div className={`flex flex-wrap items-end justify-between gap-4 ${loading ? "animate-pulse opacity-50" : ""}`}>
        <div>
          <p className="text-xs text-ink">Monthly Salary Baseline</p>
          <p className="mt-1 text-4xl font-semibold text-ink">{formatNairaSmart(s.salary)}</p>
        </div>
        <div className="flex gap-8">
          <div>
            <p className="text-xs text-muted">Total Allocated</p>
            <p className="mt-1 text-xl font-semibold text-ink">{formatNairaSmart(s.allocated)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Spend Account Remainder</p>
            <p className="mt-1 text-xl font-semibold text-green-600">{formatNairaSmart(s.remainder)}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-ink">
          Allocation Progress: <span className="font-semibold">{s.percent}% of Salary</span>
        </p>
        <p className="text-muted">{formatNairaSmart(s.remainder)} unallocated</p>
      </div>

      <div
        role="img"
        aria-label={`${s.percent}% of salary allocated`}
        className="mt-3 flex h-7 overflow-hidden rounded-full bg-slate-200/70"
      >
        {bars.map((b) => (
          <div
            key={b.id}
            title={`${b.name}: ${formatNairaSmart(b.amount)}`}
            style={{ width: `${b.width}%`, backgroundColor: b.color, backgroundImage: STRIPES }}
          />
        ))}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink">
        {bars.map((b) => (
          <li key={b.id} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />
            {b.name}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-slate-300" />
          Spend Balance
        </li>
      </ul>
    </section>
  );
}