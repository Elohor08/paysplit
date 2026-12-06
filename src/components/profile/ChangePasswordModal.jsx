import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Modal from "../common/Modal";
import ModalHeader from "../common/ModalHeader";
import Button from "../common/Button";
import Input from "../forms/Input";
import { authService } from "../../services/authService";
import { replaceToken } from "../../utils/authStorage";
import getErrorMessage from "../../utils/getErrorMessage";
import { changePasswordSchema } from "../../utils/validation";

export default function ChangePasswordModal({ onClose }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: authService.changePassword,
    onSuccess: (data) => {
      // The server signs out other devices and sends a fresh token for this one.
      const token = data?.accessToken ?? data?.token;
      if (token) replaceToken("user", token);
      queryClient.invalidateQueries();
      toast.success("Password changed", { description: "Other devices have been signed out." });
      onClose();
    },
    onError: (error) => {
      const code = error.response?.data?.code;
      if (code === "INVALID_CURRENT_PASSWORD") {
        setError("currentPassword", { message: "That isn't your current password" });
      } else if (code === "PASSWORD_UNCHANGED") {
        setError("newPassword", { message: "Choose a password different from your current one" });
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  return (
    <Modal bare size="max-w-[480px]" title="Change password" onClose={onClose}>
      <ModalHeader
        title="Change password"
        subtitle="Use at least 8 characters with upper and lower case, a number and a symbol"
      />
      <form onSubmit={handleSubmit((v) => mutate(v))} noValidate className="px-6 pb-6 pt-3">
        <div className="space-y-4">
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register("currentPassword")}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>
        <div className="-mx-6 mt-6 grid grid-cols-2 gap-3 border-t border-line px-6 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            Change password
          </Button>
        </div>
      </form>
    </Modal>
  );
}