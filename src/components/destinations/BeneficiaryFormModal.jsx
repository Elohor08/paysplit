import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import useCategories from "../../hooks/useCategories";
import { beneficiaryService } from "../../services/beneficiaryService";
import asList from "../../utils/asList";
import getErrorMessage from "../../utils/getErrorMessage";
import { isKycBlocked } from "../../utils/kycGate";
import { beneficiaryEditSchema, beneficiarySchema } from "../../utils/validation";

function ReadOnly({ label, value }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="text-sm font-medium text-ink">{value || "—"}</p>
    </div>
  );
}

// `beneficiary` present = edit mode (only category, narration and pause can change).
export default function BeneficiaryFormModal({ beneficiary, onClose, onSaved }) {
  const edit = Boolean(beneficiary);
  const queryClient = useQueryClient();
  const intent = useRef("save");
  const [accountName, setAccountName] = useState("");

  const { data: categories = [] } = useCategories();
  const { data: banksData, isLoading: banksLoading } = useQuery({
    queryKey: ["banks"],
    queryFn: beneficiaryService.getBanks,
    staleTime: 24 * 60 * 60 * 1000,
    enabled: !edit,
  });
  const banks = asList(banksData);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(edit ? beneficiaryEditSchema : beneficiarySchema),
    defaultValues: edit
      ? {
          categoryId: beneficiary.categoryId,
          narration: beneficiary.narration ?? "",
          paused: beneficiary.status === "paused",
        }
      : { bankCode: "", accountNumber: "", categoryId: "", narration: "" },
  });
  const bankCode = watch("bankCode");
  const accountNumber = watch("accountNumber");

  useEffect(() => {
    if (edit && !beneficiary.categoryId && categories.length) {
      const hit = categories.find((c) => c.name === beneficiary.category);
      if (hit) setValue("categoryId", hit.id);
    }
  }, [edit, beneficiary, categories, setValue]);

  const resolve = useMutation({
    mutationFn: beneficiaryService.resolve,
    onSuccess: (res) => setAccountName(res?.accountName ?? ""),
    onError: (error) => {
      setAccountName("");
      if (isKycBlocked(error)) return;
      const code = error.response?.data?.code;
      setError("accountNumber", {
        message: code === "ACCOUNT_NOT_FOUND" ? "We couldn't find this account" : getErrorMessage(error),
      });
    },
  });

  // Look the name up as soon as the 10th digit is typed.
  useEffect(() => {
    if (edit) return;
    setAccountName("");
    if (bankCode && /^\d{10}$/.test(accountNumber)) {
      clearErrors("accountNumber");
      resolve.mutate({ bankCode, accountNumber });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankCode, accountNumber, edit]);

  const save = useMutation({
    mutationFn: (payload) =>
      edit ? beneficiaryService.update(beneficiary.id, payload) : beneficiaryService.create(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries();
      toast.success(edit ? "Beneficiary updated" : "Beneficiary added");
      const saved = res?.beneficiary ?? res ?? {};
      onSaved({ ...saved, name: saved.accountName ?? saved.name ?? accountName }, intent.current);
    },
    onError: (error) => {
      const code = error.response?.data?.code;
      if (code === "BENEFICIARY_EXISTS") setError("accountNumber", { message: "You've already added this account" });
      else if (code === "ACCOUNT_NOT_FOUND") setError("accountNumber", { message: "We couldn't find this account" });
      else toast.error(getErrorMessage(error));
    },
  });

  const onSubmit = (v) => {
    if (edit) {
      save.mutate({
        categoryId: v.categoryId,
        narration: v.narration.trim() || null,
        status: v.paused ? "paused" : "active",
      });
      return;
    }
    save.mutate({
      bankCode: v.bankCode,
      accountNumber: v.accountNumber,
      categoryId: v.categoryId,
      ...(v.narration.trim() && { narration: v.narration.trim() }),
    });
  };

  const title = edit ? "Edit Beneficiary" : "Add Recipient/Beneficiary";

  return (
    <Modal bare size="max-w-[560px]" title={title} onClose={onClose}>
      <ModalHeader title={title} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 pb-6 pt-3">
        <div className="space-y-4">
          {edit ? (
            <div className="grid gap-3 rounded-xl border border-line bg-slate-50 p-4 sm:grid-cols-3">
              <ReadOnly label="Account name" value={beneficiary.name} />
              <ReadOnly label="Bank" value={beneficiary.bank} />
              <ReadOnly label="Account number" value={beneficiary.accountNumber} />
            </div>
          ) : (
            <>
              <Select label="Bank Name *" disabled={banksLoading} error={errors.bankCode?.message} {...register("bankCode")}>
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
                <Select label="Select Category" error={errors.categoryId?.message} {...register("categoryId")}>
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            </>
          )}

          {edit && (
            <Select label="Select Category" error={errors.categoryId?.message} {...register("categoryId")}>
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}

          <Input
            label="Payment Narration / Reference Note (optional)"
            placeholder="e.g., payment for rent"
            maxLength={100}
            error={errors.narration?.message}
            {...register("narration")}
          />

          {edit && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input type="checkbox" className="h-4 w-4 rounded border-line accent-brand-500" {...register("paused")} />
              Pause this beneficiary (splits will skip it)
            </label>
          )}
        </div>

        <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
          {edit ? (
            <>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                Save changes
              </Button>
            </>
          ) : (
            <>
              <Button
                type="submit"
                variant="outline"
                onClick={() => (intent.current = "save")}
                loading={save.isPending && intent.current === "save"}
                disabled={save.isPending}
              >
                Save
              </Button>
              <Button
                type="submit"
                onClick={() => (intent.current = "rule")}
                loading={save.isPending && intent.current === "rule"}
                disabled={save.isPending}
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