import { useRef, useState } from "react";
import { Upload } from "lucide-react";

export default function FileDropzone({ label, file, onSelect, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const open = () => inputRef.current?.click();

  return (
    <div>
      {label && <p className="mb-1.5 text-xs font-medium text-ink">{label}</p>}
      <div
        role="button"
        tabIndex={0}
        onClick={open}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && open()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onSelect(f);
        }}
        className={`flex min-h-[125px] cursor-pointer flex-col items-center justify-center rounded-xl border px-4 py-6 text-center transition-colors ${
          dragging ? "border-brand-500 bg-brand-50" : error ? "border-red-500" : "border-line hover:bg-slate-50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onSelect(f);
            e.target.value = "";
          }}
        />
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-ink">
          <Upload className="h-5 w-5" />
        </span>
        {file ? (
          <p className="mt-3 max-w-full truncate text-sm font-medium text-ink">{file.name}</p>
        ) : (
          <p className="mt-3 text-sm text-muted">
            <span className="font-medium text-ink">Click to upload</span> or drag and drop
          </p>
        )}
        <p className="mt-1 text-[11px] text-muted">PNG, JPG (up to 2MB)</p>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}