export default function PillTabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="inline-flex rounded-xl bg-slate-100 p-1">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={`rounded-lg px-3 py-1.5 text-sm ${
            value === t.key ? "bg-white font-medium text-ink shadow-sm" : "text-slate-500"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}