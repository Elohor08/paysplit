import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import Button from "../../components/common/Button";
import AllocationSummary from "../../components/rules/AllocationSummary";
import RulesTable from "../../components/rules/RulesTable";
import SplitHistory from "../../components/rules/SplitHistory";
import SplitRuleModal from "../../components/rules/SplitRuleModal";
import { splitRuleService } from "../../services/splitRuleService";
import { normalizeRuleRow, normalizeRuleSummary } from "../../utils/splitRuleData";

// Loads the rule fresh (GET /split-rules/{id}) before editing; falls back to the table row.
function EditRule({ row, onClose }) {
  const q = useQuery({ queryKey: ["split-rule", row.id], queryFn: () => splitRuleService.get(row.id) });
  if (q.isLoading) return null;

  const fresh = q.data ? normalizeRuleRow(q.data?.rule ?? q.data) : null;
  // Keep the row's display labels if the single-rule response leaves them out.
  const rule = fresh?.id
    ? {
        ...row,
        ...fresh,
        destinationId: fresh.destinationId || row.destinationId,
        destinationName: fresh.destinationName || row.destinationName,
        destinationLabel: fresh.destinationName ? fresh.destinationLabel : row.destinationLabel,
      }
    : row;
  return <SplitRuleModal rule={rule} onClose={onClose} />;
}

export default function SplitRules() {
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);

  const summaryQ = useQuery({ queryKey: ["split-rule-summary"], queryFn: splitRuleService.summary });
  const summary = normalizeRuleSummary(summaryQ.data);

  return (
    <PageContainer>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl text-ink">Split Rules</h1>
          <Breadcrumb items={[{ label: "Dashboard", to: "/dashboard" }, { label: "Split Rules" }]} />
        </div>
        <Button onClick={() => setCreating(true)} className="!h-[60px] !w-auto px-6">
          <Plus className="h-4 w-4" /> Add New Rule
        </Button>
      </div>

      <div className="mt-6 space-y-6 rounded-[28px] border border-line bg-white p-3 sm:p-4">
        <AllocationSummary summary={summary} loading={summaryQ.isLoading} />
        <RulesTable onEdit={setEditing} />
        <SplitHistory />
      </div>

      {creating && <SplitRuleModal onClose={() => setCreating(false)} />}
      {editing && <EditRule row={editing} onClose={() => setEditing(null)} />}
    </PageContainer>
  );
}
