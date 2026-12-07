import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import Section from "../../components/profile/Section";
import SignOutModal from "../../components/navigation/SignOutModal";
import AdminPersonalDetails from "../../components/admin/AdminPersonalDetails";
import AdminSecurityCard from "../../components/admin/AdminSecurityCard";
import { fmtDate } from "../../utils/adminData";
import { adminService } from "../../services/adminService";
import { clearSession, getUser } from "../../utils/authStorage";

export default function AdminSettings() {
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  // GET /admin/me, falling back to the session saved at login while it loads.
  const meQ = useQuery({ queryKey: ["admin", "me"], queryFn: adminService.me });
  const me = { ...(getUser("admin") ?? {}), ...(meQ.data ?? {}) };
  const profile = {
    firstName: me.firstName ?? "",
    lastName: me.lastName ?? "",
    email: me.email ?? "",
    phone: me.phoneNumber ?? "",
    role: me.roleLabel ?? me.role ?? "Admin",
    accountId: me.email ?? null,
    createdAt: me.createdAt ? fmtDate(me.createdAt) : null,
    passwordUpdatedAt: me.passwordUpdatedAt ?? null,
    image: me.profileImageUrl ?? null,
  };
  const fullName = me.fullName || [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Admin";

  // The API has no admin logout endpoint; the token simply expires. Clear it locally.
  const confirmSignOut = () => {
    clearSession("admin");
    toast.success("Signed out");
    navigate("/admin/login", { replace: true });
  };

  return (
    <PageContainer>
      <h1 className="text-2xl text-ink">Setting</h1>
      <Breadcrumb items={[{ label: "Dashboard", to: "/admin/dashboard" }, { label: "Setting" }]} />

      <div className="mt-6 grid gap-4 rounded-[28px] border border-line bg-white p-3 sm:p-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="self-start rounded-3xl bg-gradient-to-b from-brand-50 to-white p-5">
          <div className="flex items-center gap-4">
            {profile.image ? (
              <img src={profile.image} alt="" className="h-[76px] w-[76px] shrink-0 rounded-full object-cover ring-2 ring-white" />
            ) : (
              <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full bg-brand-50 text-2xl font-medium text-brand-600 ring-2 ring-white">
                {fullName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-2xl text-ink">{fullName}</h2>
              <p className="text-sm text-muted">{profile.role}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Account ID:</dt>
              <dd className="truncate font-medium text-ink">{profile.accountId ?? "—"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Created:</dt>
              <dd className="font-medium text-ink">{profile.createdAt ?? "—"}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => setSigningOut(true)}
            className="mt-5 flex h-[60px] w-full items-center justify-center rounded-xl border border-brand-500 bg-white text-brand-500 hover:bg-brand-50"
          >
            Sign Out
          </button>
        </section>

        <div className="rounded-3xl bg-slate-50 p-2">
          <Section title="Personal details">
            <AdminPersonalDetails profile={profile} />
          </Section>
          <Section title="Security">
            <AdminSecurityCard passwordUpdatedAt={profile.passwordUpdatedAt} />
          </Section>
        </div>
      </div>

      {signingOut && <SignOutModal onCancel={() => setSigningOut(false)} onConfirm={confirmSignOut} />}
    </PageContainer>
  );
}
