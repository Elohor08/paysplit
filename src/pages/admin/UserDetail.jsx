import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import PillTabs from "../../components/common/PillTabs";
import AdminStatCard from "../../components/admin/AdminStatCard";
import QueryState from "../../components/admin/QueryState";
import TransactionsTable from "../../components/admin/TransactionsTable";
import UserSplitTab from "../../components/admin/UserSplitTab";
import UserWalletsTab from "../../components/admin/UserWalletsTab";
import UserBeneficiaryTab from "../../components/admin/UserBeneficiaryTab";
import UserProfileTab from "../../components/admin/UserProfileTab";
import { adminService } from "../../services/adminService";
import {
  toBeneficiaryRow,
  toRuleRow,
  toTransactionRow,
  toUserDetail,
  toVerification,
  toWalletCard,
} from "../../utils/adminData";

const TABS = [
  { key: "transactions", label: "Transactions" },
  { key: "split", label: "Split" },
  { key: "wallets", label: "Wallets" },
  { key: "beneficiary", label: "Beneficiary" },
  { key: "profile", label: "Profile & Verification" },
];

const TX_FILTERS = [
  { key: "all", label: "All" },
  { key: "wallet", label: "Wallet" },
  { key: "beneficiary", label: "Beneficiary" },
  { key: "salary", label: "Salary" },
];

const KYC_BADGE = {
  verified: { label: "Verified", cls: "bg-green-50 text-green-600" },
  pending: { label: "Pending", cls: "bg-amber-50 text-amber-600" },
  unverified: { label: "Unverified", cls: "bg-red-50 text-red-600" },
};

const initials = (name) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

// One query per tab, fetched only while that tab is open.
function useTab(id, key, fn, enabled) {
  return useQuery({ queryKey: ["admin", "user", id, key], queryFn: () => fn(id), enabled });
}

function Header({ children }) {
  return (
    <>
      <h1 className="text-3xl font-medium text-ink sm:text-4xl">Users</h1>
      {children}
    </>
  );
}

export default function UserDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const tab = TABS.some((t) => t.key === requested) ? requested : "transactions";

  const detailQ = useQuery({ queryKey: ["admin", "user", id], queryFn: () => adminService.user(id) });
  const ok = detailQ.isSuccess;
  const txQ = useTab(id, "transactions", adminService.transactions, ok && tab === "transactions");
  const rulesQ = useTab(id, "split-rules", adminService.splitRules, ok && tab === "split");
  const walletsQ = useTab(id, "wallets", adminService.wallets, ok && tab === "wallets");
  const activityQ = useTab(id, "wallet-activity", adminService.walletActivity, ok && tab === "wallets");
  const benQ = useTab(id, "beneficiaries", adminService.beneficiaries, ok && tab === "beneficiary");
  const verQ = useTab(id, "verification", adminService.verification, ok && tab === "profile");

  const status = detailQ.error?.response?.status;
  if (detailQ.isError && (status === 404 || status === 400)) {
    return (
      <PageContainer>
        <Header>
          <Breadcrumb items={[{ label: "Dashboard", to: "/admin/dashboard" }, { label: "Manage Users", to: "/admin/users" }, { label: "Not found" }]} />
        </Header>
        <p className="mt-10 text-center text-sm text-muted">
          We couldn't find that user.{" "}
          <Link to="/admin/users" className="text-brand-500 underline">
            Back to Manage Users
          </Link>
        </p>
      </PageContainer>
    );
  }

  if (!ok) {
    return (
      <PageContainer>
        <Header>
          <Breadcrumb items={[{ label: "Dashboard", to: "/admin/dashboard" }, { label: "Manage Users", to: "/admin/users" }]} />
        </Header>
        <div className="mt-8">
          <QueryState query={detailQ} label="user" />
        </div>
      </PageContainer>
    );
  }

  const { user, stats } = toUserDetail(detailQ.data);
  const badge = KYC_BADGE[user.kyc];

  return (
    <PageContainer>
      <Header>
        <Breadcrumb
          items={[
            { label: "Dashboard", to: "/admin/dashboard" },
            { label: "Manage Users", to: "/admin/users" },
            { label: user.name },
          ]}
        />
      </Header>

      <section className="mt-8 flex flex-wrap items-center gap-5 rounded-3xl bg-slate-50 p-6 sm:p-8">
        <span className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-full bg-brand-50 text-2xl font-medium text-brand-600">
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-medium text-ink">{user.name}</h2>
            <span className={`rounded-full px-2.5 py-1 text-xs ${badge.cls}`}>{badge.label}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="text-lg text-ink">{user.email}</p>
            <p className="text-sm text-muted">Country: {user.country}</p>
            <p className="text-sm text-muted">Joined: {user.joined}</p>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard
          title="Active Wallet"
          to="?tab=wallets"
          value={stats.wallets}
          left={`Cumulative balance: NGN ${stats.balance.toLocaleString("en-NG", { minimumFractionDigits: 2 })}`}
        />
        <AdminStatCard
          title="Saved Beneficiaries"
          to="?tab=beneficiary"
          value={stats.beneficiaries}
          left={`Across ${stats.categories} categories`}
        />
        <AdminStatCard title="Active Split Rule" to="?tab=split" value={stats.activeRules} />
        <AdminStatCard title="Expected Salary Date" to="?tab=profile" value={stats.salaryDate} />
      </div>

      <div className="mt-8 overflow-x-auto">
        <PillTabs tabs={TABS} value={tab} onChange={(key) => setParams({ tab: key })} />
      </div>

      <div className="mt-4 rounded-[32px] border border-line p-4 sm:p-6">
        {tab === "transactions" &&
          (txQ.isSuccess ? (
            <TransactionsTable
              key={id}
              title="Financial Activity"
              userId={id}
              rows={txQ.data.map(toTransactionRow)}
              filters={TX_FILTERS}
              filterRow={(t, f) => f === "all" || t.kind === f}
            />
          ) : (
            <QueryState query={txQ} label="transactions" />
          ))}

        {tab === "split" &&
          (rulesQ.isSuccess ? (
            <UserSplitTab key={id} rules={rulesQ.data.map(toRuleRow)} />
          ) : (
            <QueryState query={rulesQ} label="split rules" />
          ))}

        {tab === "wallets" &&
          (walletsQ.isSuccess && activityQ.isSuccess ? (
            <UserWalletsTab
              key={id}
              userId={id}
              wallets={walletsQ.data.map(toWalletCard)}
              activity={activityQ.data.map(toTransactionRow)}
            />
          ) : (
            <QueryState query={walletsQ.isSuccess ? activityQ : walletsQ} label="wallets" />
          ))}

        {tab === "beneficiary" &&
          (benQ.isSuccess ? (
            <UserBeneficiaryTab key={id} beneficiaries={benQ.data.map(toBeneficiaryRow)} />
          ) : (
            <QueryState query={benQ} label="beneficiaries" />
          ))}

        {tab === "profile" &&
          (verQ.isSuccess ? (
            <UserProfileTab key={id} {...toVerification(verQ.data, detailQ.data)} />
          ) : (
            <QueryState query={verQ} label="verification" />
          ))}
      </div>
    </PageContainer>
  );
}
