import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import Modal from "../../components/common/Modal";
import Button from "../../components/common/Button";
import Input from "../../components/forms/Input";
import OtpInput from "../../components/auth/OtpInput";
import { authService } from "../../services/authService";
import getErrorMessage from "../../utils/getErrorMessage";
import { setPasswordSchema } from "../../utils/validation";

const RESEND_SECONDS = 60;
const emailSchema = z.object({ email: z.string().trim().email("Enter a valid email address") });

function EmailStep({ onSent, onClose }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(emailSchema), defaultValues: { email: "" } });

  const { mutate, isPending } = useMutation({
    mutationFn: authService.forgotPassword,
    // The API answers the same way whether or not the email exists, so we always move on.
    onSuccess: (_data, { email }) => {
      toast.success("If that email has an account, we've sent it a reset code");
      onSent(email);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <Modal title="Forgot password" subtitle="Enter your email and we'll send you a code to reset your password" onClose={onClose}>
      <form onSubmit={handleSubmit((v) => mutate({ email: v.email.trim() }))} noValidate>
        <Input
          label="Email address"
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <div className="-mx-5 mt-5 border-t border-line px-5 pt-5 sm:-mx-6 sm:px-6">
          <Button type="submit" loading={isPending}>
            Send code
          </Button>
          <p className="mt-3 text-center text-sm text-muted">
            Remembered it?{" "}
            <Link to="/login" className="font-medium text-brand-500 underline">
              Sign in
            </Link>
          </p>
        </div>
      </form>
    </Modal>
  );
}

function CodeStep({ email, onVerified, onClose }) {
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = useMutation({
    mutationFn: authService.verifyResetCode,
    onSuccess: () => onVerified(),
    onError: (error) => {
      toast.error(error.response?.status === 401 ? "That code is wrong or has expired." : getErrorMessage(error));
      setCode("");
    },
  });

  const resend = useMutation({
    mutationFn: authService.forgotPassword,
    onSuccess: () => {
      setCooldown(RESEND_SECONDS);
      toast.success("We've sent a new code");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <Modal title="Please check your email" subtitle={`We've sent a reset code to ${email}`} onClose={onClose}>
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
          Verify code
        </Button>
      </form>
    </Modal>
  );
}

function NewPasswordStep({ email, onDone, onExpired, onClose }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(setPasswordSchema), defaultValues: { password: "", confirmPassword: "" } });

  const { mutate, isPending } = useMutation({
    mutationFn: authService.resetPassword,
    onSuccess: onDone,
    onError: (error) => {
      if (error.response?.status === 401) {
        toast.error("Your reset code expired. Please request a new one.");
        onExpired();
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  return (
    <Modal
      title="Set a new password"
      subtitle="Use at least 8 characters with upper and lower case, a number and a symbol"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit((v) => mutate({ email, newPassword: v.password }))} noValidate>
        <div className="space-y-4">
          <Input
            label="New password"
            type="password"
            placeholder="Create a new password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Input
            label="Confirm password"
            type="password"
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>
        <div className="-mx-5 mt-5 border-t border-line px-5 pt-5 sm:-mx-6 sm:px-6">
          <Button type="submit" loading={isPending}>
            Reset password
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// POST /auth/password/forgot -> /auth/password/verify-code -> /auth/password/reset
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const close = () => navigate("/");

  if (step === "code") {
    return <CodeStep email={email} onVerified={() => setStep("password")} onClose={close} />;
  }
  if (step === "password") {
    return (
      <NewPasswordStep
        email={email}
        onClose={close}
        onExpired={() => setStep("email")}
        onDone={() => {
          toast.success("Password reset. Sign in with your new password.");
          navigate("/login", { replace: true, state: { email } });
        }}
      />
    );
  }
  return (
    <EmailStep
      onClose={close}
      onSent={(value) => {
        setEmail(value);
        setStep("code");
      }}
    />
  );
}
