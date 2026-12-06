import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import { setupService } from "../../services/setupService";
import { ordinal } from "../../utils/dashboardData";
import getErrorMessage from "../../utils/getErrorMessage";
import { toKobo, toNaira } from "../../utils/money";
import { incomeSchema } from "../../utils/validation";

export default function IncomeForm({ income }) {
  const queryClient = useQueryClient();
  const employer = income?.employerName ?? "";
  const amount = income?.monthlyAmount ? String(toNaira(income.monthlyAmount)) : "";
  const payday = income?.paydayDay ? String(income.paydayDay) : "";

  const defaults = useMemo(
    () => ({ employerName: employer, monthlyAmount: amount, paydayDay: payday }),
    [employer, amount, payday]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(incomeSchema), defaultValues: defaults });

  useEffect(() => {
    reset(defaults);
  }, [defaults, reset]);

  const { mutate, isPending } = useMutation({
    mutationFn: setupService.saveIncome,
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Salary details updated");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const onSubmit = (v) =>
    mutate({
      employerName: v.employerName,
      monthlyAmount: toKobo(v.monthlyAmount),
      paydayDay: Number(v.paydayDay),
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="rounded-2xl border border-line bg-white p-4">
      <div className="space-y-4">
        <Input label="Employer" autoComplete="organization" error={errors.employerName?.message} {...register("employerName")} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="monthlyAmount" className="mb-1.5 block text-xs font-medium text-ink">
              Monthly Salary Amount
            </label>
            <div
              className={`flex h-11 overflow-hidden rounded-lg border bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 ${
                errors.monthlyAmount ? "border-red-500" : "border-line"
              }`}
            >
              <span className="flex w-20 items-center justify-center border-r border-line text-sm text-ink">NGN</span>
              <input
                id="monthlyAmount"
                inputMode="decimal"
                placeholder="₦850,000"
                className="min-w-0 flex-1 px-3.5 text-sm text-ink outline-none placeholder:text-slate-400"
                {...register("monthlyAmount")}
              />
            </div>
            {errors.monthlyAmount && <p className="mt-1 text-xs text-red-600">{errors.monthlyAmount.message}</p>}
          </div>

          <Select label="Expected Payday Day of Month" error={errors.paydayDay?.message} {...register("paydayDay")}>
            <option value="">Select day</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {ordinal(d)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Button type="submit" loading={isPending} disabled={!isDirty} className="!h-11 !w-auto px-6">
          Save changes
        </Button>
      </div>
    </form>
  );
}