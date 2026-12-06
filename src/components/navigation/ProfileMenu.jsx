import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, X } from "lucide-react";
import { toast } from "sonner";
import Button from "../common/Button";

export default function ProfileMenu({ name, tier, account, onLogout }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(account.number);
      toast.success("Account number copied");
    } catch {
      toast.error("Couldn't copy. Select the number and copy it manually.");
    }
  };

  const initial = name.charAt(0).toUpperCase();
  const Field = ({ label, value }) => (
    <div className="mt-3">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="text-sm font-medium text-ink">{value || "—"}</p>
    </div>
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white pl-1.5 pr-3 text-sm hover:bg-slate-50"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-medium text-brand-600">
          {initial}
        </span>
        {name.split(" ")[0]}
      </button>

      {open && (
        <div className="absolute right-0 top-[52px] z-40 w-[min(92vw,350px)] rounded-2xl border border-line bg-white p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 font-medium text-brand-600">
                {initial}
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{name}</p>
                <p className="text-[11px] text-muted">{tier}</p>
              </div>
            </div>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="text-slate-500 hover:text-ink">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 border-t border-line pt-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] text-muted">Account Number</p>
                <p className="text-xl font-semibold text-ink">{account.number ?? "—"}</p>
              </div>
              {account.number && (
                <button type="button" aria-label="Copy account number" onClick={copy} className="text-green-600">
                  <Copy className="h-4 w-4" />
                </button>
              )}
            </div>
            <Field label="Account Name" value={account.name} />
            <Field label="Bank Name" value={account.bank} />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
            >
              Log Out
            </Button>
            <Button
              onClick={() => {
                setOpen(false);
                navigate("/profile");
              }}
            >
              View Profile
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}