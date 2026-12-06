import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import Button from "../../components/common/Button";
import PillTabs from "../../components/common/PillTabs";
import ActivityPanel from "../../components/destinations/ActivityPanel";
import BeneficiaryFormModal from "../../components/destinations/BeneficiaryFormModal";
import BeneficiaryTable from "../../components/destinations/BeneficiaryTable";
import RuleModal from "../../components/destinations/RuleModal";
import WalletCard from "../../components/destinations/WalletCard";
import WalletFormModal from "../../components/destinations/WalletFormModal";
import { walletService } from "../../services/walletService";
import { normalizeWalletList } from "../../utils/destinationData";

const TABS = [
  { key: "wallets", label: "Wallets" },
  { key: "beneficiaries", label: "Beneficiary" },
];

const ACTIVITY_TABS = [
  { key: "all", label: "All" },
  { key: "in", label: "Money in" },
  { key: "out", label: "Money out" },
];

export default function Destinations() {
  const location = useLocation();
  const [tab, setTab] = useState(location.state?.tab ?? "wallets");
  const [walletModal, setWalletModal] = useState(location.state?.create === "wallet");
  const [beneficiaryModal, setBeneficiaryModal] = useState(false);
  const [editBeneficiary, setEditBeneficiary] = useState(null);
  const [rule, setRule] = useState(null); // { type, id, name }

  const walletsQ = useQuery({ queryKey: ["wallets"], queryFn: walletService.list });
  const wallets = normalizeWalletList(walletsQ.data);

  const afterSave = (type) => (saved, intent) => {
    setWalletModal(false);
    setBeneficiaryModal(false);
    setEditBeneficiary(null);
    if (intent === "rule" && saved?.id) setRule({ type, id: saved.id, name: saved.name });
  };

  return (
    <PageContainer>
      <h1 className="text-2xl text-ink">Destinations</h1>
      <Breadcrumb items={[{ label: "Dashboard", to: "/dashboard" }, { label: "Destinations" }]} />

      <div className="mt-6 space-y-4 rounded-[28px] border border-line bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PillTabs tabs={TABS} value={tab} onChange={setTab} />
          {tab === "wallets" ? (
            <Button onClick={() => setWalletModal(true)} className="!h-12 !w-auto px-5">
              <Plus className="h-4 w-4" /> Create Wallet
            </Button>
          ) : (
            <Button onClick={() => setBeneficiaryModal(true)} className="!h-12 !w-auto px-5">
              <Plus className="h-4 w-4" /> Add beneficiary
            </Button>
          )}
        </div>

        {tab === "wallets" ? (
          <>
            {wallets.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {wallets.map((w) => (
                  <WalletCard key={w.id} wallet={w} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl bg-slate-50 py-14 text-center">
                <p className="text-lg font-medium text-ink">{walletsQ.isLoading ? "Loading wallets…" : "No wallet yet"}</p>
                {!walletsQ.isLoading && (
                  <>
                    <p className="mt-1 text-sm text-muted">Create a wallet to start saving part of your salary.</p>
                    <Button onClick={() => setWalletModal(true)} className="mx-auto mt-4 !h-10 !w-auto px-5">
                      Create Wallet
                    </Button>
                  </>
                )}
              </div>
            )}

            <ActivityPanel
              title="All Wallet Activity"
              queryKey={["wallet-activity"]}
              fetcher={walletService.activity}
              tabs={ACTIVITY_TABS}
              buildParams={(key) => (key === "all" ? {} : { direction: key })}
            />
          </>
        ) : (
          <BeneficiaryTable onEdit={setEditBeneficiary} />
        )}
      </div>

      {walletModal && <WalletFormModal onClose={() => setWalletModal(false)} onSaved={afterSave("wallet")} />}
      {beneficiaryModal && (
        <BeneficiaryFormModal onClose={() => setBeneficiaryModal(false)} onSaved={afterSave("beneficiary")} />
      )}
      {editBeneficiary && (
        <BeneficiaryFormModal
          beneficiary={editBeneficiary}
          onClose={() => setEditBeneficiary(null)}
          onSaved={afterSave("beneficiary")}
        />
      )}
      {rule && <RuleModal destination={rule} onClose={() => setRule(null)} />}
    </PageContainer>
  );
}