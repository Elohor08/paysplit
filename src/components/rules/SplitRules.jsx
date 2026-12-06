import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import PageContainer from "../../components/common/PageContainer";
import Breadcrumb from "../../components/common/Breadcrumb";
import Button from "../../components/common/Button";
import AllocationSummary from "../../components/rules/AllocationSummary";
import RulesTable from "../../components/rules/RulesTable";
import SplitRuleModal from "../../components/rules/SplitRuleModal";
import { splitRuleService } from "../../services/splitRuleService";
import { normalizeRuleSummary } from "../../utils/splitRuleData";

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
      </div>

      {creating && <SplitRuleModal onClose={() => setCreating(false)} />}
      {editing && <SplitRuleModal rule={editing} onClose={() => setEditing(null)} />}
    </PageContainer>
  );
}