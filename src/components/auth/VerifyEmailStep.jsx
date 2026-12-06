import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import Modal from "../common/Modal";
import Button from "../common/Button";
import OtpInput from "./OtpInput";
import { authService } from "../../services/authService";
import getErrorMessage from "../../utils/getErrorMessage";

export default function VerifyEmailStep({ email, onVerified, onClose }) {
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);

  // Tick the resend countdown down once a second.
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = useMutation({
    mutationFn: authService.verifyEmail,
    onSuccess: (data) => {
      console.log("verify response:", data); // remove once confirmed
      if (!data?.setupToken) return toast.error("Could not continue. Please try again.");
      onVerified(data.setupToken);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setCode("");
    },
  });

  const resend = useMutation({
    mutationFn: authService.resendEmailCode,
    onSuccess: (data) => {
      console.log("resend response:", data); // remove once confirmed
      setCooldown(data?.resendAvailableInSeconds ?? 0);
      toast.success(data?.message ?? "Verification code sent");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <Modal
      title="Please check your email"
      subtitle={`We've sent a code to ${email}`}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          verify.mutate({ email, code });
        }}
      >
        <div className="mt-6">
          <OtpInput value={code} onChange={setCode} disabled={verify.isPending} />
        </div>

        <p className="mt-3 text-center text-xs text-muted">
          Didn't get a code?{" "}
          {cooldown > 0 ? (
            <span>Resend in {cooldown}s</span>
          ) : (
            <button
              type="button"
              onClick={() => resend.mutate({ email })}
              disabled={resend.isPending}
              className="text-ink underline hover:text-brand-500 disabled:opacity-60"
            >
              Click to resend
            </button>
          )}
          .
        </p>

        <Button type="submit" className="mt-5" loading={verify.isPending} disabled={code.length < 6}>
          Verify email
        </Button>
      </form>
    </Modal>
  );
}