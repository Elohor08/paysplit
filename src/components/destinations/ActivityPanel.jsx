import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Upload } from "lucide-react";

import PillTabs from "../common/PillTabs";
import SearchBox from "../common/SearchBox";
import Pagination from "../transactions/Pagination";
import StatusBadge from "../transactions/StatusBadge";
import TransactionDetails from "../transactions/TransactionDetails";
import useDebounce from "../../hooks/useDebounce";
import { formatDateTime, normalizeTransactions } from "../../utils/dashboardData";
import { exportRowCsv } from "../../utils/download";
import { formatNairaSmart } from "../../utils/money";

const PAGE_SIZE = 10;

const KIND = {
  salary: { amount: "text-green-600", icon: "bg-green-50 text-green-600", Icon: ArrowDownLeft },
  wallet: { amount: "text-brand-500", icon: "bg-brand-50 text-brand-500", Icon: ArrowUpRight },
  beneficiary: { amount: "text-red-600", icon: "bg-red-50 text-red-600", Icon: ArrowUpRight },
};

const checkbox = "h-4 w-4 rounded border-line accent-brand-500";

// tabs: [{ key, label }]. buildParams(tabKey) returns the API filter for that tab.
export default function ActivityPanel({
  title,
  queryKey,
  fetcher,
  tabs,
  buildParams,
  rowAction = "chevron",
  searchable = true,
}) {
  const [tab, setTab] = useState(tabs?.[0]?.key);
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const [open, setOpen] = useState(null);
  const search = useDebounce(term.trim(), 400);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["transactions", ...queryKey, tab, search, page],
    queryFn: () =>
      fetcher({ page, limit: PAGE_SIZE, ...(buildParams?.(tab) ?? {}), ...(search ? { search } : {}) }),
    placeholderData: (prev) => prev,
  });

  const { rows, total } = normalizeTransactions(data);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));

  return (
    <section className="rounded-3xl border border-line bg-slate-50 p-2 sm:p-3">
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
        <h2 className="text-lg text-ink">{title}</h2>
        <div className="flex flex-wrap items-center gap-3">
          {searchable && (
            <SearchBox
              value={term}
              onChange={(v) => {
                setTerm(v);
                setPage(1);
              }}
            />
          )}
          {tabs && (
            <PillTabs
              tabs={tabs}
              value={tab}
              onChange={(k) => {
                setTab(k);
                setPage(1);
              }}
            />
          )}
        </div>
      </div>

      <div className="mt-2 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className={`w-full min-w-[820px] text-left text-sm transition-opacity ${isFetching ? "opacity-60" : ""}`}>
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="w-12 px-4 py-4">
                <input type="checkbox" aria-label="Select all" checked={allSelected} onChange={toggleAll} className={checkbox} />
              </th>
              <th className="px-2 py-4 font-normal">Reference</th>
              <th className="px-4 py-4 font-normal">Destination</th>
              <th className="px-4 py-4 font-normal">Category</th>
              <th className="px-4 py-4 font-normal">Date</th>
              <th className="px-4 py-4 font-normal">Status</th>
              <th className="px-4 py-4 font-normal">Amount</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const k = KIND[t.kind] ?? KIND.wallet;
              return (
                <tr
                  key={t.id}
                  tabIndex={0}
                  onClick={() => setOpen(t)}
                  onKeyDown={(e) => e.key === "Enter" && setOpen(t)}
                  className="cursor-pointer border-b border-line outline-none last:border-0 hover:bg-slate-50 focus-visible:bg-slate-50"
                >
                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${t.reference}`}
                      checked={selected.has(t.id)}
                      onChange={() => toggle(t.id)}
                      className={checkbox}
                    />
                  </td>
                  <td className="whitespace-nowrap px-2 py-3.5 text-ink">{t.reference}</td>
                  <td className="px-4 py-3.5">
                    <span className="flex items-center gap-3 text-ink">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${k.icon}`}>
                        <k.Icon className="h-3.5 w-3.5" />
                      </span>
                      {t.label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    {t.category && (
                      <span className="whitespace-nowrap rounded-lg border border-line px-2.5 py-1 text-xs text-ink">
                        {t.category}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-ink">{formatDateTime(t.date)}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className={`whitespace-nowrap px-4 py-3.5 font-medium ${k.amount}`}>
                    {t.amount < 0 ? "-" : ""}
                    {formatNairaSmart(Math.abs(t.amount))}
                  </td>
                  <td className="pr-4">
                    {rowAction === "export" ? (
                      <button
                        type="button"
                        aria-label="Export receipt"
                        onClick={(e) => {
                          e.stopPropagation();
                          exportRowCsv(t);
                        }}
                        className="text-ink hover:text-brand-500"
                      >
                        <Upload className="h-4 w-4" />
                      </button>
                    ) : (
                      <ChevronRight className="h-4 w-4 text-ink" aria-hidden="true" />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {isLoading && <p className="py-12 text-center text-sm text-muted">Loading…</p>}
        {!isLoading && rows.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-lg font-medium text-ink">{search ? "No matching activity" : "No activity yet"}</p>
            <p className="mt-1 text-sm text-muted">
              {search ? "Try a different search." : "Activities will be displayed here."}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4">
        <span className="text-sm text-muted">
          Showing {rows.length} of {total.toLocaleString()} activity entries
        </span>
        {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}
      </div>

      {open && <TransactionDetails row={open} onClose={() => setOpen(null)} />}
    </section>
  );
}