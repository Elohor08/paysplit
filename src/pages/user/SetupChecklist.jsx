import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import Modal from "../../components/common/Modal";
import SetupStepper from "../../components/setup/SetupStepper";
import IncomeStep from "../../components/setup/IncomeStep";
import WalletStep from "../../components/setup/WalletStep";
import BeneficiaryStep from "../../components/setup/BeneficiaryStep";
import RuleStep from "../../components/setup/RuleStep";
import { setupService } from "../../services/setupService";

// Open at the first step that isn't marked complete.
function resolveStartStep(progress) {
  const raw = progress?.setupChecklist;
  const list = Array.isArray(raw) ? raw : raw?.steps ?? [];
  const idx = list.findIndex((s) => !(s.completed ?? s.done ?? s.isComplete ?? s.status === "completed"));
  return idx === -1 ? 0 : Math.min(idx, 3);
}

export default function SetupChecklist() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(null);

  const progress = useQuery({ queryKey: ["setup-progress"], queryFn: setupService.getProgress, retry: false });

  useEffect(() => {
    if (step !== null) return;
    if (progress.isSuccess) setStep(resolveStartStep(progress.data));
    else if (progress.isError) setStep(0);
  }, [progress.isSuccess, progress.isError, progress.data, step]);

  const next = () => setStep((s) => Math.min(s + 1, 3));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const finish = () => {
    queryClient.invalidateQueries();
    navigate("/dashboard");
  };

  return (
    <Modal bare size="max-w-[640px]" title="Configure your Salary Partitions">
      <div className="bg-gradient-to-b from-slate-100 to-white px-6 pb-4 pt-7 text-center">
        <h2 className="text-lg font-semibold text-ink">Configure your Salary Partitions</h2>
        <p className="mt-1 text-xs text-muted">Complete 4 steps to activate automated payroll distribution.</p>
        <SetupStepper current={step ?? 0} />
      </div>

      <div className="px-6 pb-6 pt-2">
        {step === null && (
          <div className="flex justify-center py-16 text-brand-500">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        )}
        {step === 0 && <IncomeStep onNext={next} onSkip={next} />}
        {step === 1 && <WalletStep onNext={next} onBack={back} />}
        {step === 2 && <BeneficiaryStep onNext={next} onBack={back} />}
        {step === 3 && <RuleStep onDone={finish} />}
      </div>
    </Modal>
  );
}