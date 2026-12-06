import { ChevronRight } from "lucide-react";

export default function StatBox({ title, value, caption }) {
  return (
    <div className="rounded-2xl bg-gradient-to-b from-brand-50 to-white p-5">
      <div className="flex items-center justify-between text-ink">
        <span className="text-base">{title}</span>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-8 text-3xl font-semibold text-ink">{value}</p>
      <p className="mt-1 text-sm text-muted">{caption}</p>
    </div>
  );
}