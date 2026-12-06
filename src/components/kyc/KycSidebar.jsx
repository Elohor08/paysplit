import { Check, Contact } from "lucide-react";

const STEPS = ["Profile Basics", "Identity Verification", "Biometrics Liveness"];

export default function KycSidebar({ current }) {
  return (
    <aside className="flex flex-col items-center rounded-3xl bg-gradient-to-b from-brand-50 to-white px-6 py-10 text-center">
      {/* Placeholder. Swap in the real 3D ID-card illustration from Figma. */}
      <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white/70 text-slate-500 shadow-sm">
        <Contact className="h-12 w-12" />
      </div>

      <ol className="mt-12 space-y-5">
        {STEPS.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label} className="flex flex-col items-center gap-2">
              <span
                className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border ${
                  done
                    ? "border-ink bg-ink text-white"
                    : active
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-slate-300 text-slate-300"
                }`}
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              <span className={`text-lg ${active ? "text-brand-500" : "text-slate-500"}`}>{label}</span>
            </li>
          );
        })}
      </ol>

      <p className="mt-12 max-w-[300px] text-sm text-ink">
        We'll use this number for verification and messages about your account.
      </p>
    </aside>
  );
}