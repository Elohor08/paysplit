import { useState } from "react";
import ChangePasswordModal from "./ChangePasswordModal";
import { formatPasswordDate } from "../../utils/profileData";

export default function SecurityCard({ passwordUpdatedAt }) {
  const [open, setOpen] = useState(false);
  const updated = passwordUpdatedAt ? formatPasswordDate(passwordUpdatedAt) : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4">
      <div>
        <p className="text-base text-ink">Password</p>
        {updated && <p className="mt-0.5 text-sm text-muted">Last updated {updated}</p>}
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-11 rounded-xl border border-brand-500 px-5 text-sm text-brand-500 hover:bg-brand-50"
      >
        Change password
      </button>
      {open && <ChangePasswordModal onClose={() => setOpen(false)} />}
    </div>
  );
}