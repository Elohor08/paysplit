import DataPanel from "./DataPanel";
import { naira } from "../../utils/adminData";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
];

export default function UserSplitTab({ rules }) {
  const columns = [
    {
      label: "Rule Name",
      render: (r) => (
        <span>
          {r.name}
          {r.status === "paused" && (
            <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-600">Paused</span>
          )}
        </span>
      ),
    },
    { label: "Destination", render: (r) => r.destination },
    { label: "Method", render: (r) => <span className="whitespace-nowrap">{r.method}</span> },
    { label: "Date Created", render: (r) => <span className="whitespace-nowrap">{r.created}</span> },
    {
      label: "Allocated This Month",
      render: (r) => <span className="whitespace-nowrap font-medium">{naira(r.allocated)}</span>,
    },
  ];

  return (
    <DataPanel
      title="All Split Rules"
      rows={rules}
      columns={columns}
      filters={FILTERS}
      filterRow={(r, f) => f === "all" || r.status === f}
      searchText={(r) => `${r.name} ${r.destination}`}
      noun="rules"
      empty="No split rules yet"
    />
  );
}
