import { Copy } from "lucide-react";
import { toast } from "sonner";

import { naira } from "../../utils/adminData";

const STATUS_STYLE = {
  approved: "bg-green-50 text-green-600",
  pending: "bg-amber-50 text-amber-600",
  "not submitted": "bg-slate-100 text-slate-500",
  failed: "bg-red-50 text-red-600",
};

function Field({ label, value }) {
  return (
    <div className="mt-4 first:mt-0">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-base font-medium text-ink">{value || "Not provided"}</p>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <section className="rounded-2xl bg-slate-50 p-4">
      <h2 className="px-1 pb-4 text-lg text-ink">{title}</h2>
      <div className="rounded-2xl border border-line bg-white p-4">{children}</div>
    </section>
  );
}

export default function UserProfileTab({ profile, kycItems }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.accountNumber);
      toast.success("Account number copied");
    } catch {
      toast.error("Couldn't copy. Select the number and copy it manually.");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <div className="space-y-6">
        <Card title="Account Details">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted">Account Number:</p>
              <p className="mt-1 text-3xl font-semibold text-ink">{profile.accountNumber ?? "Not issued"}</p>
            </div>
            {profile.accountNumber && (
              <button type="button" aria-label="Copy account number" onClick={copy} className="text-ink">
                <Copy className="h-5 w-5" />
              </button>
            )}
          </div>
          <Field label="Account Name:" value={profile.accountName} />
          <Field label="Bank Name:" value={profile.bank} />
        </Card>

        <Card title="Other Details">
          <Field label="Salary Amount" value={profile.salary ? naira(profile.salary) : null} />
          <Field label="Phone Number:" value={profile.phone} />
          <Field label="Government ID / BVN / NIN:" value={profile.govId} />
        </Card>
      </div>

      <Card title="KYC Verification Checklist:">
        <div className="divide-y divide-line">
          {kycItems.length === 0 && <p className="text-sm text-muted">No verification steps yet</p>}
          {kycItems.map((item) => (
            <div key={item.name} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div>
                <p className="text-base text-ink">{item.name}</p>
                <p className="mt-1 text-sm text-muted">
                  {item.submitted ? `Submitted: ${item.submitted}` : "Not submitted yet"}
                </p>
              </div>
              <div className="text-right">
                <span className={`rounded-full px-2.5 py-1 text-xs capitalize ${STATUS_STYLE[item.status]}`}>
                  {item.status === "approved" ? "Approved" : item.status}
                </span>
                {item.by && <p className="mt-2 text-sm text-muted">by: {item.by}</p>}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
