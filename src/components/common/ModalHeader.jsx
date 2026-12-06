export default function ModalHeader({ title, subtitle }) {
  return (
    <div className="bg-gradient-to-b from-slate-100 to-white px-6 pb-3 pt-6 text-center">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
    </div>
  );
}