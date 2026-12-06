import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import Button from "../common/Button";
import Input from "../forms/Input";
import { formatPasswordDate } from "../../utils/profileData";
import { changePasswordSchema } from "../../utils/validation";

export default function AdminSecurityCard({ passwordUpdatedAt }) {
  const [updatedAt, setUpdatedAt] = useState(passwordUpdatedAt);
  const updated = updatedAt ? formatPasswordDate(updatedAt) : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async () => {
    // TODO(API): call the admin change-password endpoint with { currentPassword, newPassword, confirmPassword }.
    // On success, if the server returns a fresh token, call replaceToken("admin", token).
    // Map INVALID_CURRENT_PASSWORD -> setError("currentPassword"), PASSWORD_UNCHANGED -> setError("newPassword").
    await new Promise((r) => setTimeout(r, 400));
    setUpdatedAt(new Date().toISOString());
    reset();
    toast.success("Password changed");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="rounded-2xl border border-line bg-white p-4">
      <p className="text-base text-ink">Password</p>
      {updated && <p className="mt-0.5 text-sm text-muted">Last updated {updated}</p>}

      <div className="mt-4 space-y-4">
        <Input
          label="Current Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter current password"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="New Password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter new password"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <Input
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>
      </div>

      <Button
        type="submit"
        variant="outline"
        loading={isSubmitting}
        className="mt-4 !h-11 !w-auto rounded-xl !border-brand-500 px-5 !text-brand-500 hover:!bg-brand-50"
      >
        Change password
      </Button>
    </form>
  );
}
