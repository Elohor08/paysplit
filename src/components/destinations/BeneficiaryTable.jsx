import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import ConfirmModal from "../common/ConfirmModal";
import PillTabs from "../common/PillTabs";
import SearchBox from "../common/SearchBox";
import Pagination from "../transactions/Pagination";
import useDebounce from "../../hooks/useDebounce";
import { beneficiaryService } from "../../services/beneficiaryService";
import { formatNextSplit, maskAccountNumber, normalizeBeneficiaryPage } from "../../utils/destinationData";
import getErrorMessage from "../../utils/getErrorMessage";

const PAGE_SIZE = 5;
const TABS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
];
const checkbox = "h-4 w-4 rounded border-line accent-brand-500";

export default function BeneficiaryTable({ onEdit }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("all");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const [toDelete, setToDelete] = useState(null);
  const search = useDebounce(term.trim(), 400);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["beneficiaries", "page", status, search, page],
    queryFn: () =>
      beneficiaryService.page({
        page,
        limit: PAGE_SIZE,
        ...(status !== "all" ? { status } : {}),
        ...(search ? { search } : {}),
      }),
    placeholderData: (prev) => prev,
  });

  const { rows, total } = normalizeBeneficiaryPage(data);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const remove = useMutation({
    mutationFn: (id) => beneficiaryService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Beneficiary deleted");
      setToDelete(null);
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
    <section className="rounded-3xl border border-line bg-slate-50 p-2 sm:p-3">
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
        <h2 className="text-lg text-ink">All Beneficiary</h2>
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox
            value={term}
            onChange={(v) => {
              setTerm(v);
              setPage(1);
            }}
          />
          <PillTabs
            tabs={TABS}
            value={status}
            onChange={(k) => {
              setStatus(k);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="mt-2 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className={`w-full min-w-[760px] text-left text-sm transition-opacity ${isFetching ? "opacity-60" : ""}`}>
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="w-12 px-4 py-4">
                <input type="checkbox" aria-label="Select all" checked={allSelected} onChange={toggleAll} className={checkbox} />
              </th>
              <th className="px-2 py-4 font-normal">Recipient / Entity</th>
              <th className="px-4 py-4 font-normal">Bank Name</th>
              <th className="px-4 py-4 font-normal">Account Number</th>
              <th className="px-4 py-4 font-normal">Category</th>
              <th className="px-4 py-4 font-normal">Next split</th>
              <th className="px-4 py-4 text-right font-normal">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3.5">
                  <input
                    type="checkbox"
                    aria-label={`Select ${b.name}`}
                    checked={selected.has(b.id)}
                    onChange={() => toggle(b.id)}
                    className={checkbox}
                  />
                </td>
                <td className="px-2 py-3.5 text-ink">
                  {b.name}
                  {b.status === "paused" && (
                    <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-600">Paused</span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-ink">{b.bank}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-ink">{maskAccountNumber(b.accountNumber)}</td>
                <td className="px-4 py-3.5">
                  {b.category && (
                    <span className="whitespace-nowrap rounded-lg border border-line px-2.5 py-1 text-xs text-ink">
                      {b.category}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-ink">{formatNextSplit(b.nextSplit)}</td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center justify-end gap-3">
                    <Link to={`/destination/beneficiaries/${b.id}`} aria-label={`View ${b.name}`} className="text-ink hover:text-brand-500">
                      <Eye className="h-[18px] w-[18px]" />
                    </Link>
                    <button type="button" aria-label={`Edit ${b.name}`} onClick={() => onEdit(b)} className="text-ink hover:text-brand-500">
                      <Pencil className="h-[18px] w-[18px]" />
                    </button>
                    <button type="button" aria-label={`Delete ${b.name}`} onClick={() => setToDelete(b)} className="text-red-500 hover:text-red-600">
                      <Trash2 className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {isLoading && <p className="py-12 text-center text-sm text-muted">Loading…</p>}
        {!isLoading && rows.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-lg font-medium text-ink">{search ? "No matching beneficiary" : "No beneficiary yet"}</p>
            <p className="mt-1 text-sm text-muted">
              {search ? "Try a different search." : "Add an external bank account to send part of your salary to."}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4">
        <span className="text-sm text-muted">
          Showing {rows.length} of {total.toLocaleString()} beneficiaries
        </span>
        {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}
      </div>

      {toDelete && (
        <ConfirmModal
          title="Delete beneficiary?"
          message={`${toDelete.name} will be removed, and its split rule will be deleted too. Past transfers stay in your history.`}
          confirmLabel="Delete"
          loading={remove.isPending}
          onCancel={() => setToDelete(null)}
          onConfirm={() => remove.mutate(toDelete.id)}
        />
      )}
    </section>
  );
}