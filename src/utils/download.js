import { formatDateTimeLong } from "./dashboardData";

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// One-row receipt for a single transaction.
export function exportRowCsv(row) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    "Reference,Recipient / Destination,Status,Timestamp,Amount (NGN)",
    [row.reference, row.label, row.status, formatDateTimeLong(row.date), row.amount / 100].map(esc).join(","),
  ].join("\n");
  downloadBlob(new Blob([csv], { type: "text/csv" }), `${row.reference}.csv`);
}