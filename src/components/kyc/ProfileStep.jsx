import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import StepShell from "./StepShell";
import Button from "../common/Button";
import Select from "../forms/Select";
import { kycService } from "../../services/kycService";
import getErrorMessage from "../../utils/getErrorMessage";
import { profileSchema } from "../../utils/validation";

export default function ProfileStep({ onDone }) {
  const { data: countries = [], isLoading, isError } = useQuery({
    queryKey: ["kyc-countries"],
    queryFn: kycService.getCountries,
    staleTime: Infinity,
  });

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { country: "", phone: "" },
  });

  const countryCode = watch("country");
  const selected = countries.find((c) => c.code === countryCode);

  // Preselect Nigeria once the list arrives.
  useEffect(() => {
    if (countries.length && !countryCode) {
      setValue("country", (countries.find((c) => c.code === "NG") ?? countries[0]).code);
    }
  }, [countries, countryCode, setValue]);

  const { mutate, isPending } = useMutation({
    mutationFn: kycService.updateProfile,
    onSuccess: () => onDone({ region: selected?.region ?? "nigeria" }),
    onError: (error) => {
      if (error.response?.status === 400) {
        setError("phone", { message: getErrorMessage(error) });
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  const onSubmit = (v) => {
    const dial = selected.dialCode.replace("+", "");
    let digits = v.phone.replace(/\D/g, "");
    if (digits.startsWith(dial)) digits = digits.slice(dial.length); // don't add the code twice
    digits = digits.replace(/^0+/, "");
    mutate({ countryCode: selected.code, phoneNumber: `+${dial}${digits}` });
  };

  return (
    <StepShell
      title="Profile Basics"
      desc="Select your operating region and default currency for salary processing."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col">
        <div className="space-y-5">
          <Select label="Country" error={errors.country?.message} disabled={isLoading} {...register("country")}>
            {isLoading ? <option value="">Loading countries…</option> : <option value="">Select country</option>}
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </Select>
          {isError && <p className="-mt-3 text-xs text-red-600">Couldn't load countries. Refresh to try again.</p>}

          <div>
            <label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-ink">
              Mobile Phone Number
            </label>
            <div
              className={`flex h-12 overflow-hidden rounded-lg border bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 ${
                errors.phone ? "border-red-500" : "border-line"
              }`}
            >
              <span className="flex w-20 items-center justify-center border-r border-line text-sm text-ink">
                {selected?.dialCode ?? "—"}
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="803 456 7890"
                className="min-w-0 flex-1 px-3.5 text-sm text-ink outline-none placeholder:text-slate-400"
                {...register("phone")}
              />
            </div>
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
          </div>
        </div>

        <div className="mt-auto pt-8">
          <Button type="submit" className="h-[60px]" loading={isPending} disabled={!selected}>
            Continue
          </Button>
        </div>
      </form>
    </StepShell>
  );
}