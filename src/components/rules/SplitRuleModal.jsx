import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import { beneficiaryService } from "../../services/beneficiaryService";
import { splitRuleService } from "../../services/splitRuleService";
import { walletService } from "../../services/walletService";
import asList from "../../utils/asList";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatNaira, toKobo, toNaira } from "../../utils/money";
import { ruleSchema } from "../../utils/validation";

const ERRORS = {
  DESTINATION_HAS_RULE: "This destination already has a split rule.",
  ALLOCATION_EXCEEDS_SALARY: "Your rules would add up to more than your monthly salary.",
  DESTINATION_NOT_FOUND: "That destination no longer exists.",
  INVALID_RULE_VALUE: "That value isn't valid for this method.",
};

function Option({ selected, title, caption, onClick }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left ${
        selected ? "border-ink ring-1 ring-ink" : "border-line"
      }`}
    >
      <span>
        <span className="block text-sm font-medium text-ink">{title}</span>
        <span className="block text-xs text-muted">{caption}</span>
      </span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          selected ? "border-ink" : "border-line"
        }`}
      >
        {selected && <span className="h-2.5 w-2.5 rounded-full bg-ink" />}
      </span>
    </button>
  );
}

// `rule` present = edit mode. A normalized rule row from splitRuleData.
export default function SplitRuleModal({ rule, onClose }) {
  const edit = Boolean(rule);
  const queryClient = useQueryClient();

  const wallets = useQuery({ queryKey: ["wallets"], queryFn: walletService.list, enabled: !edit });
  const beneficiaries = useQuery({ queryKey: ["beneficiaries"], queryFn: beneficiaryService.list, enabled: !edit });

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      name: rule?.name ?? "",
      priority: String(rule?.priority ?? 10),
      destinationType: rule?.destinationType ?? "wallet",
      destinationId: rule ? rule.destinationId || "existing" : "",
      method: rule?.method ?? "fixed",
      value: rule ? String(rule.method === "fixed" ? toNaira(rule.value) : rule.value) : "",
    },
  });
  const type = watch("destinationType");
  const method = watch("method");

  const priorities = Array.from({ length: 10 }, (_, i) => i + 1);
  if (rule && !priorities.includes(rule.priority)) priorities.push(rule.priority);

  const options =
    type === "wallet"
      ? asList(wallets.data).map((w) => ({
          id: w.id,
          label: `${w.name} (current bal: ${formatNaira(w.balance ?? w.availableBalance ?? 0)})`,
        }))
      : asList(beneficiaries.data).map((b) => ({
          id: b.id,
          label: `${b.accountName ?? b.name ?? "Beneficiary"}${b.bankName ? ` · ${b.bankName}` : ""}`,
        }));
  const loading = type === "wallet" ? wallets.isLoading : beneficiaries.isLoading;

  const { mutate, isPending } = useMutation({
    mutationFn: (body) => (edit ? splitRuleService.update(rule.id, body) : splitRuleService.create(body)),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success(edit ? "Rule updated" : "Split rule activated");
      onClose();
    },
    onError: (error) => {
      const code = error.response?.data?.code;
      const message = ERRORS[code] ?? getErrorMessage(error);
      if (code === "DESTINATION_HAS_RULE" || code === "DESTINATION_NOT_FOUND") setError("destinationId", { message });
      else if (code === "ALLOCATION_EXCEEDS_SALARY" || code === "INVALID_RULE_VALUE") setError("value", { message });
      else toast.error(message);
    },
  });

  const onSubmit = (v) => {
    const raw = Number(v.value.replace(/[₦,%\s]/g, ""));
    const allocation = {
      method: v.method,
      value: v.method === "fixed" ? toKobo(raw) : raw, // fixed = kobo, percentage = plain percent
    };

    if (edit) {
      mutate({ name: v.name, priority: Number(v.priority), ...allocation });
      return;
    }
    mutate({
      name: v.name,
      priority: Number(v.priority),
      destinationType: v.destinationType,
      ...(v.destinationType === "wallet" ? { walletId: v.destinationId } : { beneficiaryId: v.destinationId }),
      ...allocation,
      status: "active",
    });
  };

  const title = edit ? "Edit Split Rule" : "Create Split Rule";

  return (
    <Modal bare size="max-w-[560px]" title={title} onClose={onClose}>
      <ModalHeader title={title} subtitle="Configure automatic distribution of incoming funds accordingly." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 pb-6 pt-3">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <Input
              label="Rule Name *"
              placeholder="e.g Payment for gbese"
              error={errors.name?.message}
              {...register("name")}
            />
            <Select label="Priority" error={errors.priority?.message} {...register("priority")}>
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>

          {edit ? (
            <div className="rounded-xl border border-line bg-slate-50 p-4">
              <p className="text-xs text-muted">Destination (can't be changed)</p>
              <p className="mt-0.5 text-sm font-medium text-ink">{rule.destinationLabel}</p>
            </div>
          ) : (
            <>
              <div>
                <p className="mb-1.5 text-xs font-medium text-ink">Destination Type *</p>
                <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
                  <Option
                    selected={type === "wallet"}
                    title="Move to Wallet"
                    caption="Internal budget, savings account"
                    onClick={() => {
                      setValue("destinationType", "wallet");
                      setValue("destinationId", "");
                    }}
                  />
                  <Option
                    selected={type === "beneficiary"}
                    title="Send to Beneficiary"
                    caption="External bank payout"
                    onClick={() => {
                      setValue("destinationType", "beneficiary");
                      setValue("destinationId", "");
                    }}
                  />
                </div>
              </div>

              <Select
                label={type === "wallet" ? "Select Wallet *" : "Select Beneficiary *"}
                disabled={loading}
                error={errors.destinationId?.message}
                {...register("destinationId")}
              >
                <option value="">
                  {loading ? "Loading…" : options.length ? "Select destination" : "Nothing to select yet"}
                </option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </>
          )}

          <div>
            <p className="mb-1.5 text-xs font-medium text-ink">Allocation Method & Value *</p>
            <div role="tablist" className="mb-2 inline-flex rounded-xl bg-slate-100 p-1">
              {[
                { v: "fixed", label: "Fix Amount (₦)" },
                { v: "percentage", label: "Percentage (%)" },
              ].map((o) => (
                <button
                  key={o.v}
                  type="button"
                  role="tab"
                  aria-selected={method === o.v}
                  onClick={() => setValue("method", o.v)}
                  className={`rounded-lg px-3 py-1.5 text-xs ${
                    method === o.v ? "bg-white font-medium text-ink shadow-sm" : "text-slate-500"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <Input
              aria-label="Allocation value"
              inputMode="decimal"
              placeholder={method === "fixed" ? "e.g ₦30,000" : "e.g 20"}
              error={errors.value?.message}
              {...register("value")}
            />
          </div>
        </div>

        <div className="-mx-6 mt-6 border-t border-line px-6 pt-5">
          <Button type="submit" loading={isPending}>
            {edit ? "Save changes" : "Activate Split Rule"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}