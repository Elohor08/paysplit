import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import SearchBox from "../../components/common/SearchBox";
import PillTabs from "../../components/common/PillTabs";
import Button from "../../components/common/Button";
import Pagination from "../../components/transactions/Pagination";
import AdminStatCard from "../../components/admin/AdminStatCard";
import { UNAVAILABLE, naira, toUserRow } from "../../utils/adminData";
import { adminService } from "../../services/adminService";
import useDebounce from "../../hooks/useDebounce";
import getErrorMessage from "../../utils/getErrorMessage";

const PAGE_SIZE = 5;

// Same keys as the API's `verification` filter.
const FILTERS = [
  { key: "all", label: "All" },
  { key: "verified", label: "Verified" },
  { key: "unverified", label: "Unverified" },
];

const KYC_VIEW = {
  verified: { label: "Verified", color: "text-green-600" },
  pending: { label: "Pending", color: "text-amber-600" },
  unverified: { label: "Unverified", color: "text-red-600" },
};

const th = "px-4 py-3 text-left text-xs font-normal text-muted whitespace-nowrap";
const td = "px-4 py-4 text-sm text-ink align-middle";

function MessageRow({ children }) {
  return (
    <tr>
      <td colSpan={9} className="px-4 py-10 text-center text-sm text-muted">
        {children}
      </td>
    </tr>
  );
}

export default function ManageUsers() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const search = useDebounce(query.trim());

  const overview = useQuery({ queryKey: ["admin", "overview"], queryFn: adminService.overview });
  const params = { page, limit: PAGE_SIZE, search: search || undefined, verification: filter };
  const usersQ = useQuery({
    queryKey: ["admin", "users", params],
    queryFn: () => adminService.users(params),
    placeholderData: keepPreviousData,
  });

  const o = overview.data;
  const stat = (v) => (overview.isPending ? "…" : overview.isError ? "—" : v);
  const rows = (usersQ.data?.items ?? []).map(toUserRow);
  const total = usersQ.data?.pagination?.total ?? rows.length;
  const totalPages = Math.max(1, usersQ.data?.pagination?.pages ?? 1);

  const changeQuery = (v) => {
    setQuery(v);
    setPage(1);
  };
  const changeFilter = (v) => {
    setFilter(v);
    setPage(1);
  };

  return (
    <PageContainer>
      <h1 className="text-3xl font-medium text-ink sm:text-4xl">Users</h1>
      <Breadcrumb items={[{ label: "Dashboard", to: "/admin/dashboard" }, { label: "Manage Users" }]} />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AdminStatCard title="Total Users" to="/admin/users" value={stat(o?.totalUsers)} left="Enrolled Employees" />
        <AdminStatCard
          title="Verified Users"
          to="/admin/users"
          value={stat(o?.verifiedUsers)}
          left={`${o?.verificationRate ?? 0}% verification rate`}
        />
        <AdminStatCard
          title="Unverified Users"
          to="/admin/users"
          value={stat(o?.unverifiedUsers)}
          left="Haven't completed KYC"
        />
      </div>

      <div className="mt-8 rounded-[32px] border border-line p-4 sm:p-6">
        <section className="rounded-2xl bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
            <h2 className="text-lg text-ink">All Employee</h2>
            <div className="flex flex-wrap items-center gap-3">
              <SearchBox value={query} onChange={changeQuery} />
              <PillTabs tabs={FILTERS} value={filter} onChange={changeFilter} />
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[1080px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Employee</th>
                  <th className={th}>Country</th>
                  <th className={th}>Date Joined</th>
                  <th className={th}>KYC Verification</th>
                  <th className={th}>Salary Account</th>
                  <th className={th}>Total Amount paid</th>
                  <th className={th}>Pay date</th>
                  <th className={th}>Salary Amount</th>
                  <th className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {usersQ.isPending && <MessageRow>Loading employees…</MessageRow>}
                {usersQ.isError && (
                  <MessageRow>
                    <span className="text-red-600">{getErrorMessage(usersQ.error)}</span>
                  </MessageRow>
                )}
                {usersQ.isSuccess && rows.length === 0 && <MessageRow>No employees found</MessageRow>}
                {rows.map((u) => {
                  const { pay } = u;
                  const kyc = KYC_VIEW[u.kyc];
                  return (
                    <tr key={u.id} className="border-b border-line last:border-0">
                      <td className={td}>
                        <p className="font-medium">{u.name}</p>
                        <p className="max-w-[160px] truncate text-xs text-muted">{u.email}</p>
                      </td>
                      <td className={td}>{u.country}</td>
                      <td className={`${td} whitespace-nowrap`}>{u.joined}</td>
                      <td className={td}>
                        <p className={kyc.color}>{kyc.label}</p>
                        <p className="text-xs text-muted">{u.kycNote}</p>
                      </td>
                      <td className={td}>
                        {pay.account ? (
                          <>
                            <p>{pay.bank}</p>
                            <p className="text-xs text-muted">
                              {pay.account} {pay.currency}
                            </p>
                          </>
                        ) : (
                          <span className="text-muted">Not issued</span>
                        )}
                      </td>
                      <td className={`${td} whitespace-nowrap`}>{naira(pay.totalPaid)}</td>
                      <td className={td}>{pay.payDay}</td>
                      <td className={`${td} whitespace-nowrap`}>{naira(pay.salary)}</td>
                      <td className={td}>
                        <div className="flex items-center justify-end gap-3">
                          {pay.paidThisMonth ? (
                            <span className="text-green-600">Paid</span>
                          ) : pay.eligible ? (
                            <Button className="!h-9 !w-auto px-4" onClick={() => toast.info(UNAVAILABLE.paySalary)}>
                              Pay salary
                            </Button>
                          ) : (
                            <span className="max-w-[140px] text-right text-xs text-muted">{pay.reason}</span>
                          )}
                          <Link to={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} className="text-ink">
                            <Eye className="h-5 w-5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 text-sm text-muted">
            <span>
              Showing {rows.length} of {total} employees
            </span>
            <Pagination page={Math.min(page, totalPages)} totalPages={totalPages} onChange={setPage} />
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
