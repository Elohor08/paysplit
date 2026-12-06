import { Loader2 } from "lucide-react";

const variants = {
  primary: "bg-brand-500 text-white hover:bg-brand-600",
  outline: "border border-line bg-white text-ink hover:bg-slate-50",
};

export default function Button({
  children,
  variant = "primary",
  loading = false,
  disabled,
  className = "",
  ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}