import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, EyeOff, Globe } from "lucide-react";

import Logo from "../../components/common/Logo";
import Button from "../../components/common/Button";
import { adminService } from "../../services/adminService";
import { saveSession } from "../../utils/authStorage";
import getErrorMessage from "../../utils/getErrorMessage";

const inputBase =
  "h-[60px] w-full rounded-xl border bg-white px-4 text-sm text-ink outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20";

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});

  const { mutate, isPending } = useMutation({
    mutationFn: adminService.login,
    onSuccess: (data, variables) => {
      console.log("admin login response:", data); // remove once the shape is confirmed
      const token = data.accessToken ?? data.token;
      saveSession({ role: "admin", token, user: data.user, remember: variables.rememberMe });
      toast.success("Welcome back!");
      navigate(location.state?.from?.pathname ?? "/admin/dashboard", { replace: true });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const onSubmit = (e) => {
    e.preventDefault();

    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Enter a valid email address";
    if (password.length < 6) next.password = "Password must be at least 6 characters";
    setErrors(next);
    if (Object.keys(next).length) return;

    mutate({ email: email.trim(), password, rememberMe: remember });
  };

  return (
    <div className="flex min-h-svh flex-col bg-white font-sans text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex h-[62px] max-w-[1440px] items-center px-4 sm:px-9">
          <Link to="/admin/login" className="flex items-center gap-2.5">
            <Logo variant="brand" className="h-[26px] w-[26px]" />
            <span className="text-[15px] font-medium">Paysplit</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <form onSubmit={onSubmit} noValidate className="w-full max-w-[492px]">
          <h1 className="text-center text-2xl font-medium text-ink">Welcome back!</h1>
          <p className="mt-1 text-center text-sm text-muted">
            Please enter your details, to log in to your account
          </p>

          <div className="mt-8">
            <label htmlFor="admin-email" className="mb-2 block text-sm text-ink">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputBase} ${errors.email ? "border-red-500" : "border-line"}`}
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>

          <div className="mt-5">
            <label htmlFor="admin-password" className="mb-2 block text-sm text-ink">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputBase} pr-12 ${errors.password ? "border-red-500" : "border-line"}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-ink">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-line"
              />
              Remember for 30 days
            </label>
            <button type="button" className="text-brand-500 hover:underline">
              Forgot password
            </button>
          </div>

          <div className="mt-5 border-t border-line pt-6">
            <Button type="submit" loading={isPending} className="h-[60px]">
              Confirm
            </Button>
          </div>
        </form>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs sm:px-9">
          <p className="flex flex-wrap items-center gap-3">
            <span className="text-ink">Paysplit 2026</span>
            <a href="#" className="text-muted underline">
              Terms of Use
            </a>
            <a href="#" className="text-muted underline">
              Privacy Policy
            </a>
          </p>
          <p className="flex items-center gap-2 text-ink">
            <Globe className="h-4 w-4 text-muted" />
            English
            <span className="text-muted underline">United States</span>
          </p>
        </div>
      </footer>
    </div>
  );
}