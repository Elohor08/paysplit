import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, RefreshCw, Repeat, Trash2 } from "lucide-react";
import { toast } from "sonner";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import ConfirmModal from "../../components/common/ConfirmModal";
import ActivityPanel from "../../components/destinations/ActivityPanel";
import MoveModal from "../../components/destinations/MoveModal";
import ProgressBar from "../../components/destinations/ProgressBar";
import RuleModal from "../../components/destinations/RuleModal";
import StatBox from "../../components/destinations/StatBox";
import WalletFormModal from "../../components/destinations/WalletFormModal";
import { walletService } from "../../services/walletService";
import { formatModified, normalizeWalletDetail, ruleValueLabel } from "../../utils/destinationData";
import { formatNairaSmart } from "../../utils/money";
import getErrorMessage from "../../utils/getErrorMessage";

const TABS = [
  { key: "all", label: "All" },
  { key: "allocated", label: "Allocated" },
  { key: "moved", label: "Moved" },
];

export default function WalletDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [moving, setMoving] = useState(false);
  const [ruling, setRuling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({ queryKey: ["wallet", id], queryFn: () => walletService.get(id) });
  const w = normalizeWalletDetail(data);

  const remove = useMutation({
    mutationFn: () => walletService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Wallet deleted");
      navigate("/destination", { replace: true });
    },
    onError: (error) => {
      setDeleting(false);
      toast.error(
        error.response?.data?.code === "WALLET_NOT_EMPTY"
          ? "Move the money out of this wallet before deleting it."
          : getErrorMessage(error)
      );
    },
  });

  if (isLoading) {
    return (
      <PageContainer>
        <p className="py-24 text-center text-sm text-muted">Loading wallet…</p>
      </PageContainer>
    );
  }
  if (isError || !w.id) {
    return (
      <PageContainer>
        <p className="py-24 text-center text-sm text-muted">
          We couldn't find this wallet.{" "}
          <Link to="/destination" className="text-brand-500 underline">
            Back to destinations
          </Link>
        </p>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="text-2xl text-ink">Destinations</h1>
      <Breadcrumb
        items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Destinations", to: "/destination" },
          { label: w.name },
        ]}
      />

      <div className="mt-6 space-y-5 rounded-[28px] border border-line bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-4">
            <button type="button" aria-label="Back" onClick={() => navigate("/destination")} className="text-ink">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-xl text-ink">{w.name}</h2>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setEditing(true)} className="flex items-center gap-2 px-3 text-sm text-ink hover:text-brand-500">
              <Pencil className="h-4 w-4" /> Edit Wallet
            </button>
            <button
              type="button"
              onClick={() => setDeleting(true)}
              className="flex items-center gap-2 px-3 text-sm text-red-500 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
            <button
              type="button"
              onClick={() => setMoving(true)}
              className="flex h-11 items-center gap-2 rounded-xl bg-brand-500 px-5 text-sm text-white hover:bg-brand-600"
            >
              <Repeat className="h-4 w-4" /> Move
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatBox title="Available Balance" value={formatNairaSmart(w.balance)} caption="Available in wallet" />
          <StatBox title="Total Allocated" value={formatNairaSmart(w.allocated)} caption="Cumulative salary split" />
          <StatBox title="Total Moved back" value={formatNairaSmart(w.movedBack)} caption="Transferred to main salary" />
          <div className="rounded-2xl bg-gradient-to-b from-brand-50 to-white p-5">
            <p className="text-base text-ink">Goal Progress Target</p>
            {w.target ? (
              <div className="mt-8">
                <div className="flex justify-between text-xs text-ink">
                  <span>Target: {formatNairaSmart(w.target)}</span>
                  <span>{w.progress}%</span>
                </div>
                <div className="mt-2">
                  <ProgressBar percent={w.progress} />
                </div>
              </div>
            ) : (
              <p className="mt-8 text-sm text-muted">No target amount set</p>
            )}
          </div>
        </div>

        <div>
          <h3 className="px-1 text-lg text-ink">Linked Rule</h3>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line p-4">
            {w.rule ? (
              <>
                <div>
                  <p className="text-sm text-muted">Allocation Method/Value</p>
                  <p className="mt-1 text-xl font-medium text-ink">{ruleValueLabel(w.rule)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-sm text-muted">Last Modified: {formatModified(w.rule.updatedAt)}</span>
                  <button
                    type="button"
                    onClick={() => setRuling(true)}
                    className="flex h-11 items-center gap-2 rounded-xl border border-brand-500 px-4 text-sm text-brand-500 hover:bg-brand-50"
                  >
                    <RefreshCw className="h-4 w-4" /> Reconfigure Rule
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">No split rule is linked to this wallet yet.</p>
                <button
                  type="button"
                  onClick={() => setRuling(true)}
                  className="flex h-11 items-center gap-2 rounded-xl bg-brand-500 px-4 text-sm text-white hover:bg-brand-600"
                >
                  Create Rule
                </button>
              </>
            )}
          </div>
        </div>

        <ActivityPanel
          title="Wallet Transaction History"
          queryKey={["wallet-history", id]}
          fetcher={(params) => walletService.transactions(id, params)}
          tabs={TABS}
          buildParams={(key) => (key === "all" ? {} : { filter: key })}
        />
      </div>

      {editing && (
        <WalletFormModal wallet={w} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />
      )}
      {moving && <MoveModal wallet={w} onClose={() => setMoving(false)} />}
      {deleting && (
        <ConfirmModal
          title="Delete wallet?"
          message={
            w.balance > 0
              ? `${w.name} still holds ${formatNairaSmart(w.balance)}. Move it to your salary account first, then delete the wallet.`
              : `${w.name} and its split rule will be deleted. This can't be undone.`
          }
          confirmLabel="Delete"
          loading={remove.isPending}
          onCancel={() => setDeleting(false)}
          onConfirm={() => remove.mutate()}
        />
      )}
      {ruling && (
        <RuleModal destination={{ type: "wallet", id: w.id, name: w.name }} rule={w.rule} onClose={() => setRuling(false)} />
      )}
    </PageContainer>
  );
}