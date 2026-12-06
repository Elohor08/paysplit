import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import { splitRuleService } from "../../services/splitRuleService";
import getErrorMessage from "../../utils/getErrorMessage";
import { toKobo, toNaira } from "../../utils/money";
import { ruleSchema } from "../../utils/validation";

const ERRORS = {
  DESTINATION_HAS_RULE: "This destination already has a split rule.",
  ALLOCATION_EXCEEDS_SALARY: "Your rules would add up to more than your monthly salary.",
  DESTINATION_NOT_FOUND: "That destination no longer exists.",
  INVALID_RULE_VALUE: "That value isn't valid for this method.",
};

// destination: { type: "wallet" | "beneficiary", id, name }. `rule` present = reconfigure.
export default function RuleModal({ destination, rule, onClose }) {
  const edit = Boolean(rule);
  const queryClient = useQueryClient();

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
      destinationType: destination.type,
      destinationId: destination.id,
      method: rule?.method ?? "fixed",
      value: rule ? String(rule.method === "fixed" ? toNaira(rule.value) : rule.value) : "",
    },
  });
  const method = watch("method");

  const priorities = Array.from({ length: 10 }, (_, i) => i + 1);
  if (rule && !priorities.includes(rule.priority)) priorities.push(rule.priority);

  const { mutate, isPending } = useMutation({
    mutationFn: (body) =>
      edit
        ? splitRuleService.update(rule.id, body)
        : splitRuleService.create({
            ...body,
            destinationType: destination.type,
            [destination.type === "wallet" ? "walletId" : "beneficiaryId"]: destination.id,
            status: "active",
          }),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success(edit ? "Rule updated" : "Split rule activated");
      onClose();
    },
    onError: (error) => {
      const code = error.response?.data?.code;
      const message = ERRORS[code] ?? getErrorMessage(error);
      if (code === "ALLOCATION_EXCEEDS_SALARY" || code === "INVALID_RULE_VALUE") setError("value", { message });
      else toast.error(message);
    },
  });

  const onSubmit = (v) => {
    const raw = Number(v.value.replace(/[₦,%\s]/g, ""));
    mutate({
      name: v.name,
      priority: Number(v.priority),
      method: v.method,
      value: v.method === "fixed" ? toKobo(raw) : raw, // fixed = kobo, percentage = plain percent
    });
  };

  const title = edit ? "Reconfigure Rule" : "Create Split Rule";

  return (
    <Modal bare size="max-w-[520px]" title={title} onClose={onClose}>
      <ModalHeader title={title} subtitle={`Destination: ${destination.name}`} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 pb-6 pt-3">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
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

        <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            {edit ? "Save changes" : "Activate Rule"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}