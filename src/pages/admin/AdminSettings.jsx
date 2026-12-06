import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import Section from "../../components/profile/Section";
import SignOutModal from "../../components/navigation/SignOutModal";
import AdminPersonalDetails from "../../components/admin/AdminPersonalDetails";
import AdminSecurityCard from "../../components/admin/AdminSecurityCard";
import { ADMIN } from "../../utils/adminData";
import { clearSession, getUser } from "../../utils/authStorage";

export default function AdminSettings() {
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  // TODO(API): replace with the admin profile query. Falls back to the saved session, then mock data.
  const saved = getUser("admin") ?? {};
  const profile = {
    firstName: saved.firstName ?? ADMIN.firstName ?? "",
    lastName: saved.lastName ?? ADMIN.lastName ?? "",
    email: saved.email ?? ADMIN.email ?? "",
    phone: saved.phoneNumber ?? ADMIN.phone ?? "",
    role: saved.role ?? ADMIN.role ?? "Super Admin",
    accountId: saved.accountId ?? ADMIN.accountId ?? saved.email ?? ADMIN.email ?? null,
    createdAt: saved.createdAt ?? ADMIN.createdAt ?? null,
    passwordUpdatedAt: saved.passwordUpdatedAt ?? ADMIN.passwordUpdatedAt ?? null,
    image: saved.profileImageUrl ?? ADMIN.image ?? null,
  };
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Admin";

  const confirmSignOut = () => {
    // TODO(API): call the admin logout endpoint here if one exists, before clearing.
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
