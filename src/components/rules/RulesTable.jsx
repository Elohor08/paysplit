import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pause, Pencil, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";

import ConfirmModal from "../common/ConfirmModal";
import PillTabs from "../common/PillTabs";
import SearchBox from "../common/SearchBox";
import Pagination from "../transactions/Pagination";
import useDebounce from "../../hooks/useDebounce";
import { splitRuleService } from "../../services/splitRuleService";
import { formatDateTime } from "../../utils/dashboardData";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatNairaSmart } from "../../utils/money";
import { methodLabel, normalizeRulePage } from "../../utils/splitRuleData";

const PAGE_SIZE = 5;
const TABS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
];
const checkbox = "h-4 w-4 rounded border-line accent-brand-500";

export default function RulesTable({ onEdit }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("all");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const [toDelete, setToDelete] = useState(null);
  const search = useDebounce(term.trim(), 400);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["split-rules", "page", status, search, page],
    queryFn: () =>
      splitRuleService.page({
        page,
        limit: PAGE_SIZE,
        ...(status !== "all" ? { status } : {}),
        ...(search ? { search } : {}),
      }),
    placeholderData: (prev) => prev,
  });

  const { rows, total } = normalizeRulePage(data);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const toggleStatus = useMutation({
    mutationFn: (rule) => splitRuleService.update(rule.id, { status: rule.status === "paused" ? "active" : "paused" }),
    onSuccess: (_res, rule) => {
      queryClient.invalidateQueries();
      toast.success(rule.status === "paused" ? "Rule resumed" : "Rule paused");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id) => splitRuleService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Rule deleted");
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
        <h2 className="text-lg text-ink">All Salary Rules</h2>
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
        <table className={`w-full min-w-[860px] text-left text-sm transition-opacity ${isFetching ? "opacity-60" : ""}`}>
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="w-12 px-4 py-4">
                <input type="checkbox" aria-label="Select all" checked={allSelected} onChange={toggleAll} className={checkbox} />
              </th>
              <th className="px-2 py-4 font-normal">Rule Name</th>
              <th className="px-4 py-4 font-normal">Destination</th>
              <th className="px-4 py-4 font-normal">Method</th>
              <th className="px-4 py-4 font-normal">Date Created</th>
              <th className="px-4 py-4 font-normal">Allocated This Month</th>
              <th className="px-4 py-4 text-right font-normal">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const paused = r.status === "paused";
              return (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${r.name}`}
                      checked={selected.has(r.id)}
                      onChange={() => toggle(r.id)}
                      className={checkbox}
                    />
                  </td>
                  <td className="px-2 py-3.5 text-ink">
                    {r.name}
                    {paused && (
                      <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-600">Paused</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-ink">{r.destinationLabel}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-ink">{methodLabel(r)}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-ink">{formatDateTime(r.createdAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-medium text-ink">
                    {formatNairaSmart(r.allocatedThisMonth)}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        aria-label={paused ? `Resume ${r.name}` : `Pause ${r.name}`}
                        title={paused ? "Resume rule" : "Pause rule"}
                        disabled={toggleStatus.isPending}
                        onClick={() => toggleStatus.mutate(r)}
                        className="text-ink hover:text-brand-500 disabled:opacity-50"
                      >
                        {paused ? <Play className="h-[18px] w-[18px]" /> : <Pause className="h-[18px] w-[18px]" />}
                      </button>
                      <button type="button" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)} className="text-ink hover:text-brand-500">
                        <Pencil className="h-[18px] w-[18px]" />
                      </button>
                      <button type="button" aria-label={`Delete ${r.name}`} onClick={() => setToDelete(r)} className="text-red-500 hover:text-red-600">
                        <Trash2 className="h-[18px] w-[18px]" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {isLoading && <p className="py-12 text-center text-sm text-muted">Loading…</p>}
        {!isLoading && rows.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-lg font-medium text-ink">{search ? "No matching rule" : "No split rules yet"}</p>
            <p className="mt-1 text-sm text-muted">
              {search ? "Try a different search." : "Add a rule to start splitting your salary automatically."}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4">
        <span className="text-sm text-muted">
          Showing {rows.length} of {total.toLocaleString()} rules
        </span>
        {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}
      </div>

      {toDelete && (
        <ConfirmModal
          title="Delete split rule?"
          message={`"${toDelete.name}" will stop splitting your salary. Past splits stay in your history.`}
          confirmLabel="Delete"
          loading={remove.isPending}
          onCancel={() => setToDelete(null)}
          onConfirm={() => remove.mutate(toDelete.id)}
        />
      )}
    </section>
  );
}