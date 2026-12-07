import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";

import Logo from "../components/common/Logo";
import NotificationBell from "../components/navigation/NotificationBell";
import ProfileMenu from "../components/navigation/ProfileMenu";
import SignOutModal from "../components/navigation/SignOutModal";
import { authService } from "../services/authService";
import { kycService } from "../services/kycService";
import { salaryAccountService } from "../services/salaryAccountService";
import { clearSession, getUser, updateUser } from "../utils/authStorage";
import { normalizeAccount } from "../utils/dashboardData";
import { isKycApproved } from "../utils/kycGate";
import { isDemo } from "../utils/localStore";

const links = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/transactions", label: "Transactions" },
  { to: "/destination", label: "Destination" },
  { to: "/split-rules", label: "Split Rules" },
];

const iconBtn =
  "flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink hover:bg-slate-50";

export default function UserLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const modeRef = useRef(isDemo());

  // GET /auth/me keeps the saved user (name shown in the header) in step with the server.
  const meQ = useQuery({ queryKey: ["auth-me"], queryFn: authService.me, staleTime: 5 * 60_000 });
  const me = meQ.data?.user ?? meQ.data;
  useEffect(() => {
    if (!me?.email) return;
    // Never touch `id`: the local fallback keys each user's data by it.
    const { email, firstName, lastName, profileImageUrl } = me;
    updateUser("user", { email, firstName, lastName, profileImageUrl });
  }, [me]);

  const user = me?.email ? { ...getUser("user"), firstName: me.firstName, lastName: me.lastName } : getUser("user");
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Account";

  const accountQ = useQuery({ queryKey: ["salary-account"], queryFn: salaryAccountService.get });
  const kycQ = useQuery({ queryKey: ["kyc-status"], queryFn: kycService.getStatus });

  const account = normalizeAccount(accountQ.data);
  const tier = isKycApproved(kycQ.data) === true ? "Tier 2" : "Tier 1";

  // If the data source changes (API <-> local storage), refetch everything else from the new one.
  useEffect(() => {
    if (!kycQ.data) return;
    const current = isDemo();
    if (current !== modeRef.current) {
      modeRef.current = current;
      queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "kyc-status" });
    }
  }, [kycQ.data, queryClient]);

  // Always sign out locally, even if the server call fails (e.g. expired token).
  const logout = useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      clearSession("user");
      queryClient.clear();
      navigate("/", { replace: true });
    },
  });

  return (
    <div className="min-h-svh bg-slate-50/70 font-sans text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="relative mx-auto flex h-[62px] max-w-[1440px] items-center justify-between px-4 sm:px-9">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <Logo variant="brand" className="h-[26px] w-[26px]" />
            <span className="text-[15px] font-medium">Paysplit</span>
          </Link>

          <nav className="absolute inset-y-0 left-1/2 hidden -translate-x-1/2 md:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `flex items-center border-b-2 px-3 text-sm transition-colors ${
                    isActive
                      ? "border-brand-500 font-medium text-ink"
                      : "border-transparent text-slate-600 hover:text-ink"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" aria-label="Search" className={iconBtn}>
              <Search className="h-[18px] w-[18px]" />
            </button>
            <NotificationBell />
            <ProfileMenu
              name={fullName}
              tier={tier}
              account={{ ...account, name: account.name ?? fullName }}
              onLogout={() => setConfirmOpen(true)}
            />
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      {confirmOpen && (
        <SignOutModal
          loading={logout.isPending}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => logout.mutate()}
        />
      )}
    </div>
  );
}