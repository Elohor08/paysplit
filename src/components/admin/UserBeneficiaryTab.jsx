import { useState } from "react";
import { Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";

import DataPanel from "./DataPanel";
import ConfirmModal from "../common/ConfirmModal";
import Modal from "../common/Modal";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
];

const mask = (n) => `*****${String(n).slice(-4)}`;

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}

export default function UserBeneficiaryTab({ beneficiaries, onDelete }) {
  const [rows, setRows] = useState(beneficiaries);
  const [viewing, setViewing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const columns = [
    {
      label: "Recipient / Entity",
      render: (b) => (
        <span>
          {b.name}
          {b.status === "paused" && (
            <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-600">Paused</span>
          )}
        </span>
      ),
    },
    { label: "Bank Name", render: (b) => b.bank },
    { label: "Account Number", render: (b) => <span className="whitespace-nowrap">{mask(b.accountNumber)}</span> },
    {
      label: "Category",
      render: (b) => (
        <span className="whitespace-nowrap rounded-lg border border-line px-2.5 py-1 text-xs">{b.category}</span>
      ),
    },
    { label: "Next split", render: (b) => <span className="whitespace-nowrap">{b.nextSplit}</span> },
    {
      label: "Action",
      align: "right",
      render: (b) => (
        <div className="flex items-center justify-end gap-3">
          <button type="button" aria-label={`View ${b.name}`} onClick={() => setViewing(b)} className="text-ink">
            <Eye className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${b.name}`}
            onClick={() => setToDelete(b)}
            className="text-red-500 hover:text-red-600"
          >
            <Trash2 className="h-[18px] w-[18px]" />
          </button>
        </div>
      ),
    },
  ];

  const confirmDelete = () => {
    onDelete?.(toDelete); // removes it from the user's local store
    setRows((prev) => prev.filter((b) => b.id !== toDelete.id));
    toast.success("Beneficiary deleted");
    setToDelete(null);
  };

  return (
    <>
      <DataPanel
        title="All Beneficiary"
        rows={rows}
        columns={columns}
        filters={FILTERS}
        filterRow={(b, f) => f === "all" || b.status === f}
        searchText={(b) => `${b.name} ${b.bank} ${b.category}`}
        noun="beneficiaries"
        empty="No beneficiaries yet"
      />

      {viewing && (
        <Modal title={viewing.name} subtitle="Beneficiary details" onClose={() => setViewing(null)}>
          <div className="divide-y divide-line rounded-xl border border-line px-4">
            <Row label="Bank Name" value={viewing.bank} />
            <Row label="Account Number" value={mask(viewing.accountNumber)} />
            <Row label="Category" value={viewing.category} />
            <Row label="Next split" value={viewing.nextSplit} />
            <Row label="Status" value={<span className="capitalize">{viewing.status}</span>} />
          </div>
        </Modal>
      )}

      {toDelete && (
        <ConfirmModal
          title="Delete beneficiary?"
          message={`${toDelete.name} will be removed from this user's beneficiaries.`}
          confirmLabel="Delete"
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}