export default function ProgressBar({ percent }) {
  const p = Math.max(4, Math.min(percent, 100));
  return (
    <div className="relative h-7 w-full rounded-full bg-slate-200/70">
      <div
        className="h-full rounded-full bg-ink bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.12)_0_4px,transparent_4px_8px)]"
        style={{ width: `${p}%` }}
      />
      <span
        className="absolute top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-gradient-to-b from-white to-slate-400 shadow-md"
        style={{ left: `${Math.min(p, 96)}%` }}
      />
    </div>
  );
}