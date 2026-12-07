import { Link, NavLink, Outlet } from "react-router-dom";
import { Bell, Search } from "lucide-react";

import Logo from "../components/common/Logo";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { getUser } from "../utils/authStorage";

const links = [
  { to: "/admin/dashboard", label: "Overview" },
  { to: "/admin/users", label: "Manage Users" },
  { to: "/admin/settings", label: "Settings" },
];

const iconBtn =
  "flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink hover:bg-slate-50";

const navClass = ({ isActive }) =>
  `flex items-center border-b-2 px-3 text-sm whitespace-nowrap transition-colors ${
    isActive ? "border-brand-500 font-medium text-ink" : "border-transparent text-slate-600 hover:text-ink"
  }`;

export default function AdminLayout() {
  // Shares the ["admin", "me"] cache with Settings, so a profile edit updates the header too.
  const meQ = useQuery({ queryKey: ["admin", "me"], queryFn: adminService.me });
  const firstName = meQ.data?.firstName || getUser("admin")?.firstName || "Admin";

  return (
    <div className="min-h-svh bg-slate-50/70 font-sans text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="relative mx-auto flex h-[62px] max-w-[1440px] items-center justify-between px-4 sm:px-9">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <Logo variant="brand" className="h-[26px] w-[26px]" />
            <span className="text-[15px] font-medium">Paysplit</span>
          </Link>

          <nav className="absolute inset-y-0 left-1/2 hidden -translate-x-1/2 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={navClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" aria-label="Search" className={iconBtn}>
              <Search className="h-[18px] w-[18px]" />
            </button>
            <button type="button" aria-label="Notifications" className={iconBtn}>
              <Bell className="h-[18px] w-[18px]" />
            </button>
            <Link
              to="/admin/settings"
              className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white pl-1.5 pr-3 text-sm hover:bg-slate-50"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-medium text-brand-600">
                {firstName.charAt(0).toUpperCase()}
              </span>
              {firstName}
            </Link>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="flex h-11 overflow-x-auto border-t border-line px-2 md:hidden">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={navClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
