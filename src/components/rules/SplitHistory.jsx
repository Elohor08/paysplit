import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";

import Modal from "../common/Modal";
import Pagination from "../transactions/Pagination";
import StatusBadge from "../transactions/StatusBadge";
import { splitRunService } from "../../services/splitRunService";
import { find, formatDateTime, list, num, text } from "../../utils/dashboardData";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatNairaSmart } from "../../utils/money";

const PAGE_SIZE = 5;
const th = "px-4 py-3 text-left text-xs font-normal text-muted whitespace-nowrap";
const td = "px-4 py-4 text-sm text-ink align-middle";

const TRIGGER = { automatic: "Automatic", auto: "Automatic", manual: "Run Now", run_now: "Run Now", runnow: "Run Now" };

// Money is kobo. Field names differ between the API and the local engine, so look for each.
function normalizeRun(r = {}) {
  const items = list(r, ["items", "transactions", "allocations"]);
  const skippedList = list(r, ["skipped", "skippedRules"]);
  const skipped = skippedList.length ? skippedList : items.filter((i) => i.status === "skipped");
  const done = items.filter((i) => i.status !== "skipped");
  return {
    id: r.id,
    reference: r.reference ?? null,
    date: r.createdAt ?? r.ranAt ?? r.completedAt ?? null,
    trigger: TRIGGER[String(r.trigger ?? r.source ?? r.type ?? "").toLowerCase()] ?? (text(r.trigger) || "Split"),
    credited: num(find(r, ["credited", "creditedAmount", "salaryAmount", "startingBalance", "balanceBefore"])),
    allocated: num(find(r, ["allocated", "totalAllocated", "allocatedAmount", "totalSplit"])),
    remaining: num(find(r, ["remaining", "remainingBalance", "balanceAfter", "leftover"])),
    splits: num(r.splitCount ?? r.splits ?? done.length),
    skippedCount: num(r.skippedCount ?? skipped.length),
    items: done.map((i) => ({
      key: i.id ?? i.reference ?? i.ruleId,
      name: text(i.destination ?? i.destinationName ?? i.title ?? i.ruleName) || "—",
      rule: text(i.ruleName ?? i.rule) || null,
      amount: Math.abs(num(i.amount ?? i.signedAmount)),
      status: i.status ?? "success",
    })),
    skipped: skipped.map((i, n) => ({
      key: i.ruleId ?? i.id ?? n,
      name: text(i.ruleName ?? i.name ?? i.rule) || "Rule",
      reason: i.reason ?? i.message ?? "Skipped",
    })),
  };
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}

function RunDetail({ id, onClose }) {
  const q = useQuery({ queryKey: ["split-run", id], queryFn: () => splitRunService.get(id) });
  const run = q.data ? normalizeRun(q.data?.run ?? q.data) : null;

  return (
    <Modal title="Split run details" onClose={onClose}>
      {q.isLoading && <p className="py-8 text-center text-sm text-muted">Loading…</p>}
      {q.isError && <p className="py-8 text-center text-sm text-red-600">{getErrorMessage(q.error)}</p>}
      {run && (
        <>
          <div className="divide-y divide-line rounded-xl border border-line px-4">
            <Row label="When" value={formatDateTime(run.date)} />
            <Row label="Type" value={run.trigger} />
            {run.reference && <Row label="Reference" value={run.reference} />}
            {run.credited > 0 && <Row label="Salary split" value={formatNairaSmart(run.credited)} />}
            <Row label="Allocated" value={formatNairaSmart(run.allocated)} />
            {run.remaining > 0 && <Row label="Left in salary account" value={formatNairaSmart(run.remaining)} />}
          </div>

          <p className="mt-4 text-sm font-medium text-ink">Allocations</p>
          <div className="mt-2 divide-y divide-line rounded-xl border border-line px-4">
            {run.items.length === 0 && <p className="py-3 text-sm text-muted">Nothing was allocated.</p>}
            {run.items.map((i) => (
              <div key={i.key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate text-ink">{i.name}</span>
                  {i.rule && i.rule !== i.name && <span className="block text-xs text-muted">{i.rule}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={i.status} />
                  <span className="font-medium text-ink">{formatNairaSmart(i.amount)}</span>
                </span>
              </div>
            ))}
          </div>

          {run.skipped.length > 0 && (
            <>
              <p className="mt-4 text-sm font-medium text-ink">Skipped rules</p>
              <div className="mt-2 divide-y divide-line rounded-xl border border-amber-200 bg-amber-50/50 px-4">
                {run.skipped.map((s) => (
                  <div key={s.key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-ink">{s.name}</span>
                    <span className="text-xs text-amber-700">{s.reason}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}

// "Split History": every automatic split and Run Now, newest first.
export default function SplitHistory() {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  const q = useQuery({
    queryKey: ["split-runs", page],
    queryFn: () => splitRunService.list({ page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
  const runs = list(q.data, ["runs", "splitRuns"]).map(normalizeRun);
  const total = num(q.data?.pagination?.total ?? q.data?.total ?? q.data?.meta?.total ?? runs.length);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="rounded-2xl bg-slate-50 p-4">
      <h2 className="px-1 pb-4 text-lg text-ink">Split History</h2>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Date</th>
              <th className={th}>Type</th>
              <th className={th}>Allocated</th>
              <th className={th}>Splits</th>
              <th className={th}>Skipped</th>
              <th className={`${th} text-right`}>Details</th>
            </tr>
          </thead>
          <tbody>
            {q.isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                  Loading…
                </td>
              </tr>
            )}
            {q.isError && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-red-600">
                  {getErrorMessage(q.error)}
                </td>
              </tr>
            )}
            {q.isSuccess && runs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                  No splits yet. They appear here after a salary arrives or you press Run Now.
                </td>
              </tr>
            )}
            {runs.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className={`${td} whitespace-nowrap`}>{formatDateTime(r.date)}</td>
                <td className={td}>{r.trigger}</td>
                <td className={`${td} whitespace-nowrap font-medium`}>{formatNairaSmart(r.allocated)}</td>
                <td className={td}>{r.splits}</td>
                <td className={td}>{r.skippedCount > 0 ? <span className="text-amber-600">{r.skippedCount}</span> : 0}</td>
                <td className={`${td} text-right`}>
                  <button type="button" aria-label="View split run" onClick={() => setOpenId(r.id)} className="text-ink">
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="mt-4 flex justify-end">
          <Pagination page={Math.min(page, totalPages)} totalPages={totalPages} onChange={setPage} />
        </div>
      )}

      {openId && <RunDetail id={openId} onClose={() => setOpenId(null)} />}
    </section>
  );
}
