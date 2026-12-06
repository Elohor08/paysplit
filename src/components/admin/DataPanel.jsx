import { useState } from "react";

import PillTabs from "../common/PillTabs";
import SearchBox from "../common/SearchBox";
import Pagination from "../transactions/Pagination";

const checkbox = "h-4 w-4 rounded border-line accent-brand-500";
const th = "px-4 py-3 text-left text-xs font-normal text-muted whitespace-nowrap";
const td = "px-4 py-4 text-sm text-ink align-middle";

// columns: [{ label, render(row), align? }]
// filters: [{ key, label }] with filterRow(row, filterKey) -> boolean
export default function DataPanel({
  title,
  rows,
  columns,
  getKey = (r) => r.id,
  filters,
  filterRow,
  searchText,
  noun = "entries",
  pageSize = 5,
  empty = "No results found",
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(filters?.[0]?.key);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());

  const q = query.trim().toLowerCase();
  const filtered = rows.filter(
    (r) => (!filterRow || filterRow(r, filter)) && (!q || searchText(r).toLowerCase().includes(q))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const allSelected = visible.length > 0 && visible.every((r) => selected.has(getKey(r)));

  const toggle = (key) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(visible.map(getKey)));

  return (
    <section className="rounded-2xl bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <h2 className="text-lg text-ink">{title}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
          />
          {filters && (
            <PillTabs
              tabs={filters}
              value={filter}
              onChange={(k) => {
                setFilter(k);
                setPage(1);
              }}
            />
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[860px]">
          <thead>
            <tr className="border-b border-line">
              <th className={`${th} w-12`}>
                <input type="checkbox" aria-label="Select all" checked={allSelected} onChange={toggleAll} className={checkbox} />
              </th>
              {columns.map((c) => (
                <th key={c.label} className={`${th} ${c.align === "right" ? "text-right" : ""}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-10 text-center text-sm text-muted">
                  {empty}
                </td>
              </tr>
            )}
            {visible.map((r) => (
              <tr key={getKey(r)} className="border-b border-line last:border-0">
                <td className={td}>
                  <input
                    type="checkbox"
                    aria-label="Select row"
                    checked={selected.has(getKey(r))}
                    onChange={() => toggle(getKey(r))}
                    className={checkbox}
                  />
                </td>
                {columns.map((c) => (
                  <td key={c.label} className={`${td} ${c.align === "right" ? "text-right" : ""}`}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 text-sm text-muted">
        <span>
          Showing {visible.length} of {filtered.length} {noun}
        </span>
        {totalPages > 1 && <Pagination page={current} totalPages={totalPages} onChange={setPage} />}
      </div>
    </section>
  );
}
