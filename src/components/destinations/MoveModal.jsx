import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import { walletService } from "../../services/walletService";
import getErrorMessage from "../../utils/getErrorMessage";
import { formatNairaSmart, toKobo } from "../../utils/money";

const schema = z.object({
  amount: z.string().trim().min(1, "Enter an amount").refine((v) => toKobo(v) > 0, "Enter a valid amount"),
});

export default function MoveModal({ wallet, onClose }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { amount: "" } });

  const { mutate, isPending } = useMutation({
    mutationFn: (payload) => walletService.move(wallet.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Funds moved to your salary account");
      onClose();
    },
    onError: (error) => {
      if (error.response?.data?.code === "INSUFFICIENT_BALANCE") {
        setError("amount", { message: "That's more than the wallet's available balance." });
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  const onSubmit = (v) => {
    const kobo = toKobo(v.amount);
    if (kobo > wallet.balance) {
      setError("amount", { message: `You can move up to ${formatNairaSmart(wallet.balance)}` });
      return;
    }
    mutate({ amount: kobo });
  };

  return (
    <Modal bare size="max-w-[440px]" title="Move funds" onClose={onClose}>
      <ModalHeader title="Move to Salary Account" subtitle={`Available in ${wallet.name}: ${formatNairaSmart(wallet.balance)}`} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="px-6 pb-6 pt-3">
        <Input
          label="Amount (₦)"
          inputMode="decimal"
          placeholder="e.g ₦50,000"
          error={errors.amount?.message}
          {...register("amount")}
        />
        <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            Move
          </Button>
        </div>
      </form>
    </Modal>
  );
}