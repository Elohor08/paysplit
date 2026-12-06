import { Briefcase, FileText, Share2, Wallet } from "lucide-react";
import { tryKycSkip } from "../../utils/kycGate";

const STEPS = [
  { label: "Income", caption: "Salary Info", Icon: Briefcase },
  { label: "Wallets", caption: "Savings Pocket", Icon: Wallet },
  { label: "Recipients", caption: "Beneficiary", Icon: FileText },
  { label: "Rules", caption: "Split Strategy", Icon: Share2 },
];

export default function SetupStepper({ current }) {
  return (
    <ol className="mx-auto mt-5 flex max-w-[520px] items-start">
      {STEPS.map(({ label, caption, Icon }, i) => {
        const reached = i <= current;
        return (
          <li key={label} className="flex flex-1 items-start last:flex-none">
            <div className="flex w-[84px] flex-col items-center">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                  reached
                    ? "border-brand-500/30 bg-brand-50 text-brand-500"
                    : "border-line bg-white text-slate-400"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="mt-1.5 text-xs font-medium text-ink">{label}</span>
              <span className="text-[10px] text-muted">{caption}</span>
            </div>
            {i < STEPS.length - 1 && (
              <span
                className={`mt-5 h-px flex-1 ${i < current ? "bg-brand-500" : "bg-line"}`}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}