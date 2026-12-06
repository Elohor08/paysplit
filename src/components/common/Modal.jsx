import { useEffect } from "react";
import { X } from "lucide-react";
import Logo from "./Logo";

export default function Modal({
  title,
  subtitle,
  onClose,
  children,
  size = "max-w-md",
  bare = false,
}) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-md"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${size} rounded-2xl bg-white shadow-2xl ${
          bare ? "overflow-hidden" : "p-5 sm:p-6"
        }`}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 z-10 text-slate-500 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {!bare && (
          <div className="mb-5 flex flex-col items-center text-center">
            <Logo className="h-9 w-9" />
            {title && <h2 className="mt-3 text-xl font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}