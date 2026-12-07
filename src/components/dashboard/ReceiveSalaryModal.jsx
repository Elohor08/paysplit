import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import { salaryAccountService } from "../../services/salaryAccountService";
import getErrorMessage from "../../utils/getErrorMessage";
import { toKobo } from "../../utils/money";

const schema = z.object({
  amount: z.string().trim().min(1, "Enter an amount").refine((v) => toKobo(v) > 0, "Enter a valid amount"),
  sender: z.string().max(80, "Too long"),
});

// defaultAmount is in naira (a string), defaultSender is the employer name.
export default function ReceiveSalaryModal({ defaultAmount = "", defaultSender = "", onClose }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { amount: defaultAmount, sender: defaultSender } });

  const { mutate, isPending } = useMutation({
    mutationFn: salaryAccountService.simulateCredit,
    onSuccess: (res) => {
      queryClient.invalidateQueries();
      // The local engine reports how many splits ran; the API response may not say.
      const splits = res?.splits;
      toast.success(
        splits > 0
          ? "Salary received and split by your rules."
          : splits === 0
            ? "Salary received. Press Run Now to split it."
            : "Salary received."
      );
      onClose();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const onSubmit = (v) =>
    mutate({ amount: toKobo(v.amount), ...(v.sender.trim() && { senderName: v.sender.trim() }), narration: "Salary" });

  return (
    <Modal bare size="max-w-[440px]" title="Simulate salary" onClose={onClose}>
      <ModalHeader
        title="Simulate salary"
        subtitle="Sends a test salary credit to your salary account (dev/QA). Your split rules run if it's at least half your monthly salary."
      />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 pb-6 pt-3">
        <div className="space-y-4">
          <Input
            label="Amount (₦)"
            inputMode="decimal"
            placeholder="e.g ₦850,000"
            error={errors.amount?.message}
            {...register("amount")}
          />
          <Input label="From" placeholder="e.g Talent Nation" error={errors.sender?.message} {...register("sender")} />
        </div>
        <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            Send salary
          </Button>
        </div>
      </form>
    </Modal>
  );
}