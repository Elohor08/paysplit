import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import Modal from "../../components/common/Modal";
import Button from "../../components/common/Button";
import Input from "../../components/forms/Input";
import VerifyEmailStep from "../../components/auth/VerifyEmailStep";
import SetPasswordStep from "../../components/auth/SetPasswordStep";
import WelcomeStep from "../../components/auth/WelcomeStep";
import { authService } from "../../services/authService";
import { saveSession } from "../../utils/authStorage";
import getErrorMessage from "../../utils/getErrorMessage";
import { signupSchema } from "../../utils/validation";

function DetailsStep({ onSuccess, onClose }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { firstName: "", lastName: "", email: "" },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: authService.signup,
    onSuccess: (_data, variables) => {
      toast.success("Verification code sent to your email");
      onSuccess(variables);
    },
    onError: (error) => {
      if (error.response?.status === 409) {
        setError("email", { message: "An account with this email already exists" });
      } else {
        toast.error(getErrorMessage(error));
      }
    },
  });

  return (
    <Modal title="Create an account" subtitle="Enter your email to create account" onClose={onClose}>
      <form onSubmit={handleSubmit((v) => mutate(v))} noValidate>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              placeholder="Enter first name"
              autoComplete="given-name"
              error={errors.firstName?.message}
              {...register("firstName")}
            />
            <Input
              label="Last Name"
              placeholder="Enter last name"
              autoComplete="family-name"
              error={errors.lastName?.message}
              {...register("lastName")}
            />
          </div>
          <Input
            label="Email address"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />
        </div>

        <div className="-mx-5 mt-5 border-t border-line px-5 pt-5 sm:-mx-6 sm:px-6">
          <Button type="submit" loading={isPending}>
            Confirm
          </Button>
          <p className="mt-3 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-brand-500 underline">
              Sign in
            </Link>
          </p>
        </div>
      </form>
    </Modal>
  );
}

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();

  // Login sends users with an unfinished signup straight to the code step.
  const resume = location.state?.step === "verify" && location.state?.email;

  const [step, setStep] = useState(resume ? "verify" : "details");
  const [account, setAccount] = useState({
    firstName: "",
    email: resume ? location.state.email : "",
  });
  const [setupToken, setSetupToken] = useState(null);
  const [welcomeName, setWelcomeName] = useState("");

  const close = () => navigate("/");

  if (step === "details") {
    return (
      <DetailsStep
        onClose={close}
        onSuccess={(values) => {
          setAccount({ firstName: values.firstName, email: values.email });
          setStep("verify");
        }}
      />
    );
  }

  if (step === "verify") {
    return (
      <VerifyEmailStep
        email={account.email}
        onClose={close}
        onVerified={(token) => {
          setSetupToken(token);
          setStep("password");
        }}
      />
    );
  }

  if (step === "password") {
    return (
      <SetPasswordStep
        setupToken={setupToken}
        onClose={close}
        onExpired={() => setStep("verify")}
        onDone={(data) => {
          const token = data.accessToken ?? data.token;
          saveSession({ role: "user", token, user: data.user, remember: false });
          setWelcomeName(data.user?.firstName ?? account.firstName);
          setStep("welcome");
        }}
      />
    );
  }

  return (
    <WelcomeStep
      firstName={welcomeName}
      onDashboard={() => navigate("/dashboard")}
      // TODO: point this at the KYC route once we build it.
      onKyc={() => navigate("/kyc")}
    />
  );
}