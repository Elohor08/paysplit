import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

import Button from "../common/Button";
import Input from "../forms/Input";
import { userService } from "../../services/userService";
import { updateUser } from "../../utils/authStorage";
import getErrorMessage from "../../utils/getErrorMessage";
import { composePhone, splitPhone } from "../../utils/profileData";
import { personalDetailsSchema } from "../../utils/validation";

export default function PersonalDetails({ profile, countries, namesLocked }) {
  const queryClient = useQueryClient();

  // Only recomputed when the saved values change, so typing never gets reset.
  const defaults = useMemo(() => {
    const { dialCode, national } = splitPhone(profile.phone, countries);
    return {
      firstName: profile.firstName,
      lastName: profile.lastName,
      dialCode: dialCode || countries[0]?.dialCode || "+234",
      phone: national,
    };
  }, [profile.firstName, profile.lastName, profile.phone, countries]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(personalDetailsSchema), defaultValues: defaults });

  useEffect(() => {
    reset(defaults);
  }, [defaults, reset]);

  const { mutate, isPending } = useMutation({
    mutationFn: userService.update,
    onSuccess: (_res, body) => {
      updateUser("user", body);
      queryClient.invalidateQueries();
      toast.success("Profile updated");
    },
    onError: (error) => {
      const code = error.response?.data?.code;
      if (code === "NAME_LOCKED") {
        setError("firstName", { message: "Your name can't be changed after identity verification." });
      } else if (code === "INVALID_PHONE" || error.response?.status === 400) {
        setError("phone", { message: getErrorMessage(error) });
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  const onSubmit = (v) => {
    const body = {};
    if (!namesLocked) {
      if (v.firstName !== profile.firstName) body.firstName = v.firstName;
      if (v.lastName !== profile.lastName) body.lastName = v.lastName;
    }
    const phone = composePhone(v.dialCode, v.phone);
    if (phone && phone !== String(profile.phone ?? "").replace(/\s/g, "")) body.phoneNumber = phone;

    if (Object.keys(body).length === 0) {
      toast.info("There's nothing new to save.");
      return;
    }
    mutate(body);
  };

  const locked = namesLocked ? "bg-slate-50 text-muted" : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="rounded-2xl border border-line bg-white p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="First name" autoComplete="given-name" readOnly={namesLocked} className={locked} error={errors.firstName?.message} {...register("firstName")} />
        <Input label="Last name" autoComplete="family-name" readOnly={namesLocked} className={locked} error={errors.lastName?.message} {...register("lastName")} />

        <div>
          <Input label="Email address" name="email" type="email" readOnly value={profile.email} className="bg-slate-50 text-muted" />
        </div>

        <div>
          <label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-ink">
            Phone Number
          </label>
          <div
            className={`flex h-11 overflow-hidden rounded-lg border bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 ${
              errors.phone ? "border-red-500" : "border-line"
            }`}
          >
            <div className="relative border-r border-line">
              <select
                aria-label="Country code"
                className="h-full appearance-none bg-transparent pl-3.5 pr-8 text-sm text-ink outline-none"
                {...register("dialCode")}
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.dialCode}>
                    {c.dialCode}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            </div>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="345 567 4567"
              className="min-w-0 flex-1 px-3.5 text-sm text-ink outline-none placeholder:text-slate-400"
              {...register("phone")}
            />
          </div>
          {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
        </div>
      </div>

      {namesLocked && (
        <p className="mt-3 text-xs text-muted">Your name is locked because your identity has been verified.</p>
      )}

      <div className="mt-4 flex justify-end">
        <Button type="submit" loading={isPending} disabled={!isDirty} className="!h-11 !w-auto px-6">
          Save changes
        </Button>
      </div>
    </form>
  );
}