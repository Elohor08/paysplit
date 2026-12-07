import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import Modal from "../../components/common/Modal";
import Button from "../../components/common/Button";
import Input from "../../components/forms/Input";
import { authService } from "../../services/authService";
import { saveSession } from "../../utils/authStorage";
import getErrorMessage from "../../utils/getErrorMessage";
import { loginSchema } from "../../utils/validation";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: location.state?.email ?? "", password: "", rememberMe: false }, // prefilled after a password reset
  });

  const { mutate, isPending } = useMutation({
    mutationFn: authService.login,
    onSuccess: (data, variables) => {
      console.log("login response:", data); // remove once the shape is confirmed
      const token = data.accessToken ?? data.token;
      saveSession({ role: "user", token, user: data.user, remember: variables.rememberMe });
      toast.success("Welcome back!");
      navigate("/dashboard");
    },
    onError: (error, variables) => {
      const code = error.response?.data?.code;
      if (code === "ACCOUNT_SETUP_INCOMPLETE") {
        toast.info("Finish setting up your account. We've emailed you a new code.");
        navigate("/register", { state: { step: "verify", email: variables.email } });
        return;
      }
      toast.error(getErrorMessage(error));
    },
  });

  return (
    <Modal
      title="Welcome back!"
      subtitle="Please enter your details, to log in to your account"
      onClose={() => navigate("/")}
    >
      <form onSubmit={handleSubmit((values) => mutate(values))} noValidate>
        <div className="space-y-4">
          <Input
            label="Email"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />
        </div>

        <div className="mt-4 flex items-center justify-between text-xs">
          <label className="flex cursor-pointer items-center gap-2 text-ink">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line accent-brand-500"
              {...register("rememberMe")}
            />
            Remember for 30 days
          </label>
          <Link to="/forgot-password" className="text-brand-500 hover:underline">
            Forgot password
          </Link>
        </div>

        <div className="-mx-5 mt-5 border-t border-line px-5 pt-5 sm:-mx-6 sm:px-6">
          <Button type="submit" loading={isPending}>
            Confirm
          </Button>
          <p className="mt-3 text-center text-sm text-muted">
            Don't have an account?{" "}
            <Link to="/register" className="font-medium text-brand-500 underline">
              Create One
            </Link>
          </p>
        </div>
      </form>
    </Modal>
  );
}