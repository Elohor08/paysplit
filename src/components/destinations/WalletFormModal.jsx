import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import useCategories from "../../hooks/useCategories";
import useAccentColors from "../../hooks/useAccentColors";
import { walletService } from "../../services/walletService";
import getErrorMessage from "../../utils/getErrorMessage";
import { toKobo, toNaira } from "../../utils/money";
import { walletSchema } from "../../utils/validation";
import { ACCENT } from "../../utils/walletStyles";

// `wallet` present = edit mode. onSaved(savedWallet, "save" | "rule").
export default function WalletFormModal({ wallet, onClose, onSaved }) {
  const edit = Boolean(wallet);
  const queryClient = useQueryClient();
  const intent = useRef("save");
  const { data: categories = [], isLoading } = useCategories();
  const accentColors = useAccentColors();

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(walletSchema),
    defaultValues: {
      name: wallet?.name ?? "",
      categoryId: wallet?.categoryId ?? "",
      accentColor: wallet?.accent ?? "green",
      targetAmount: wallet?.target ? String(toNaira(wallet.target)) : "",
      noTarget: edit ? !wallet.target : false,
    },
  });
  const noTarget = watch("noTarget");
  const color = watch("accentColor");

  // Some responses only give the category name, so match it to an id.
  useEffect(() => {
    if (edit && !wallet.categoryId && categories.length) {
      const hit = categories.find((c) => c.name === wallet.category);
      if (hit) setValue("categoryId", hit.id);
    }
  }, [edit, wallet, categories, setValue]);

  const { mutate, isPending } = useMutation({
    mutationFn: (payload) => (edit ? walletService.update(wallet.id, payload) : walletService.create(payload)),
    onSuccess: (res, payload) => {
      queryClient.invalidateQueries();
      toast.success(edit ? "Wallet updated" : "Wallet created");
      const saved = res?.wallet ?? res ?? {};
      onSaved({ ...saved, name: saved.name ?? payload.name }, intent.current);
    },
    onError: (error) => {
      if (error.response?.data?.code === "WALLET_NAME_TAKEN") {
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
    <Modal bare size="max-w-[560px]" title={edit ? "Edit Wallet" : "Create New Wallet"} onClose={onClose}>
      <ModalHeader title={edit ? "Edit Wallet" : "Create New Wallet"} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 pb-6 pt-3">
        <div className="grid gap-4 sm:grid-cols-2">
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
              <input type="checkbox" className="h-3.5 w-3.5 rounded border-line accent-brand-500" {...register("noTarget")} />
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
                style={{ backgroundColor: ACCENT[color]?.hex }}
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
          {edit ? (
            <>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                Save changes
              </Button>
            </>
          ) : (
            <>
              <Button
                type="submit"
                variant="outline"
                onClick={() => (intent.current = "save")}
                loading={isPending && intent.current === "save"}
                disabled={isPending}
              >
                Save
              </Button>
              <Button
                type="submit"
                onClick={() => (intent.current = "rule")}
                loading={isPending && intent.current === "rule"}
                disabled={isPending}
              >
                Create Rule
              </Button>
            </>
          )}
        </div>
      </form>
    </Modal>
  );
}