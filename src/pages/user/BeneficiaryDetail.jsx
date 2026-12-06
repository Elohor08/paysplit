import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import ActivityPanel from "../../components/destinations/ActivityPanel";
import RuleModal from "../../components/destinations/RuleModal";
import { beneficiaryService } from "../../services/beneficiaryService";
import { formatModified, normalizeBeneficiaryDetail, ruleValueLabel } from "../../utils/destinationData";
import { formatNairaSmart } from "../../utils/money";

function Field({ label, value }) {
  return (
    <div className="mt-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-0.5 text-base font-medium text-ink">{value || "—"}</p>
    </div>
  );
}

export default function BeneficiaryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ruling, setRuling] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["beneficiary", id],
    queryFn: () => beneficiaryService.get(id),
  });
  const b = normalizeBeneficiaryDetail(data);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(b.accountNumber);
      toast.success("Account number copied");
    } catch {
      toast.error("Couldn't copy. Select the number and copy it manually.");
    }
  };

  if (isLoading) {
    return (
      <PageContainer>
        <p className="py-24 text-center text-sm text-muted">Loading beneficiary…</p>
      </PageContainer>
    );
  }
  if (isError || !b.id) {
    return (
      <PageContainer>
        <p className="py-24 text-center text-sm text-muted">
          We couldn't find this beneficiary.{" "}
          <Link to="/destination" state={{ tab: "beneficiaries" }} className="text-brand-500 underline">
            Back to destinations
          </Link>
        </p>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="text-2xl text-ink">Destinations</h1>
      <Breadcrumb
        items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Destinations", to: "/destination" },
          { label: b.name },
        ]}
      />

      <div className="mt-6 rounded-[28px] border border-line bg-white p-3 sm:p-4">
        <div className="flex items-center gap-4 px-1 pb-4">
          <button
            type="button"
            aria-label="Back"
            onClick={() => navigate("/destination", { state: { tab: "beneficiaries" } })}
            className="text-ink"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2 className="text-xl text-ink">{b.name}</h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="rounded-3xl bg-slate-50 p-2">
              <div className="rounded-2xl bg-gradient-to-b from-brand-50 to-white p-5">
                <div className="flex items-center justify-between text-ink">
                  <span className="text-base">Total Allocated</span>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-8 text-3xl font-semibold text-ink">{formatNairaSmart(b.allocated)}</p>
                <p className="mt-1 text-sm text-muted">Cumulative salary split</p>
              </div>

              <h3 className="px-3 pb-2 pt-5 text-lg text-ink">Linked Rule</h3>
              <div className="rounded-2xl border border-line bg-white p-4">
                {b.rule ? (
                  <>
                    <p className="text-sm text-muted">Allocation Method & Value</p>
                    <p className="mt-1 text-xl font-medium text-ink">{ruleValueLabel(b.rule)}</p>
                    <button
                      type="button"
                      onClick={() => setRuling(true)}
                      className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand-500 text-sm text-brand-500 hover:bg-brand-50"
                    >
                      <RefreshCw className="h-4 w-4" /> Reconfigure Rule
                    </button>
                    <p className="mt-3 text-sm text-muted">Last Modified: {formatModified(b.rule.updatedAt)}</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted">No split rule is linked to this beneficiary yet.</p>
                    <button
                      type="button"
                      onClick={() => setRuling(true)}
                      className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-brand-500 text-sm text-white hover:bg-brand-600"
                    >
                      Create Rule
                    </button>
                  </>
                )}
              </div>

              <div className="mt-4 rounded-2xl border border-line bg-white p-4">
                <div className="flex items-start justify-between">
                  <p className="text-sm text-muted">Account Number:</p>
                  <button type="button" aria-label="Copy account number" onClick={copy} className="text-ink hover:text-brand-500">
                    <Copy className="h-5 w-5" />
                  </button>
                </div>
                <p className="mt-1 break-all text-3xl font-medium text-ink">{b.accountNumber || "—"}</p>
                <Field label="Account Name:" value={b.name} />
                <Field label="Bank Name:" value={b.bank} />
                <Field label="Category" value={b.category} />
                <Field label="Narration:" value={b.narration} />
              </div>
            </div>
          </div>

          <ActivityPanel
            title="Transfer History"
            queryKey={["beneficiary-history", id]}
            fetcher={(params) => beneficiaryService.transactions(id, params)}
            rowAction="export"
            searchable={false}
          />
        </div>
      </div>

      {ruling && (
        <RuleModal
          destination={{ type: "beneficiary", id: b.id, name: b.name }}
          rule={b.rule}
          onClose={() => setRuling(false)}
        />
      )}
    </PageContainer>
  );
}