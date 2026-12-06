import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, ChevronRight, Search } from "lucide-react";
import { transactionService } from "../../services/transactionService";
import useDebounce from "../../hooks/useDebounce";
import { formatDate, normalizeTransactions } from "../../utils/dashboardData";
import { formatNairaSmart } from "../../utils/money";

const TABS = [
  { key: "all", label: "All Transactions" },
  { key: "wallet", label: "Wallets" },
  { key: "beneficiary", label: "Beneficiaries" },
];

const STATUS = {
  success: "bg-green-50 text-green-600",
  pending: "bg-amber-50 text-amber-600",
  processing: "bg-blue-50 text-blue-600",
  failed: "bg-red-50 text-red-600",
  reversed: "bg-slate-100 text-slate-600",
};

const checkbox = "h-4 w-4 rounded border-line accent-brand-500";

export default function RecentActivity() {
  const [tab, setTab] = useState("all");
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const search = useDebounce(term.trim(), 400);

  const { data } = useQuery({
    queryKey: ["transactions", "recent", tab, search],
    queryFn: () =>
      transactionService.list({
        limit: 5,
        ...(tab !== "all" && { type: tab }),
        ...(search && { search }),
      }),
    placeholderData: (prev) => prev,
  });

  const { rows, total } = normalizeTransactions(data);
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));

  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg text-ink">Recent Activity & Splits</h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm text-muted focus-within:border-brand-500">
            <Search className="h-4 w-4" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search"
              aria-label="Search transactions"
              className="w-32 bg-transparent text-ink outline-none placeholder:text-muted"
            />
          </label>
          <div role="tablist" className="inline-flex rounded-xl bg-slate-100 p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  tab === t.key ? "bg-white font-medium text-ink shadow-sm" : "text-slate-500"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={allSelected}
                  onChange={toggleAll}
                  className={checkbox}
                />
              </th>
              <th className="px-2 py-3 font-normal">Destination / Rule</th>
              <th className="px-4 py-3 font-normal">Category</th>
              <th className="px-4 py-3 font-normal">Date</th>
              <th className="px-4 py-3 font-normal">Status</th>
              <th className="px-4 py-3 font-normal">Amount</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${t.title}`}
                    checked={selected.has(t.id)}
                    onChange={() => toggle(t.id)}
                    className={checkbox}
                  />
                </td>
                <td className="px-2 py-3">
                  <span className="flex items-center gap-3 text-ink">
                    <ArrowLeftRight className="h-4 w-4 shrink-0 text-brand-500" />
                    {t.title}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {t.category && (
                    <span className="rounded-lg border border-line px-2.5 py-1 text-xs text-ink">{t.category}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-ink">{formatDate(t.date)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs capitalize ${STATUS[t.status] ?? STATUS.reversed}`}>
                    {t.status || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-brand-500">
                  {t.amount < 0 ? "-" : "+"}
                  {formatNairaSmart(Math.abs(t.amount))}
                </td>
                <td className="pr-4">
                  <Link to="/transactions" aria-label="View transaction">
                    <ChevronRight className="h-4 w-4 text-ink" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-lg font-medium text-ink">{search ? "No matching activity" : "No activity yet"}</p>
            <p className="mt-1 text-sm text-muted">
              {search ? "Try a different search." : "Activities will be displayed here."}
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted">
          Showing {rows.length} of {total} activity entries
        </span>
        <Link to="/transactions" className="flex items-center gap-1 text-brand-500 hover:underline">
          View Full Ledger <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}