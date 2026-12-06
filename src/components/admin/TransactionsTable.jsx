import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react";

import DataPanel from "./DataPanel";
import Modal from "../common/Modal";
import StatusBadge from "../transactions/StatusBadge";
import { naira } from "../../utils/adminData";

const KIND_STYLE = {
  wallet: { chip: "bg-blue-50 text-blue-500", amount: "text-blue-500" },
  beneficiary: { chip: "bg-red-50 text-red-500", amount: "text-red-500" },
  salary: { chip: "bg-green-50 text-green-600", amount: "text-green-600" },
};
const KIND_LABEL = { wallet: "Wallet", beneficiary: "Beneficiary", salary: "Salary" };

const money = (n) => `${n < 0 ? "-" : ""}${naira(Math.abs(n))}`;

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}

export default function TransactionsTable({ title, rows, filters, filterRow }) {
  const [open, setOpen] = useState(null);

  const columns = [
    { label: "Reference", render: (t) => <span className="whitespace-nowrap">{t.reference}</span> },
    {
      label: "Destination",
      render: (t) => {
        const Icon = t.amount < 0 ? ArrowUpRight : ArrowDownLeft;
        return (
          <div className="flex items-center gap-3">
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${KIND_STYLE[t.kind].chip}`}>
              <Icon className="h-4 w-4" />
            </span>
            {t.title}
          </div>
        );
      },
    },
    {
      label: "Category",
      render: (t) => (
        <span className="whitespace-nowrap rounded-lg border border-line px-2.5 py-1 text-xs">{t.category}</span>
      ),
    },
    { label: "Date", render: (t) => <span className="whitespace-nowrap">{t.date}</span> },
    { label: "Status", render: (t) => <StatusBadge status={t.status} /> },
    {
      label: "Amount",
      render: (t) => (
        <span className={`whitespace-nowrap font-medium ${KIND_STYLE[t.kind].amount}`}>{money(t.amount)}</span>
      ),
    },
    {
      label: "Details",
      align: "right",
      render: (t) => (
        <button type="button" aria-label={`View ${t.reference}`} onClick={() => setOpen(t)} className="text-ink">
          <ChevronRight className="h-5 w-5" />
        </button>
      ),
    },
  ];

  return (
    <>
      <DataPanel
        title={title}
        rows={rows}
        columns={columns}
        filters={filters}
        filterRow={filterRow}
        searchText={(t) => `${t.reference} ${t.title} ${t.category}`}
        noun="activity entries"
        empty="No transactions yet"
      />

      {open && (
        <Modal title="Transaction Details" onClose={() => setOpen(null)}>
          <div className="rounded-xl border border-line p-4 text-center">
            <p className="text-xs text-muted">{open.amount > 0 ? "Amount Received" : "Total Disbursed Amount"}</p>
            <p className="mt-1 text-3xl font-semibold text-ink">{naira(Math.abs(open.amount))}</p>
            <div className="mt-2">
              <StatusBadge status={open.status} />
            </div>
          </div>
          <div className="mt-3 divide-y divide-line rounded-xl border border-line px-4">
            <Row label={open.amount > 0 ? "Sender" : "Recipient / Destination"} value={open.title} />
            <Row label="Destination Type" value={KIND_LABEL[open.kind]} />
            <Row label="Timestamp" value={open.date} />
            <Row label="Settlement Reference" value={`Ref: ${open.reference}`} />
          </div>
        </Modal>
      )}
    </>
  );
}
