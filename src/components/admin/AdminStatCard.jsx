import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function AdminStatCard({ title, to, value, left, right }) {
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
      <p className="mt-8 text-3xl font-semibold text-ink">{value}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-sm text-muted">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}
