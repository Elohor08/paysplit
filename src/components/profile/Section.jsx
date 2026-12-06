export default function Section({ title, children }) {
  return (
    <section>
      <h2 className="px-3 pb-2 pt-4 text-lg text-ink">{title}</h2>
      {children}
    </section>
  );
}