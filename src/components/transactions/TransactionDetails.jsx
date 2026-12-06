import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Upload, X } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { transactionService } from "../../services/transactionService";
import { formatDateTimeLong } from "../../utils/dashboardData";
import { downloadBlob } from "../../utils/download";
import { formatNairaSmart } from "../../utils/money";

const TYPE_LABEL = { wallet: "Wallet", beneficiary: "Beneficiary", salary: "Salary" };

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}

export default function TransactionDetails({ row, onClose }) {
  // The list row already has what we need. The receipt only adds settlement details if it loads.
  const { data: receipt } = useQuery({
    queryKey: ["transaction", row.id],
    queryFn: () => transactionService.get(row.id),
  });

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rc = receipt?.transaction ?? receipt?.receipt ?? receipt ?? {};
  const reference = rc.providerReference ?? rc.reference ?? row.reference;
  const when = rc.completedAt ?? rc.createdAt ?? row.date;
  const isSalary = row.kind === "salary";

  const exportReceipt = () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      "Reference,Recipient / Destination,Type,Status,Timestamp,Amount (NGN)",
      [reference, row.title, TYPE_LABEL[row.kind], row.status, formatDateTimeLong(when), row.amount / 100]
        .map(esc)
        .join(","),
    ].join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv" }), `${reference}.csv`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Transaction Details"
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute right-4 top-[72px] w-[min(92vw,400px)] rounded-2xl bg-white p-4 shadow-2xl sm:right-9"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Transaction Details</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="text-slate-500 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-line p-4 text-center">
          <p className="text-xs text-muted">{isSalary ? "Amount Received" : "Total Disbursed Amount"}</p>
          <p className="mt-1 text-3xl font-semibold text-ink">{formatNairaSmart(Math.abs(row.amount))}</p>
          <div className="mt-2">
            <StatusBadge status={row.status} />
          </div>
        </div>

        <div className="mt-3 divide-y divide-line rounded-xl border border-line px-4">
          <Row label={isSalary ? "Sender" : "Recipient / Destination"} value={row.title} />
          <Row label="Destination Type" value={TYPE_LABEL[row.kind]} />
          <Row label="Timestamp" value={formatDateTimeLong(when)} />
          <Row label="Settlement Reference" value={`Ref: ${reference}`} />
        </div>

        <div className="mt-3 flex justify-end border-t border-line pt-3">
          <button type="button" onClick={exportReceipt} className="flex items-center gap-2 text-sm text-ink hover:text-brand-500">
            <Upload className="h-4 w-4" /> Export
          </button>
        </div>
      </div>
    </div>
  );
}