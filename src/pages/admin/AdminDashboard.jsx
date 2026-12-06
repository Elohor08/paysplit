import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronRight, Eye, Upload } from "lucide-react";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import SearchBox from "../../components/common/SearchBox";
import AdminStatCard from "../../components/admin/AdminStatCard";
import { ADMIN, naira } from "../../utils/adminData";
import { getAllUsers, getPayments, getSalaryPaid, getUserStats } from "../../services/adminLocal";
import { useStorageVersion } from "../../hooks/useStorageVersion";
import { getUser } from "../../utils/authStorage";

const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

function todayParts() {
  const d = new Date();
  const h = d.getHours();
  return {
    greeting: h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening",
    weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
    rest: `${d.toLocaleDateString("en-US", { month: "long" })} ${ordinal(d.getDate())}, ${d.getFullYear()}`,
  };
}

const th = "px-4 py-3 text-left text-xs font-normal text-muted";
const td = "px-4 py-4 text-sm text-ink";
const checkbox = "h-4 w-4 rounded border-line";

function Panel({ title, query, onQuery, children, footer }) {
  return (
    <section className="rounded-2xl bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-3 px-1 pb-4">
        <h2 className="text-lg text-ink">{title}</h2>
        <SearchBox value={query} onChange={onQuery} />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">{children}</div>
      <div className="mt-4 flex items-center justify-between px-1 text-sm text-muted">{footer}</div>
    </section>
  );
}

function Pill({ children }) {
  return <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs text-green-600">{children}</span>;
}

export default function AdminDashboard() {
  const [userQ, setUserQ] = useState("");
  const [payQ, setPayQ] = useState("");
  const version = useStorageVersion(); // refreshes when a user acts in another tab

  const { greeting, weekday, rest } = todayParts();
  const adminName = getUser("admin")?.firstName ?? ADMIN.firstName;

  const USERS = useMemo(() => getAllUsers(), [version]);
  const PAYMENTS = useMemo(() => getPayments(), [version]);
  const SALARY_PAID = useMemo(() => getSalaryPaid(), [version]);
  const stats = useMemo(() => getUserStats(), [version]);
  const byId = useMemo(() => Object.fromEntries(USERS.map((u) => [u.id, u])), [USERS]);

  const match = (q, ...fields) => fields.some((f) => String(f).toLowerCase().includes(q.trim().toLowerCase()));

  const users = USERS.filter((u) => match(userQ, u.name, u.email)).slice(0, 5);
  const payments = PAYMENTS.filter((p) => {
    const u = byId[p.userId];
    return u && match(payQ, u.name, u.email, p.payId);
  }).slice(0, 5);

  return (
    <PageContainer>
      <h1 className="text-3xl font-medium text-ink sm:text-4xl">
        {greeting}, {adminName}!
      </h1>
      <p className="mt-3 text-base text-muted">
        <span className="font-medium text-ink">{weekday},</span> {rest}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard
          title="Total Users"
          to="/admin/users"
          value={stats.total}
          left="Enrolled Employees"
          right={
            <Link to="/admin/users" className="text-brand-500 underline">
              Browse/view all
            </Link>
          }
        />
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
        <AdminStatCard
          title="Total Salary Paid"
          to="/admin/users"
          value={naira(SALARY_PAID.total)}
          left={`disbursed to ${SALARY_PAID.employees} employees`}
        />
      </div>

      <div className="mt-8 rounded-[32px] border border-line p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Recent Users"
            query={userQ}
            onQuery={setUserQ}
            footer={
              <>
                <span>
                  Showing {users.length} of {USERS.length} activity entries
                </span>
                <Link to="/admin/users" className="flex items-center gap-1 text-brand-500">
                  View Full List <ChevronRight className="h-4 w-4" />
                </Link>
              </>
            }
          >
            <table className="w-full min-w-[520px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={`${th} w-10`}>
                    <input type="checkbox" aria-label="Select all users" className={checkbox} />
                  </th>
                  <th className={th}>Employee</th>
                  <th className={th}>Joined</th>
                  <th className={th}>Verification</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                      No users found
                    </td>
                  </tr>
                )}
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-line last:border-0">
                    <td className={td}>
                      <input type="checkbox" aria-label={`Select ${u.name}`} className={checkbox} />
                    </td>
                    <td className={td}>
                      <p className="font-medium">{u.name}</p>
                      <p className="text-xs text-muted">{u.email}</p>
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{u.joined}</td>
                    <td className={`${td} capitalize`}>{u.kyc}</td>
                    <td className={td}>
                      <Pill>{u.status}</Pill>
                    </td>
                    <td className={`${td} text-right`}>
                      <Link to={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} className="inline-flex text-ink">
                        <Eye className="h-5 w-5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel
            title="Recent Salary payment"
            query={payQ}
            onQuery={setPayQ}
            footer={
              <>
                <span>
                  Showing {payments.length} of {PAYMENTS.length} activity entries
                </span>
                <button
                  type="button"
                  onClick={() => toast.info("Full ledger page is coming soon")}
                  className="flex items-center gap-1 text-brand-500"
                >
                  View Full Ledger <ChevronRight className="h-4 w-4" />
                </button>
              </>
            }
          >
            <table className="w-full min-w-[520px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Employee</th>
                  <th className={th}>Pay ID</th>
                  <th className={th}>Status</th>
                  <th className={th}>Amount</th>
                  <th className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted">
                      No payments found
                    </td>
                  </tr>
                )}
                {payments.map((p) => {
                  const u = byId[p.userId];
                  return (
                    <tr key={p.id} className="border-b border-line last:border-0">
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="font-medium">{u.name}</p>
                            <p className="text-xs text-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`${td} whitespace-nowrap`}>{p.payId}</td>
                      <td className={td}>
                        <Pill>{p.status}</Pill>
                      </td>
                      <td className={`${td} whitespace-nowrap font-medium text-brand-500`}>-{naira(p.amount)}</td>
                      <td className={`${td} text-right`}>
                        <button
                          type="button"
                          aria-label={`Download receipt for ${p.payId}`}
                          onClick={() => toast.info("Receipt download is coming soon")}
                          className="inline-flex text-ink"
                        >
                          <Upload className="h-5 w-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
        </div>
      </div>
    </PageContainer>
  );
}
