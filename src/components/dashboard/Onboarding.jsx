import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ClipboardCheck, X } from "lucide-react";

export function OnboardingBanner({ onOpen }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-brand-500/40 bg-brand-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-brand-500 shadow-sm">
          <ClipboardCheck className="h-6 w-6" />
        </span>
        <div>
          <p className="font-medium text-brand-500">Complete Onboarding</p>
          <p className="text-sm text-ink">
            Verify your account to unlock splitting and get a dedicated account number
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 text-sm text-white hover:bg-brand-600"
      >
        Complete Onboarding <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function Row({ title, caption, done, to }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
      <div>
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="text-xs text-muted">{caption}</p>
      </div>
      {done ? (
        <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-muted">
          <CheckCircle2 className="h-3.5 w-3.5 text-green-600" /> Done
        </span>
      ) : (
        <Link to={to} className="rounded-lg bg-brand-500 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-600">
          Start
        </Link>
      )}
    </div>
  );
}

export function OnboardingPopover({ onboarding, onClose }) {
  const { percent, kycDone, setupDone } = onboarding;
  const r = 26;
  const c = 2 * Math.PI * r;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 z-40" onMouseDown={onClose} />
      <div
        role="dialog"
        aria-label="Complete your account setup"
        className="fixed right-4 top-[72px] z-50 w-[min(92vw,360px)] rounded-2xl border border-line bg-white p-4 shadow-xl sm:right-9"
      >
        <div className="flex items-center justify-between text-xs text-muted">
          Complete Onboarding
          <button type="button" aria-label="Close" onClick={onClose} className="text-slate-500 hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold leading-tight text-ink">Complete your account setup</h3>
            <p className="mt-1 text-[11px] text-muted">
              Verify your account to upgrade to a Tier 2. Unlock splitting and get a dedicated account number
            </p>
          </div>
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
              <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-brand-50" />
              <circle
                cx="32"
                cy="32"
                r={r}
                fill="none"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${(c * percent) / 100} ${c}`}
                className="stroke-brand-500"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-ink">
              {percent}%
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <Row title="Signup Account" caption="Create your Paysplit account" done />
          <Row title="Complete KYC" caption="Verify using a government-issued ID" done={kycDone} to="/kyc" />
          <Row
            title="Setup Checklist"
            caption="Add salary source and set your first rule"
            done={setupDone}
            to="/dashboard/setup"
          />
        </div>
      </div>
    </>
  );
}