import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronRight, Eye } from "lucide-react";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import SearchBox from "../../components/common/SearchBox";
import AdminStatCard from "../../components/admin/AdminStatCard";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/transactions/StatusBadge";
import { fromKobo, naira, toPaymentRow, toTransactionDetail, toUserRow } from "../../utils/adminData";
import { adminService } from "../../services/adminService";
import useDebounce from "../../hooks/useDebounce";
import { getUser } from "../../utils/authStorage";
import getErrorMessage from "../../utils/getErrorMessage";

const RECENT = 5;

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

function MessageRow({ cols, children }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-8 text-center text-sm text-muted">
        {children}
      </td>
    </tr>
  );
}

// Loading / error / empty row for a table body.
function tableState(query, cols, empty) {
  if (query.isPending) return <MessageRow cols={cols}>Loading…</MessageRow>;
  if (query.isError) return <MessageRow cols={cols}><span className="text-red-600">{getErrorMessage(query.error)}</span></MessageRow>;
  if (query.data.items.length === 0) return <MessageRow cols={cols}>{empty}</MessageRow>;
  return null;
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink break-all">{value}</span>
    </div>
  );
}

// GET /admin/salary-payments/{reference}
function PaymentDetail({ reference, onClose }) {
  const q = useQuery({
    queryKey: ["admin", "salary-payment", reference],
    queryFn: () => adminService.salaryPayment(reference),
  });
  const p = q.data ? toTransactionDetail(q.data) : null;

  return (
    <Modal title="Salary payment" onClose={onClose}>
      {q.isLoading && <p className="py-8 text-center text-sm text-muted">Loading…</p>}
      {q.isError && <p className="py-8 text-center text-sm text-red-600">{getErrorMessage(q.error)}</p>}
      {p && (
        <>
          <div className="rounded-xl border border-line p-4 text-center">
            <p className="text-xs text-muted">Amount paid</p>
            <p className="mt-1 text-3xl font-semibold text-ink">{naira(p.amount)}</p>
            <div className="mt-2">
              <StatusBadge status={p.status} />
            </div>
          </div>
          <div className="mt-3 divide-y divide-line rounded-xl border border-line px-4">
            {p.employee && <DetailRow label="Employee" value={`${p.employee.name} (${p.employee.email})`} />}
            <DetailRow label="From" value={p.title} />
            {p.narration && <DetailRow label="Narration" value={p.narration} />}
            {p.fee > 0 && <DetailRow label="Fee" value={naira(p.fee)} />}
            <DetailRow label="Paid" value={p.completed ?? p.created} />
            <DetailRow label="Reference" value={p.reference} />
            {p.providerReference && <DetailRow label="Provider reference" value={p.providerReference} />}
          </div>
        </>
      )}
    </Modal>
  );
}

export default function AdminDashboard() {
  const [userQ, setUserQ] = useState("");
  const [payQ, setPayQ] = useState("");
  const [viewing, setViewing] = useState(null);
  const userSearch = useDebounce(userQ.trim());
  const paySearch = useDebounce(payQ.trim());

  const { greeting, weekday, rest } = todayParts();
  const adminName = getUser("admin")?.firstName ?? "Admin";

  const overview = useQuery({ queryKey: ["admin", "overview"], queryFn: adminService.overview });
  const usersQ = useQuery({
    queryKey: ["admin", "users", { limit: RECENT, search: userSearch }],
    queryFn: () => adminService.users({ limit: RECENT, search: userSearch || undefined }),
    placeholderData: keepPreviousData,
  });
  const paymentsQ = useQuery({
    queryKey: ["admin", "salary-payments", { limit: RECENT, search: paySearch }],
    queryFn: () => adminService.salaryPayments({ limit: RECENT, search: paySearch || undefined }),
    placeholderData: keepPreviousData,
  });

  const o = overview.data;
  const stat = (v) => (overview.isPending ? "…" : overview.isError ? "—" : v);
  const users = (usersQ.data?.items ?? []).map(toUserRow);
  const payments = (paymentsQ.data?.items ?? []).map(toPaymentRow);
  const usersTotal = usersQ.data?.pagination?.total ?? users.length;
  const paymentsTotal = paymentsQ.data?.pagination?.total ?? payments.length;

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
          value={stat(o?.totalUsers)}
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
          value={stat(o?.verifiedUsers)}
          left={`${o?.verificationRate ?? 0}% verification rate`}
        />
        <AdminStatCard
          title="Unverified Users"
          to="/admin/users"
          value={stat(o?.unverifiedUsers)}
          left="Haven't completed KYC"
        />
        <AdminStatCard
          title="Total Salary Paid"
          to="/admin/users"
          value={stat(naira(fromKobo(o?.totalSalaryPaid?.amount)))}
          left={`disbursed to ${o?.totalSalaryPaid?.employeeCount ?? 0} employees`}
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
                  Showing {users.length} of {usersTotal} users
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
                {tableState(usersQ, 6, "No users found")}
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
                  Showing {payments.length} of {paymentsTotal} payments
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
                {tableState(paymentsQ, 5, "No payments found")}
                {payments.map((p) => {
                  const u = p.employee;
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
                      <td className={`${td} whitespace-nowrap`}>{p.reference}</td>
                      <td className={td}>
                        <Pill>{p.status}</Pill>
                      </td>
                      <td className={`${td} whitespace-nowrap font-medium text-brand-500`}>-{naira(p.amount)}</td>
                      <td className={`${td} text-right`}>
                        <button
                          type="button"
                          aria-label={`View payment ${p.reference}`}
                          onClick={() => setViewing(p.reference)}
                          className="inline-flex text-ink"
                        >
                          <Eye className="h-5 w-5" />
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

      {viewing && <PaymentDetail reference={viewing} onClose={() => setViewing(null)} />}
    </PageContainer>
  );
}
