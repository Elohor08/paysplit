import { isKycApproved } from "./kycGate";

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const text = (v) => (v && typeof v === "object" ? v.name ?? "" : v ?? "");

// First value for any of the keys, looking inside nested objects too.
function find(obj, keys, depth = 0) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj) || depth > 4) return undefined;
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  for (const v of Object.values(obj)) {
    const hit = find(v, keys, depth + 1);
    if (hit !== undefined) return hit;
  }
  return undefined;
}
const section = (obj, keys) => {
  const v = find(obj, keys);
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
};
const money = (obj, keys) => {
  const v = find(obj, keys);
  return num(v && typeof v === "object" ? find(v, ["amount", "total", "value"]) : v);
};
const list = (raw, keys = []) => {
  if (Array.isArray(raw)) return raw;
  for (const k of [...keys, "items", "data", "results"]) if (Array.isArray(raw?.[k])) return raw[k];
  return [];
};

/* ---------- display helpers ---------- */
export function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
}
export function longDate(date = new Date()) {
  return {
    weekday: date.toLocaleDateString("en-US", { weekday: "long" }),
    rest: `${date.toLocaleDateString("en-US", { month: "long" })} ${ordinal(date.getDate())}, ${date.getFullYear()}`,
  };
}
export function formatDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
// "Nov 21, 2025 | 12:00PM"
export function formatDateTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "");
  return `${date} | ${time}`;
}
// "Oct 25, 2026 at 09:00 AM"
export function formatDateTimeLong(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }).replace(/\s/g, " ");
  return `${date} at ${time}`;
}
export const maskAccount = (n) => (n ? `*****${String(n).slice(-4)}` : null);

export function bucketLabel(label) {
  const s = String(label ?? "");
  const d = new Date(s);
  if (!/^\d{4}-\d{2}/.test(s) || Number.isNaN(d.getTime())) return s;
  return /^\d{4}-\d{2}-\d{2}/.test(s)
    ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    : `${d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })} ${String(d.getUTCFullYear()).slice(2)}`;
}

// "2026-12-05" -> "December 05, 2026", "2026-12" -> "December 2026"
export function bucketTitle(label) {
  const s = String(label ?? "");
  const d = new Date(s);
  if (!/^\d{4}-\d{2}/.test(s) || Number.isNaN(d.getTime())) return s;
  return /^\d{4}-\d{2}-\d{2}/.test(s)
    ? d.toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric", timeZone: "UTC" })
    : d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

// Round the chart's top value up so the axis labels are clean (always 3 equal steps).
export function niceMax(value) {
  const target = (value || 0) / 3 || 2000000;
  const pow = 10 ** Math.floor(Math.log10(target));
  const n = target / pow;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
  return step * 3;
}

/* ---------- normalizers (the only place that guesses field names) ---------- */
export function normalizeSummary(raw) {
  const d = raw ?? {};
  const alloc = section(d, ["splitAllocation", "allocation"]);
  const wal = section(d, ["totalInWallets", "walletsTotal", "wallets"]);
  const next = section(d, ["nextSplitRun", "nextSplit", "nextRun"]);
  const part = section(d, ["partition", "salaryPartition"]);
  const status = String(find(next, ["fundStatus", "status"]) ?? "");

  return {
    balance: money(d, ["balance", "availableBalance", "salaryAccountBalance"]),
    allocation: {
      total: money(alloc, ["total", "amount", "totalAllocated", "allocated"]) || money(d, ["totalAllocated"]),
      rules: num(find(alloc, ["rules", "rulesCount", "activeRules", "running"])),
      percent: find(alloc, ["percentOfSalary", "percent", "rate"]),
    },
    wallets: {
      total: money(wal, ["total", "amount", "totalBalance"]) || money(d, ["totalInWallets", "walletsTotal"]),
      active: num(find(wal, ["active", "activeCount", "count"])),
      targets: num(find(wal, ["targets", "targetCount", "withTargets"])),
    },
    nextRun: {
      date: find(next, ["date", "nextRunDate", "expectedDate"]) ?? null,
      available: /^(available|ready|true)$/i.test(status),
    },
    partition: {
      salary: money(part, ["salary", "monthlySalary", "baseline"]),
      remaining: money(part, ["remaining", "salaryRemaining", "remainder"]),
      percentLeft: find(part, ["percentLeft", "remainingPercent", "percentRemaining"]),
      wallets: money(part, ["wallets", "walletsTotal", "toWallets"]),
      beneficiaries: money(part, ["beneficiaries", "beneficiariesTotal", "toBeneficiaries"]),
    },
  };
}

export function normalizeAccount(raw) {
  const d = raw ?? {};
  const first = Array.isArray(d.accountNumbers)
    ? d.accountNumbers[0]
    : Array.isArray(d.accounts)
    ? d.accounts[0]
    : d;
  return {
    status: d.status,
    balance: money(d, ["balance", "availableBalance"]),
    number: text(find(first, ["accountNumber", "number"])) || null,
    name: text(find(first, ["accountName", "name"])) || null,
    bank: text(find(first, ["bankName", "bank"])) || null,
    // e.g. "add_bvn_or_nin": the account can't be issued until the user adds a BVN or NIN.
    actionRequired: d.actionRequired ?? null,
  };
}

export function normalizeWallets(raw) {
  return list(raw, ["wallets"]).map((w) => ({
    id: w.id,
    name: w.name ?? "Wallet",
    category: text(w.category) || text(w.categoryName),
    balance: num(w.balance ?? w.availableBalance),
    accent: w.accentColor ?? "blue",
  }));
}

export function normalizeTransactionRow(t) {
  const amount = num(t.signedAmount ?? t.amount);
  const raw = String(t.type ?? t.kind ?? t.destinationType ?? "").toLowerCase();
  const kind =
    raw.includes("salary") || raw.includes("credit")
      ? "salary"
      : raw.includes("benef")
      ? "beneficiary"
      : raw.includes("wallet")
      ? "wallet"
      : amount >= 0
      ? "salary"
      : "wallet";

  const title = text(t.destinationName ?? t.destination ?? t.description ?? t.narration ?? t.title) || "Transaction";
  const date = t.createdAt ?? t.date ?? t.completedAt;
  const stamp = String(date ?? "").slice(0, 10).replaceAll("-", "");

  return {
    id: t.id ?? t.reference,
    reference: t.reference ?? t.ref ?? `PAY-${stamp}-${String(t.id ?? "0000").slice(-4).toUpperCase()}`,
    kind,
    title,
    label: /^transfer\s/i.test(title)
      ? title
      : kind === "salary"
      ? `Transfer from ${title}`
      : kind === "beneficiary"
      ? `Transfer to ${title}`
      : title,
    category: text(t.category) || text(t.categoryName),
    date,
    status: String(t.status ?? "").toLowerCase(),
    amount,
  };
}

export function normalizeTransactions(raw) {
  const rows = list(raw, ["transactions"]).map(normalizeTransactionRow);
  const total = raw?.total ?? raw?.meta?.total ?? raw?.pagination?.total ?? raw?.totalItems ?? rows.length;
  return { rows, total: num(total) };
}

export function normalizeNotifications(raw) {
  return list(raw, ["notifications"])
    .map((n) => ({
      id: n.id,
      title: n.title && (n.message ?? n.body) ? n.title : null,
      message: n.message ?? n.body ?? n.title ?? "",
      read: Boolean(n.readAt ?? n.isRead ?? n.read),
      createdAt: n.createdAt ?? null,
    }))
    .filter((n) => n.message);
}

// Bell badge: the API sends unreadCount; otherwise count the unread rows we have.
export function unreadCountOf(raw) {
  const n = Number(raw?.unreadCount ?? raw?.meta?.unreadCount);
  return Number.isFinite(n) ? n : normalizeNotifications(raw).filter((x) => !x.read).length;
}

export function normalizeCashFlow(raw) {
  return list(raw, ["buckets", "points", "series"]).map((b) => ({
    label: b.label ?? b.month ?? b.period ?? b.date ?? "",
    date: b.date ?? b.period ?? b.label ?? "",
    wallets: Math.abs(num(b.wallets ?? b.walletAmount ?? b.toWallets ?? b.in ?? b.inflow)),
    beneficiaries: Math.abs(num(b.beneficiaries ?? b.beneficiaryAmount ?? b.toBeneficiaries ?? b.out ?? b.outflow)),
  }));
}

const DONE = ["completed", "complete", "done"];
export const isStepDone = (s) =>
  s === true ||
  Boolean(s?.completed ?? s?.done ?? s?.isComplete ?? s?.isCompleted ?? DONE.includes(String(s?.status).toLowerCase()));

// The four setup steps from GET /setup/progress, in order. Accepts the local shape
// ({ setupChecklist: [...] }) and other common ones: { steps | checklist | items: [...] },
// { setupChecklist: { steps: [...] } } or a map like { income: true, wallet: { completed } }.
export function setupSteps(progress) {
  const p = progress?.progress ?? progress ?? {};
  for (const k of ["setupChecklist", "checklist", "steps", "items"]) {
    const v = p[k];
    if (Array.isArray(v)) return v;
    if (Array.isArray(v?.steps)) return v.steps;
    if (v && typeof v === "object") {
      const keys = ["income", "wallet", "beneficiary", "rule"].filter((key) => key in v);
      if (keys.length) return keys.map((key) => ({ key, completed: isStepDone(v[key]) }));
    }
  }
  return [];
}

// Setup is done when every step is, or the API says so outright (a flag or 100%).
export function isSetupComplete(progress) {
  const p = progress?.progress ?? progress ?? {};
  const flag = p.setupComplete ?? p.isSetupComplete ?? p.completed ?? p.isComplete ?? p.allCompleted;
  if (typeof flag === "boolean") return flag;
  const steps = setupSteps(progress);
  if (steps.length) return steps.every(isStepDone);
  const percent = Number(find(p, ["percent", "percentage", "progressPercent"]));
  return Number.isFinite(percent) && percent >= 100;
}

export function normalizeOnboarding(progress, kycStatus) {
  const kycDone = isKycApproved(kycStatus) === true;
  const setupDone = isSetupComplete(progress);
  const apiPercent = find(progress, ["percent"]);
  return {
    kycDone,
    setupDone,
    percent:
      typeof apiPercent === "number"
        ? Math.round(apiPercent)
        : Math.round(((1 + kycDone + setupDone) / 3) * 100),
  };
}
export { find, list, num, text };