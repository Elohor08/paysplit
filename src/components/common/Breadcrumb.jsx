import { Link } from "react-router-dom";

// items: [{ label, to }]. The last item has no `to`.
export default function Breadcrumb({ items }) {
  return (
    <p className="mt-2 text-sm text-muted">
      {items.map((item, i) => (
        <span key={item.label}>
          {i > 0 && <span className="mx-1">/</span>}
          {item.to ? (
            <Link to={item.to} className="text-brand-500 hover:underline">
              {item.label}
            </Link>
          ) : (
            item.label
          )}
        </span>
      ))}
    </p>
  );
}