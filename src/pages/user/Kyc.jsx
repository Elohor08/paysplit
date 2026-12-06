import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import PageContainer from "../../components/common/PageContainer";
import KycSidebar from "../../components/kyc/KycSidebar";
import ProfileStep from "../../components/kyc/ProfileStep";
import IdentityStep from "../../components/kyc/IdentityStep";
import LivenessStep from "../../components/kyc/LivenessStep";
import ApprovedModal from "../../components/kyc/ApprovedModal";
import { kycService } from "../../services/kycService";
import { isKycApproved } from "../../utils/kycGate";

// Turn the server's `currentStep` into 0 / 1 / 2 (a step name or a 1-based number).
function resolveStep(status) {
  const cs = status?.currentStep;
  if (typeof cs === "number") return Math.min(Math.max(cs - 1, 0), 2);
  const s = String(cs ?? "").toLowerCase();
  if (s.includes("live") || s.includes("selfie") || s.includes("bio")) return 2;
  if (s.includes("ident")) return 1;
  return 0;
}

export default function Kyc() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(null);
  const [region, setRegion] = useState("nigeria");
  const [idLabel, setIdLabel] = useState("identity");
  const [approved, setApproved] = useState(false);

  const status = useQuery({ queryKey: ["kyc-status"], queryFn: kycService.getStatus, retry: false });

  // Open at the step the user reached, or straight to "approved" if KYC is done.
  useEffect(() => {
    if (step !== null) return;
    if (status.isSuccess) {
      if (isKycApproved(status.data) === true) {
        setStep(2);
        setApproved(true);
      } else {
        setStep(resolveStep(status.data));
      }
    } else if (status.isError) {
      setStep(0);
    }
  }, [status.isSuccess, status.isError, status.data, step]);

  if (step === null) {
    return (
      <PageContainer>
        <div className="flex justify-center py-32 text-brand-500">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="text-2xl text-ink">Complete KYC</h1>
      <p className="mt-2 text-sm text-muted">
        <Link to="/dashboard" className="text-brand-500 hover:underline">
          Dashboard
        </Link>{" "}
        <span className="mx-1">/</span> Onboarding
      </p>

      <div className="mt-6 rounded-[28px] border border-line bg-white p-3 sm:p-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_1.75fr]">
          <KycSidebar current={step} />

          <div className="rounded-3xl border border-line bg-slate-50 p-2">
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(s - 1, 0))}
                disabled={step === 0}
                className="flex items-center gap-1.5 text-ink disabled:text-slate-400"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <Link to="/dashboard" className="flex items-center gap-1 text-brand-500 hover:underline">
                Skip step <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex min-h-[560px] flex-col rounded-2xl border border-line bg-white p-6 sm:p-10 lg:min-h-[690px]">
              {step === 0 && (
                <ProfileStep
                  onDone={({ region }) => {
                    setRegion(region);
                    setStep(1);
                  }}
                />
              )}
              {step === 1 && (
                <IdentityStep
                  defaultRegion={region}
                  onVerified={({ label }) => {
                    setIdLabel(label);
                    setStep(2);
                  }}
                />
              )}
              {step === 2 && !approved && (
                <LivenessStep
                  onApproved={() => {
                    queryClient.invalidateQueries({ queryKey: ["kyc-status"] });
                    setApproved(true);
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {approved && <ApprovedModal idLabel={idLabel} onContinue={() => navigate("/dashboard/setup")} />}
    </PageContainer>
  );
}