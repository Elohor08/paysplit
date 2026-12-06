import { useRef } from "react";

export default function OtpInput({ value, onChange, length = 6, disabled = false, hasError = false }) {
  const refs = useRef([]);

  const focus = (i) => refs.current[Math.max(0, Math.min(i, length - 1))]?.focus();
  const removeAt = (i) => value.slice(0, i) + value.slice(i + 1);

  const handleChange = (i, e) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (!digits) return;
    const next = (value.slice(0, i) + digits + value.slice(i + 1)).slice(0, length);
    onChange(next);
    focus(i + digits.length);
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[i]) {
        onChange(removeAt(i));
      } else if (i > 0) {
        onChange(removeAt(i - 1));
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") focus(i - 1);
    else if (e.key === "ArrowRight") focus(i + 1);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    onChange(digits);
    focus(digits.length);
  };

  return (
    <div className="flex justify-center gap-2" onPaste={handlePaste}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={value[i] ?? ""}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Digit ${i + 1}`}
          className={`h-11 w-11 rounded-lg border bg-white text-center text-lg font-medium text-ink outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 sm:h-[52px] sm:w-[52px] ${
            hasError ? "border-red-500" : "border-line"
          }`}
        />
      ))}
    </div>
  );
}