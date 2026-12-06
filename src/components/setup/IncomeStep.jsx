import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import { setupService } from "../../services/setupService";
import getErrorMessage from "../../utils/getErrorMessage";
import { toKobo, toNaira } from "../../utils/money";
import { incomeSchema } from "../../utils/validation";
import { tryKycSkip } from "../../utils/kycGate";

const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export default function IncomeStep({ onNext, onSkip }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(incomeSchema),
    defaultValues: { employerName: "", monthlyAmount: "", paydayDay: "" },
  });

  // Prefill if the user already saved their income.
  const { data: saved } = useQuery({
    queryKey: ["setup-income"],
    queryFn: setupService.getIncome,
    retry: false,
  });
  useEffect(() => {
    const inc = saved?.income ?? saved;
    if (inc?.employerName) {
      console.log("saved income:", inc); // remove once confirmed
      reset({
        employerName: inc.employerName,
        monthlyAmount: String(toNaira(inc.monthlyAmount)),
        paydayDay: String(inc.paydayDay),
      });
    }
  }, [saved, reset]);

  const { mutate, isPending } = useMutation({
    mutationFn: setupService.saveIncome,
    onSuccess: (res) => {
      console.log("save income response:", res); // remove once confirmed
      onNext();
    },
   onError: (error) => {
  if (tryKycSkip(error, onNext)) return;
  toast.error(getErrorMessage(error));
},
  });

  const onSubmit = (v) =>
    mutate({
      employerName: v.employerName,
      monthlyAmount: toKobo(v.monthlyAmount),
      paydayDay: Number(v.paydayDay),
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h3 className="text-sm font-medium text-ink">Salary Income Source</h3>

      <div className="mt-4 space-y-4">
        <Input
          label="Employer"
          placeholder="Talent Nation"
          autoComplete="organization"
          error={errors.employerName?.message}
          {...register("employerName")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Monthly Salary Amount"
            inputMode="decimal"
            placeholder="₦850,000"
            error={errors.monthlyAmount?.message}
            {...register("monthlyAmount")}
          />
          <Select
            label="Expected Payday Day of Month"
            error={errors.paydayDay?.message}
            {...register("paydayDay")}
          >
            <option value="">Select day</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {ordinal(d)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
        <Button type="button" variant="outline" onClick={onSkip}>
          Skip
        </Button>
        <Button type="submit" loading={isPending}>
          Next
        </Button>
      </div>
    </form>
  );
}