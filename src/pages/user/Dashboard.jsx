import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import DashboardHero from "../../components/dashboard/DashboardHero";
import { OnboardingBanner, OnboardingPopover } from "../../components/dashboard/Onboarding";
import ReceiveSalaryModal from "../../components/dashboard/ReceiveSalaryModal";
import SalaryAccountIdentityBanner from "../../components/dashboard/SalaryAccountIdentity";
import StatCards from "../../components/dashboard/StatCards";
import CashFlowChart from "../../components/dashboard/CashFlowChart";
import SalaryPartition from "../../components/dashboard/SalaryPartition";
import RecentActivity from "../../components/dashboard/RecentActivity";
import WalletsCard from "../../components/dashboard/WalletsCard";

import { dashboardService } from "../../services/dashboardService";
import { kycService } from "../../services/kycService";
import { notificationService } from "../../services/notificationService";
import { salaryAccountService } from "../../services/salaryAccountService";
import { setupService } from "../../services/setupService";
import { splitRunService } from "../../services/splitRunService";
import { transactionService } from "../../services/transactionService";
import { walletService } from "../../services/walletService";
import { getUser } from "../../utils/authStorage";
import {
  normalizeAccount,
  normalizeNotifications,
  normalizeOnboarding,
  normalizeSummary,
  normalizeWallets,
} from "../../utils/dashboardData";
import getErrorMessage from "../../utils/getErrorMessage";
import { toNaira } from "../../utils/money";

export default function Dashboard() {
  const navigate = useNavigate();
  const user = getUser("user");
  const queryClient = useQueryClient();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [receiving, setReceiving] = useState(false);

  const summaryQ = useQuery({ queryKey: ["dashboard-summary"], queryFn: dashboardService.summary });
  const accountQ = useQuery({ queryKey: ["salary-account"], queryFn: salaryAccountService.get });
  const progressQ = useQuery({ queryKey: ["setup-progress"], queryFn: setupService.getProgress });
  const kycQ = useQuery({ queryKey: ["kyc-status"], queryFn: kycService.getStatus });
  const walletsQ = useQuery({ queryKey: ["wallets"], queryFn: walletService.list });
  const incomeQ = useQuery({ queryKey: ["setup-income"], queryFn: setupService.getIncome });
  const notifQ = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationService.list({ limit: 3 }),
  });

  const summary = normalizeSummary(summaryQ.data);
  const account = normalizeAccount(accountQ.data);
  const wallets = normalizeWallets(walletsQ.data);
  const notifications = normalizeNotifications(notifQ.data);
  const onboarding = normalizeOnboarding(progressQ.data, kycQ.data);

  const onboardingReady = !progressQ.isLoading && !kycQ.isLoading;
  const needsOnboarding = onboardingReady && !(onboarding.kycDone && onboarding.setupDone);

  const income = incomeQ.data?.income ?? incomeQ.data;
  const accountActive = account.status === "active";

  const exportCsv = useMutation({
    mutationFn: () => transactionService.exportCsv(),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `paysplit-statement-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Statement downloaded");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const runNow = useMutation({
    mutationFn: () => splitRunService.run(),
    onSuccess: (res) => {
      queryClient.invalidateQueries();
      const n = res?.splits;
      toast.success(n ? `Split complete: ${n} allocation${n > 1 ? "s" : ""} made.` : "Split complete.");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const createWallet = () => navigate("/destination", { state: { create: "wallet" } });

  return (
    <>
      <DashboardHero
        firstName={user?.firstName ?? "there"}
        notifications={notifications}
        onboarded={onboardingReady && !needsOnboarding}
        exporting={exportCsv.isPending}
        onExport={() => exportCsv.mutate()}
        onCreateWallet={createWallet}
      />

      <PageContainer>
        {summaryQ.isError && (
          <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Some dashboard data couldn't be loaded
            {summaryQ.error?.response?.status ? ` (error ${summaryQ.error.response.status})` : ""}.
          </p>
        )}

        {needsOnboarding && <OnboardingBanner onOpen={() => setShowOnboarding(true)} />}
        {account.actionRequired === "add_bvn_or_nin" && <SalaryAccountIdentityBanner />}

        <StatCards
          summary={summary}
          account={account}
          fallbackName={[user?.firstName, user?.lastName].filter(Boolean).join(" ")}
          loading={summaryQ.isLoading}
          canRun={accountActive}
          onRun={() => runNow.mutate()}
          running={runNow.isPending}
          canReceive={accountActive}
          onReceive={() => setReceiving(true)}
        />

        <div className="mt-6 grid gap-6 rounded-[28px] border border-line bg-slate-50/60 p-3 sm:p-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <CashFlowChart />
            <RecentActivity />
          </div>
          <div className="min-w-0 space-y-6">
            <SalaryPartition partition={summary.partition} />
            <WalletsCard wallets={wallets} onCreateWallet={createWallet} />
          </div>
        </div>
      </PageContainer>

      {showOnboarding && (
        <OnboardingPopover onboarding={onboarding} onClose={() => setShowOnboarding(false)} />
      )}

      {receiving && (
        <ReceiveSalaryModal
          defaultAmount={summary.partition.salary ? String(toNaira(summary.partition.salary)) : ""}
          defaultSender={income?.employerName ?? ""}
          onClose={() => setReceiving(false)}
        />
      )}

      {/* The setup checklist modal renders here (route: /dashboard/setup) */}
      <Outlet />
    </>
  );
}