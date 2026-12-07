import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react";

import DataPanel from "./DataPanel";
import Modal from "../common/Modal";
import StatusBadge from "../transactions/StatusBadge";
import { naira, toTransactionDetail } from "../../utils/adminData";
import { adminService } from "../../services/adminService";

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

// The row is shown straight away; the full record (GET /admin/users/{id}/transactions/{reference})
// adds fee, narration and the recipient's bank details once it loads.
function DetailModal({ userId, row, onClose }) {
  const q = useQuery({
    queryKey: ["admin", "user", userId, "transaction", row.reference],
    queryFn: () => adminService.transaction(userId, row.reference),
    enabled: Boolean(userId && row.reference),
  });
  const d = q.data ? toTransactionDetail(q.data) : null;

  return (
    <Modal title="Transaction Details" onClose={onClose}>
      <div className="rounded-xl border border-line p-4 text-center">
        <p className="text-xs text-muted">{row.amount > 0 ? "Amount Received" : "Total Disbursed Amount"}</p>
        <p className="mt-1 text-3xl font-semibold text-ink">{naira(Math.abs(row.amount))}</p>
        <div className="mt-2">
          <StatusBadge status={d?.status ?? row.status} />
        </div>
      </div>
      <div className="mt-3 divide-y divide-line rounded-xl border border-line px-4">
        <Row label={row.amount > 0 ? "Sender" : "Recipient / Destination"} value={row.title} />
        {d?.recipient && <Row label="Recipient account" value={d.recipient} />}
        <Row label="Destination Type" value={KIND_LABEL[row.kind]} />
        {d?.narration && <Row label="Narration" value={d.narration} />}
        {d && d.fee > 0 && <Row label="Fee" value={naira(d.fee)} />}
        <Row label="Timestamp" value={row.date} />
        {d?.completed && d.completed !== row.date && <Row label="Completed" value={d.completed} />}
        <Row label="Settlement Reference" value={`Ref: ${d?.settlementReference ?? row.reference}`} />
      </div>
      {q.isLoading && <p className="mt-2 text-center text-xs text-muted">Loading full details…</p>}
    </Modal>
  );
}

// userId: when given, the details modal loads the full transaction from the admin API.
export default function TransactionsTable({ title, rows, filters, filterRow, userId }) {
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

      {open && <DetailModal userId={userId} row={open} onClose={() => setOpen(null)} />}
    </>
  );
}
