import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import useCategories from "../../hooks/useCategories";
import { beneficiaryService } from "../../services/beneficiaryService";
import asList from "../../utils/asList";
import getErrorMessage from "../../utils/getErrorMessage";
import { isKycBlocked, tryKycSkip } from "../../utils/kycGate";
import { beneficiarySchema } from "../../utils/validation";

export default function BeneficiaryStep({ onNext, onBack }) {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const { data: banksData, isLoading: banksLoading } = useQuery({
    queryKey: ["banks"],
    queryFn: beneficiaryService.getBanks,
    staleTime: 24 * 60 * 60 * 1000,
  });
  const banks = asList(banksData);

  const [accountName, setAccountName] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(beneficiarySchema),
    defaultValues: { bankCode: "", accountNumber: "", categoryId: "", narration: "" },
  });
  const bankCode = watch("bankCode");
  const accountNumber = watch("accountNumber");

  const resolve = useMutation({
    mutationFn: beneficiaryService.resolve,
    onSuccess: (res) => {
      console.log("resolve response:", res); // remove once confirmed
      setAccountName(res?.accountName ?? "");
    },
    onError: (error) => {
      setAccountName("");
      // If KYC is what blocked the lookup, don't claim the account is wrong.
      // The final save will deal with it.
      if (isKycBlocked(error)) return;

      const code = error.response?.data?.code;
      setError("accountNumber", {
        message:
          code === "ACCOUNT_NOT_FOUND"
            ? "We couldn't find this account"
            : getErrorMessage(error),
      });
    },
  });

  // Look the name up as soon as the 10th digit is typed.
  useEffect(() => {
    setAccountName("");
    if (bankCode && /^\d{10}$/.test(accountNumber)) {
      clearErrors("accountNumber");
      resolve.mutate({ bankCode, accountNumber });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankCode, accountNumber]);

  const create = useMutation({
    mutationFn: beneficiaryService.create,
    onSuccess: (res) => {
      console.log("create beneficiary response:", res); // remove once confirmed
      queryClient.invalidateQueries({ queryKey: ["beneficiaries"] });
      onNext();
    },
    onError: (error) => {
      if (tryKycSkip(error, onNext)) return;

      const code = error.response?.data?.code;
      if (code === "BENEFICIARY_EXISTS") {
        setError("accountNumber", { message: "You've already added this account" });
      } else if (code === "ACCOUNT_NOT_FOUND") {
        setError("accountNumber", { message: "We couldn't find this account" });
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  const onSubmit = (v) =>
    create.mutate({
      bankCode: v.bankCode,
      accountNumber: v.accountNumber,
      categoryId: v.categoryId,
      ...(v.narration.trim() && { narration: v.narration.trim() }),
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h3 className="text-sm font-medium text-ink">Create First Recipient/Beneficiary</h3>

      <div className="mt-4 space-y-4 rounded-xl border border-line p-4">
        <Select
          label="Bank Name *"
          disabled={banksLoading}
          error={errors.bankCode?.message}
          {...register("bankCode")}
        >
          <option value="">{banksLoading ? "Loading banks…" : "e.g Access bank"}</option>
          {banks.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name}
            </option>
          ))}
        </Select>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Input
              label="Account Number (10 Digits)"
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g 1234567898"
              error={errors.accountNumber?.message}
              {...register("accountNumber")}
            />
            {resolve.isPending && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking account…
              </p>
            )}
            {accountName && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-green-600">
                {accountName} <CheckCircle2 className="h-4 w-4" />
              </p>
            )}
          </div>
          <Select
            label="Select Category"
            error={errors.categoryId?.message}
            {...register("categoryId")}
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>

        <Input
          label="Payment Narration / Reference Note (optional)"
          placeholder="e.g., payment for rent"
          maxLength={100}
          error={errors.narration?.message}
          {...register("narration")}
        />
      </div>

      <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
        <Button type="button" variant="outline" onClick={onBack}>
          Go Back
        </Button>
        <Button type="submit" loading={create.isPending}>
          Create Split Rule
        </Button>
      </div>
    </form>
  );
}