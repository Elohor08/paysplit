import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import Modal from "../common/Modal";
import Button from "../common/Button";
import Input from "../forms/Input";
import { authService } from "../../services/authService";
import getErrorMessage from "../../utils/getErrorMessage";
import { setPasswordSchema } from "../../utils/validation";

export default function SetPasswordStep({ setupToken, onDone, onExpired, onClose }) {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: authService.setPassword,
    onSuccess: (data) => {
      console.log("set password response:", data); // remove once confirmed
      onDone(data);
    },
    onError: (error) => {
      const status = error.response?.status;
      if (status === 401) {
        toast.error("Your session expired. Please verify your email again.");
        onExpired();
      } else if (status === 409) {
        toast.info("Password already set. Please log in.");
        navigate("/login");
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  return (
    <Modal
      title="Create a password"
      subtitle="Use at least 8 characters with upper and lower case, a number and a symbol"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit((v) => mutate({ ...v, setupToken }))} noValidate>
        <div className="space-y-4">
          <Input
            label="Password"
            type="password"
            placeholder="Create a password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Input
            label="Confirm password"
            type="password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>

        <div className="-mx-5 mt-5 border-t border-line px-5 pt-5 sm:-mx-6 sm:px-6">
          <Button type="submit" loading={isPending}>
            Confirm
          </Button>
        </div>
      </form>
    </Modal>
  );
}