import { Check, Star } from "lucide-react";
import Modal from "../common/Modal";
import Button from "../common/Button";

function StepCard({ step, title, caption }) {
  return (
    <div className="rounded-2xl border border-line p-4 text-left">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-muted">
        <Star className="h-3 w-3 fill-slate-400 text-slate-400" /> Step {step}
      </span>
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-xs text-muted">{caption}</p>
    </div>
  );
}

export default function WelcomeStep({ firstName, onDashboard, onKyc }) {
  return (
    <Modal bare size="max-w-[606px]" title="Welcome to PaySplit">
      <div className="relative flex justify-center overflow-hidden px-5 pt-12">
        {/* Soft rays behind the check */}
        <div className="pointer-events-none absolute left-1/2 top-2 h-72 w-72 -translate-x-1/2 bg-[repeating-conic-gradient(from_0deg,rgba(15,23,42,0.07)_0deg_12deg,transparent_12deg_24deg)] [mask-image:radial-gradient(circle,#000_20%,transparent_70%)]" />
        <div className="relative flex h-[108px] w-[108px] items-center justify-center rounded-full bg-gradient-to-b from-ink to-brand-500 shadow-lg">
          <Check className="h-12 w-12 text-white" strokeWidth={3} />
        </div>
      </div>

      <div className="px-5 pt-8 text-center sm:px-8">
        <h2 className="text-xl font-semibold text-ink">
          Welcome to PaySplit{firstName ? `, ${firstName}` : ""}
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-muted">
          Your account and security credentials are confirmed. Let's personalise your profile
          and set up your salary partitions in under 3 minutes.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <StepCard step={1} title="Profile & Identity Verification" caption="Biometric liveness" />
          <StepCard step={2} title="Setup Checklist" caption="Income, vaults & rules" />
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-t border-line p-5 sm:grid-cols-2 sm:px-8">
        <Button variant="outline" onClick={onDashboard}>Go to Dashboard</Button>
        <Button onClick={onKyc}>Continue to KYC</Button>
      </div>
    </Modal>
  );
}