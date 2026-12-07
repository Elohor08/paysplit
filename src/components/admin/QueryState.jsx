import getErrorMessage from "../../utils/getErrorMessage";

// Loading / error placeholder for an admin query. Renders nothing once data is in.
export default function QueryState({ query, label = "data" }) {
  if (query.isPending) {
    return <p className="rounded-2xl bg-slate-50 py-10 text-center text-sm text-muted">Loading {label}…</p>;
  }
  if (query.isError) {
    return (
      <div className="rounded-2xl bg-slate-50 py-10 text-center text-sm">
        <p className="text-red-600">{getErrorMessage(query.error)}</p>
        <button type="button" onClick={() => query.refetch()} className="mt-2 text-brand-500 underline">
          Try again
        </button>
      </div>
    );
  }
  return null;
}
