import { find, list, num, text } from "./dashboardData";
import { formatNairaSmart } from "./money";

export function normalizeRuleRow(r = {}) {
  const type = String(r.destinationType ?? r.destination?.type ?? "").toLowerCase();
  const name = text(r.destinationName ?? r.destination);
  const bank = text(r.bankName ?? r.destination?.bankName);
  const method = String(r.method ?? "fixed").toLowerCase();

  return {
    id: r.id,
    name: r.name ?? "Rule",
    priority: num(r.priority) || 10,
    method,
    value: num(r.value),
    status: String(r.status ?? "active").toLowerCase(),
    createdAt: r.createdAt ?? r.date ?? null,
    destinationType: type || "wallet",
    destinationId: r.walletId ?? r.beneficiaryId ?? r.destinationId ?? r.destination?.id ?? "",
    destinationName: name,
    destinationLabel:
      r.destinationLabel ?? (type === "wallet" ? `${name} (wallet)` : bank ? `${name} (${bank})` : name),
    allocatedThisMonth: num(r.allocatedThisMonth ?? r.allocatedMonth ?? r.allocated),
  };
}

export function normalizeRulePage(raw) {
  const rows = list(raw, ["rules"]).map(normalizeRuleRow);
  const total = raw?.total ?? raw?.meta?.total ?? raw?.pagination?.total ?? raw?.totalItems ?? rows.length;
  return { rows, total: num(total) };
}

// 50000 kobo-fixed -> "₦50,000", percentage -> "15%"
export const methodLabel = (r) => (r.method === "percentage" ? `${r.value}%` : formatNairaSmart(r.value));

export function normalizeRuleSummary(raw) {
  const d = raw ?? {};
  const salary = num(find(d, ["monthlySalary", "salaryBaseline", "baseline", "monthlyAmount", "salary"]));
  const allocated = num(find(d, ["totalAllocated", "allocated"]));
  const remainder =
    num(find(d, ["remainder", "spendRemainder", "remaining", "unallocated"])) || Math.max(salary - allocated, 0);
  const percent = find(d, ["percentOfSalary", "percent", "allocationPercent"]);

  const rawSegments = find(d, ["segments", "bar", "allocationBar", "breakdown"]);
  const segments = (Array.isArray(rawSegments) ? rawSegments : []).map((s, i) => {
    const amount = num(s.amount ?? s.value ?? s.allocated);
    return {
      id: s.id ?? i,
      name: text(s.name ?? s.label ?? s.destinationName) || `Rule ${i + 1}`,
      amount,
      percent: s.percent != null ? num(s.percent) : salary ? (amount / salary) * 100 : 0,
    };
  });

  return {
    salary,
    allocated,
    remainder,
    percent: percent != null ? Math.round(num(percent)) : salary ? Math.round((allocated / salary) * 100) : 0,
    segments,
  };
}