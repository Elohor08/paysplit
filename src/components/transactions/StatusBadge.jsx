const STYLES = {
  success: "bg-green-50 text-green-600",
  pending: "bg-amber-50 text-amber-600",
  processing: "bg-blue-50 text-blue-600",
  failed: "bg-red-50 text-red-600",
  reversed: "bg-slate-100 text-slate-600",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs capitalize ${STYLES[status] ?? STYLES.reversed}`}>
      {status || "—"}
    </span>
  );
}