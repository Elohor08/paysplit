import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import StepShell from "./StepShell";
import FileDropzone from "./FileDropzone";
import Button from "../common/Button";
import Input from "../forms/Input";
import { kycService } from "../../services/kycService";
import getErrorMessage from "../../utils/getErrorMessage";
import { nigeriaIdSchema } from "../../utils/validation";

const MAX_BYTES = 2 * 1024 * 1024;

function checkFile(file) {
  if (!["image/png", "image/jpeg"].includes(file.type)) return "Use a PNG or JPG image";
  if (file.size > MAX_BYTES) return "File must be 2MB or smaller";
  return "";
}

function RegionCard({ selected, title, caption, onClick }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`flex items-start justify-between rounded-xl border px-3.5 py-3 text-left transition-colors ${
        selected ? "border-ink ring-1 ring-ink" : "border-line"
      }`}
    >
      <span>
        <span className="block text-sm font-medium text-ink">{title}</span>
        <span className="block text-xs text-muted">{caption}</span>
      </span>
      <span
        className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border ${
          selected ? "border-ink" : "border-line"
        }`}
      >
        {selected && <span className="h-2.5 w-2.5 rounded-full bg-ink" />}
      </span>
    </button>
  );
}

function Segmented({ options, value, onChange }) {
  return (
    <div role="tablist" className="inline-flex rounded-xl bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3.5 py-2 text-sm transition-colors ${
            value === o.value ? "bg-white font-medium text-ink shadow-sm" : "text-slate-500"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function NigeriaForm({ onVerified }) {
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(nigeriaIdSchema),
    defaultValues: { method: "bvn", idNumber: "" },
  });
  const method = watch("method");

  const { mutate, isPending } = useMutation({
    mutationFn: kycService.verifyNigeria,
    onSuccess: (_data, vars) => onVerified({ label: vars.method.toUpperCase() }),
    onError: (error) => setError("idNumber", { message: getErrorMessage(error) }),
  });

  return (
    <form onSubmit={handleSubmit((v) => mutate(v))} noValidate className="mt-6 flex flex-1 flex-col">
      <p className="mb-2 text-xs font-medium text-ink">Select Identity Verification Method *</p>
      <Segmented
        value={method}
        onChange={(v) => {
          setValue("method", v);
          clearErrors("idNumber");
        }}
        options={[
          { value: "bvn", label: "Bank Verification Number (BVN)" },
          { value: "nin", label: "National ID (NIN)" },
        ]}
      />

      <div className="mt-3">
        <Input
          type="text"
          inputMode="numeric"
          maxLength={11}
          placeholder="e.g., 22234918239"
          autoComplete="off"
          aria-label={method === "bvn" ? "BVN" : "NIN"}
          error={errors.idNumber?.message}
          className="h-[60px]"
          {...register("idNumber")}
        />
        <p className="mt-2 text-xs leading-relaxed text-muted">
          {method === "bvn" && "Dial *565*0# on your registered mobile number to check BVN. "}
          Your identifier is strictly encrypted and transmitted via secure TLS to the approved
          verification provider. It is never logged in plaintext.
        </p>
      </div>

      <div className="mt-auto pt-8">
        <Button type="submit" className="h-[60px]" loading={isPending}>
          Verify {method.toUpperCase()}
        </Button>
      </div>
    </form>
  );
}

function InternationalForm({ onVerified }) {
  const [docType, setDocType] = useState("passport");
  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [frontError, setFrontError] = useState("");
  const [backError, setBackError] = useState("");

  const { mutate, isPending } = useMutation({
    mutationFn: kycService.verifyInternational,
    onSuccess: () => onVerified({ label: docType === "passport" ? "passport" : "driver's license" }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const pick = (setFile, setErr) => (file) => {
    const msg = checkFile(file);
    setErr(msg);
    setFile(msg ? null : file);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!front) {
      setFrontError("Upload the front of your document");
      return;
    }
    mutate({ documentType: docType, front, back });
  };

  return (
    <form onSubmit={submit} className="mt-6 flex flex-1 flex-col">
      <p className="mb-2 text-xs font-medium text-ink">Select Identity Verification Method *</p>
      <Segmented
        value={docType}
        onChange={(v) => {
          setDocType(v);
          setBack(null);
          setBackError("");
        }}
        options={[
          { value: "passport", label: "Passport" },
          { value: "drivers_license", label: "Driver's License" },
        ]}
      />

      <div className="mt-3 space-y-4">
        <FileDropzone
          label={docType === "drivers_license" ? "Front of document" : undefined}
          file={front}
          onSelect={pick(setFront, setFrontError)}
          error={frontError}
        />
        {docType === "drivers_license" && (
          <FileDropzone
            label="Back of document (if it has one)"
            file={back}
            onSelect={pick(setBack, setBackError)}
            error={backError}
          />
        )}
      </div>

      <div className="mt-auto pt-8">
        <Button type="submit" className="h-[60px]" loading={isPending}>
          Submit for verification
        </Button>
      </div>
    </form>
  );
}

export default function IdentityStep({ onVerified, defaultRegion = "nigeria" }) {
  const [region, setRegion] = useState(defaultRegion);

  return (
    <StepShell
      title="Select Verification Region"
      desc="Provide government identification credentials corresponding to your country."
    >
      <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
        <RegionCard
          selected={region === "nigeria"}
          title="Nigeria Identity"
          caption="BVN + NIN"
          onClick={() => setRegion("nigeria")}
        />
        <RegionCard
          selected={region === "international"}
          title="International ID"
          caption="Passport / Driver's License"
          onClick={() => setRegion("international")}
        />
      </div>

      {region === "nigeria" ? (
        <NigeriaForm onVerified={onVerified} />
      ) : (
        <InternationalForm onVerified={onVerified} />
      )}
    </StepShell>
  );
}