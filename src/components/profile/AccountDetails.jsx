import { Copy } from "lucide-react";
import { copyText } from "../../utils/clipboard";

function Field({ label, value }) {
  return (
    <div className="mt-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-0.5 text-base font-medium text-ink">{value || "—"}</p>
    </div>
  );
}

export default function AccountDetails({ account, fallbackName }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted">Account Number:</p>
        {account.number && (
          <button type="button" aria-label="Copy account number" onClick={() => copyText(account.number, "Account number copied")}>
            <Copy className="h-5 w-5 text-ink hover:text-brand-500" />
          </button>
        )}
      </div>
      {account.number ? (
        <p className="mt-1 break-all text-4xl font-medium text-ink">{account.number}</p>
      ) : (
        <>
          <p className="mt-1 text-2xl font-medium text-ink">Not issued yet</p>
          <p className="mt-1 text-xs text-muted">Your salary account is issued once your identity is verified.</p>
        </>
      )}
      <Field label="Account Name:" value={account.name ?? fallbackName} />
      <Field label="Bank Name:" value={account.bank} />
    </div>
  );
}