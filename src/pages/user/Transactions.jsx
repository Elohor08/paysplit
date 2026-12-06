import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Search, Upload } from "lucide-react";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Button from "../../components/common/Button";
import Pagination from "../../components/transactions/Pagination";
import StatusBadge from "../../components/transactions/StatusBadge";
import TransactionDetails from "../../components/transactions/TransactionDetails";
import useDebounce from "../../hooks/useDebounce";
import { transactionService } from "../../services/transactionService";
import { formatDateTime, normalizeTransactions } from "../../utils/dashboardData";
import { downloadBlob } from "../../utils/download";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatNairaSmart } from "../../utils/money";

const PAGE_SIZE = 10;

const TABS = [
  { key: "all", label: "All" },
  { key: "wallet", label: "Wallet" },
  { key: "beneficiary", label: "Beneficiary" },
];

// Full class names so Tailwind can see them at build time.
const KIND = {
  salary: { amount: "text-green-600", icon: "bg-green-50 text-green-600", Icon: ArrowDownLeft },
  wallet: { amount: "text-brand-500", icon: "bg-brand-50 text-brand-500", Icon: ArrowUpRight },
  beneficiary: { amount: "text-red-600", icon: "bg-red-50 text-red-600", Icon: ArrowUpRight },
};

const checkbox = "h-4 w-4 rounded border-line accent-brand-500";

export default function Transactions() {
  const [tab, setTab] = useState("all");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const [open, setOpen] = useState(null);
  const search = useDebounce(term.trim(), 400);

  const filters = { ...(tab !== "all" && { type: tab }), ...(search && { search }) };

  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: ["transactions", "list", tab, search, page],
    queryFn: () => transactionService.list({ page, limit: PAGE_SIZE, ...filters }),
    placeholderData: (prev) => prev,
  });

  const { rows, total } = normalizeTransactions(data);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const exportCsv = useMutation({
    mutationFn: () => transactionService.exportCsv(filters),
    onSuccess: (blob) => {
      downloadBlob(blob, `paysplit-statement-${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success("Statement downloaded");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));

  return (
    <PageContainer>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl text-ink">Transactions</h1>
          <p className="mt-2 text-sm text-muted">
            <Link to="/dashboard" className="text-brand-500 hover:underline">
              Dashboard
            </Link>{" "}
            <span className="mx-1">/</span> Transactions
          </p>
        </div>
        <Button
          onClick={() => exportCsv.mutate()}
          loading={exportCsv.isPending}
          className="!h-[60px] !w-auto px-6"
        >
          <Upload className="h-4 w-4" /> Export Statement CSV
        </Button>
      </div>

      <div className="mt-6 rounded-[28px] border border-line bg-white p-3 sm:p-4">
        <div className="rounded-3xl border border-line bg-slate-50 p-2 sm:p-3">
          <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
            <h2 className="text-lg text-ink">Transaction & Splits History</h2>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm text-muted focus-within:border-brand-500">
                <Search className="h-4 w-4" />
                <input
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search"
                  aria-label="Search transactions"
                  className="w-36 bg-transparent text-ink outline-none placeholder:text-muted"
                />
              </label>
              <div role="tablist" className="inline-flex rounded-xl border border-line bg-white p-1">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => {
                      setTab(t.key);
                      setPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-sm ${
                      tab === t.key ? "bg-slate-100 font-medium text-ink" : "text-slate-500"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className={`w-full min-w-[900px] text-left text-sm transition-opacity ${isFetching ? "opacity-60" : ""}`}>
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
                  <th className="w-10" />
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
                        <ChevronRight className="h-4 w-4 text-ink" aria-hidden="true" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {isLoading && <p className="py-12 text-center text-sm text-muted">Loading transactions…</p>}
            {!isLoading && rows.length === 0 && (
              <div className="py-14 text-center">
                <p className="text-lg font-medium text-ink">
                  {isError ? "Couldn't load transactions" : search ? "No matching transactions" : "No transactions yet"}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {isError
                    ? "Please refresh to try again."
                    : search
                    ? "Try a different search."
                    : "Salary and split activity will be displayed here."}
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
        </div>
      </div>

      {open && <TransactionDetails row={open} onClose={() => setOpen(null)} />}
    </PageContainer>
  );
}