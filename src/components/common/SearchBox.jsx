import { Search } from "lucide-react";

export default function SearchBox({ value, onChange }) {
  return (
    <label className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm text-muted focus-within:border-brand-500">
      <Search className="h-4 w-4" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search"
        aria-label="Search"
        className="w-32 bg-transparent text-ink outline-none placeholder:text-muted"
      />
    </label>
  );
}