export default function StepShell({ title, desc, children }) {
  return (
    <div className="flex flex-1 flex-col">
      <h2 className="text-2xl font-medium text-ink sm:text-[28px]">{title}</h2>
      <p className="mt-1 text-sm text-muted sm:text-base">{desc}</p>
      <div className="mt-8 flex flex-1 flex-col">{children}</div>
    </div>
  );
}