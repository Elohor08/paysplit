import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye } from "lucide-react";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import SearchBox from "../../components/common/SearchBox";
import PillTabs from "../../components/common/PillTabs";
import Button from "../../components/common/Button";
import Modal from "../../components/common/Modal";
import Pagination from "../../components/transactions/Pagination";
import AdminStatCard from "../../components/admin/AdminStatCard";
import { naira } from "../../utils/adminData";
import { getAllUsers, getEmployeePay, getUserStats, payUser } from "../../services/adminLocal";
import { useStorageVersion } from "../../hooks/useStorageVersion";
import getErrorMessage from "../../utils/getErrorMessage";

const PAGE_SIZE = 5;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "verified", label: "Verified" },
  { key: "unverified", label: "Unverified" },
];

const KYC_VIEW = {
  verified: { label: "Verified", color: "text-green-600", note: "BVN + Biometrics ID" },
  pending: { label: "Pending", color: "text-amber-600", note: "ID under review" },
  unverified: { label: "Unverified", color: "text-red-600", note: "Not started" },
};

const th = "px-4 py-3 text-left text-xs font-normal text-muted whitespace-nowrap";
const td = "px-4 py-4 text-sm text-ink align-middle";

export default function ManageUsers() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState(null);
  const [tick, setTick] = useState(0);
  const version = useStorageVersion(); // refreshes when a user acts in another tab

  const USERS = useMemo(() => getAllUsers(), [version, tick]);
  const stats = useMemo(() => getUserStats(), [version, tick]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return USERS.filter((u) => {
      if (filter === "verified" && u.kyc !== "verified") return false;
      if (filter === "unverified" && u.kyc === "verified") return false;
      return !q || [u.name, u.email, u.country].some((f) => String(f).toLowerCase().includes(q));
    });
  }, [USERS, query, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const changeQuery = (v) => {
    setQuery(v);
    setPage(1);
  };
  const changeFilter = (v) => {
    setFilter(v);
    setPage(1);
  };

  const confirmPay = () => {
    try {
      payUser(paying.id);
      toast.success(`Salary paid to ${paying.name}`);
      setTick((t) => t + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setPaying(null);
  };

  return (
    <PageContainer>
      <h1 className="text-3xl font-medium text-ink sm:text-4xl">Users</h1>
      <Breadcrumb items={[{ label: "Dashboard", to: "/admin/dashboard" }, { label: "Manage Users" }]} />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AdminStatCard title="Total Users" to="/admin/users" value={stats.total} left="Enrolled Employees" />
        <AdminStatCard
          title="Verified Users"
          to="/admin/users"
          value={stats.verified}
          left={`${stats.rate}% verification rate`}
        />
        <AdminStatCard
          title="Pending Verification"
          to="/admin/users"
          value={stats.pending}
          left="Pending compliance ID review"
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
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-sm text-muted">
                      No employees found
                    </td>
                  </tr>
                )}
                {rows.map((u) => {
                  const pay = getEmployeePay(u.id);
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
                        <p className="text-xs text-muted">{kyc.note}</p>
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
                          {u.kyc !== "verified" ? (
                            <span className="text-xs text-muted">Awaiting KYC</span>
                          ) : pay.paid ? (
                            <span className="text-green-600">Paid</span>
                          ) : !pay.canPay ? (
                            <span className="text-xs text-muted">Salary not set</span>
                          ) : (
                            <Button className="!h-9 !w-auto px-4" onClick={() => setPaying(u)}>
                              Pay salary
                            </Button>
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
              Showing {rows.length} of {filtered.length} employees
            </span>
            <Pagination page={current} totalPages={totalPages} onChange={setPage} />
          </div>
        </section>
      </div>

      {paying && (
        <Modal
          title="Pay salary"
          subtitle={`Send ${naira(getEmployeePay(paying.id).salary)} to ${paying.name}?`}
          onClose={() => setPaying(null)}
        >
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => setPaying(null)}>
              Cancel
            </Button>
            <Button onClick={confirmPay}>Pay salary</Button>
          </div>
        </Modal>
      )}
    </PageContainer>
  );
}
