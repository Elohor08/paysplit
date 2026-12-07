import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import Select from "../forms/Select";
import { salaryAccountService } from "../../services/salaryAccountService";
import getErrorMessage from "../../utils/getErrorMessage";
import { nigeriaIdSchema } from "../../utils/validation";

const ERRORS = {
  IDENTITY_NOT_FOUND: "We couldn't find a record for that number.",
  NAME_MISMATCH: "The name on that ID doesn't match your verified name.",
  DOB_MISMATCH: "The date of birth on that NIN doesn't match your profile.",
  ID_ALREADY_USED: "That ID is already linked to another account.",
  ATTEMPTS_EXCEEDED: "Too many attempts today. Please try again tomorrow.",
  SALARY_ACCOUNT_IDENTITY_NOT_NEEDED: "Your salary account doesn't need this any more.",
  PROVIDER_UNAVAILABLE: "Verification is unavailable right now. Please try again shortly.",
};

function IdentityModal({ onClose }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(nigeriaIdSchema), defaultValues: { method: "bvn", idNumber: "" } });

  const { mutate, isPending } = useMutation({
    mutationFn: salaryAccountService.addIdentity,
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Thanks! We're issuing your salary account now.");
      onClose();
    },
    onError: (error) => {
      const code = error.response?.data?.code;
      const message = ERRORS[code] ?? getErrorMessage(error);
      if (["IDENTITY_NOT_FOUND", "NAME_MISMATCH", "DOB_MISMATCH", "ID_ALREADY_USED"].includes(code)) {
        setError("idNumber", { message });
      } else {
        toast.error(message);
        if (code === "SALARY_ACCOUNT_IDENTITY_NOT_NEEDED") {
          queryClient.invalidateQueries({ queryKey: ["salary-account"] });
          onClose();
        }
      }
    },
  });

  return (
    <Modal bare size="max-w-[440px]" title="Add BVN or NIN" onClose={onClose}>
      <ModalHeader
        title="Add your BVN or NIN"
        subtitle="Your bank needs a BVN or NIN to open your salary account. We check it against your verified name."
      />
      <form onSubmit={handleSubmit((v) => mutate(v))} noValidate className="px-6 pb-6 pt-3">
        <div className="space-y-4">
          <Select label="ID type" error={errors.method?.message} {...register("method")}>
            <option value="bvn">BVN</option>
            <option value="nin">NIN</option>
          </Select>
          <Input
            label="ID number"
            inputMode="numeric"
            maxLength={11}
            placeholder="11-digit number"
            error={errors.idNumber?.message}
            {...register("idNumber")}
          />
        </div>
        <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            Submit
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// Shown when GET /salary-account says actionRequired: "add_bvn_or_nin".
export default function SalaryAccountIdentityBanner() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mb-4 flex flex-col gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <div>
            <p className="font-medium text-amber-800">Action needed on your salary account</p>
            <p className="text-sm text-ink">Add your BVN or NIN so we can finish opening your salary account.</p>
          </div>
        </div>
        <Button className="!h-11 !w-auto shrink-0 px-5" onClick={() => setOpen(true)}>
          Add BVN or NIN
        </Button>
      </div>
      {open && <IdentityModal onClose={() => setOpen(false)} />}
    </>
  );
}
