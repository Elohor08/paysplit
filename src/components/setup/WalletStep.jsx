import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import useCategories from "../../hooks/useCategories";
import { walletService } from "../../services/walletService";
import getErrorMessage from "../../utils/getErrorMessage";
import { toKobo } from "../../utils/money";
import { walletSchema } from "../../utils/validation";
import { tryKycSkip } from "../../utils/kycGate";
import useAccentColors from "../../hooks/useAccentColors";

// The spec lists these eight accent colours as a fixed enum.
const COLORS = {
  green: "#22c55e",
  orange: "#f97316",
  purple: "#a855f7",
  blue: "#3b82f6",
  red: "#ef4444",
  yellow: "#eab308",
  teal: "#14b8a6",
  pink: "#ec4899",
};

export default function WalletStep({ onNext, onBack }) {
  const accentColors = useAccentColors();
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading } = useCategories();

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(walletSchema),
    defaultValues: { name: "", categoryId: "", accentColor: "green", targetAmount: "", noTarget: false },
  });
  const noTarget = watch("noTarget");
  const color = watch("accentColor");

  const { mutate, isPending } = useMutation({
    mutationFn: walletService.create,
    onSuccess: (res) => {
      console.log("create wallet response:", res); // remove once confirmed
      queryClient.invalidateQueries({ queryKey: ["wallets"] });
      onNext();
    },
    onError: (error) => {
     if (tryKycSkip(error, onNext)) return;
      const code = error.response?.data?.code;
      if (code === "WALLET_NAME_TAKEN") {
        setError("name", { message: "You already have a wallet with this name" });
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  const onSubmit = (v) =>
    mutate({
      name: v.name,
      categoryId: v.categoryId,
      accentColor: v.accentColor,
      targetAmount: v.noTarget || !v.targetAmount.trim() ? null : toKobo(v.targetAmount),
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h3 className="text-sm font-medium text-ink">Create First Wallet</h3>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Input
          label="Wallet Name *"
          placeholder="e.g Children school fees"
          error={errors.name?.message}
          {...register("name")}
        />
        <Select
          label="Select Category"
          disabled={isLoading}
          error={errors.categoryId?.message}
          {...register("categoryId")}
        >
          <option value="">{isLoading ? "Loading…" : "Select category"}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <div>
          <Input
            label="Budget Target Amount (₦)"
            inputMode="decimal"
            placeholder="e.g ₦1,500,000"
            disabled={noTarget}
            error={errors.targetAmount?.message}
            {...register("targetAmount")}
          />
          <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-line accent-brand-500"
              {...register("noTarget")}
            />
            No Targeted Amount
          </label>
        </div>

        <div>
          <label htmlFor="accentColor" className="mb-1.5 block text-xs font-medium text-ink">
            Accent Color
          </label>
          <div className="relative">
            <span
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full"
              style={{ backgroundColor: COLORS[color] }}
            />
            <select
              id="accentColor"
              className="h-12 w-full appearance-none rounded-lg border border-line bg-white pl-11 pr-10 text-sm capitalize text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              {...register("accentColor")}
            >
              {accentColors.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
          </div>
        </div>
      </div>

      <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
        <Button type="button" variant="outline" onClick={onBack}>
          Go Back
        </Button>
        <Button type="submit" loading={isPending}>
          Next
        </Button>
      </div>
    </form>
  );
}