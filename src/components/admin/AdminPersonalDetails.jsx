import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

import Button from "../common/Button";
import Input from "../forms/Input";
import { adminService } from "../../services/adminService";
import { updateUser } from "../../utils/authStorage";
import getErrorMessage from "../../utils/getErrorMessage";
import { composePhone, splitPhone } from "../../utils/profileData";
import { personalDetailsSchema } from "../../utils/validation";

// Dial codes offered for the admin's phone number.
export const ADMIN_COUNTRIES = [
  { code: "NG", dialCode: "+234" },
  { code: "GH", dialCode: "+233" },
  { code: "KE", dialCode: "+254" },
  { code: "ZA", dialCode: "+27" },
  { code: "GB", dialCode: "+44" },
  { code: "US", dialCode: "+1" },
];

export default function AdminPersonalDetails({ profile, countries = ADMIN_COUNTRIES }) {
  const defaults = useMemo(() => {
    const { dialCode, national } = splitPhone(profile.phone, countries);
    return {
      firstName: profile.firstName,
      lastName: profile.lastName,
      dialCode: dialCode || countries[0].dialCode,
      phone: national,
    };
  }, [profile.firstName, profile.lastName, profile.phone, countries]);

  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ resolver: zodResolver(personalDetailsSchema), defaultValues: defaults });

  useEffect(() => {
    reset(defaults);
  }, [defaults, reset]);

  const onSubmit = async (v) => {
    const body = {};
    if (v.firstName !== profile.firstName) body.firstName = v.firstName;
    if (v.lastName !== profile.lastName) body.lastName = v.lastName;
    const phone = composePhone(v.dialCode, v.phone);
    if (phone && phone !== String(profile.phone ?? "").replace(/\s/g, "")) body.phoneNumber = phone;

    if (Object.keys(body).length === 0) {
      toast.info("There's nothing new to save.");
      return;
    }
    try {
      const saved = await adminService.updateMe(body);
      updateUser("admin", { ...body, ...saved }); // header shows the new name straight away
      await queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
      toast.success("Profile updated");
      reset(v);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="rounded-2xl border border-line bg-white p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="First name" autoComplete="given-name" error={errors.firstName?.message} {...register("firstName")} />
        <Input label="Last name" autoComplete="family-name" error={errors.lastName?.message} {...register("lastName")} />

        <Input label="Email address" name="email" type="email" readOnly value={profile.email} className="bg-slate-50 text-muted" />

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

      {isDirty && (
        <div className="mt-4 flex justify-end">
          <Button type="submit" loading={isSubmitting} className="!h-11 !w-auto px-6">
            Save changes
          </Button>
        </div>
      )}
    </form>
  );
}
