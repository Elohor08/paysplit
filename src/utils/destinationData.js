import { find, list, num, ordinal, text } from "./dashboardData";
import { formatNairaSmart } from "./money";

const pct = (n, d) => (d > 0 ? Math.min(Math.round((n / d) * 100), 100) : 0);
const asDate = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const month = (d) => d.toLocaleDateString("en-US", { month: "short" });

// "Dec 23 2026"
export const formatCreated = (v) => {
  const d = asDate(v);
  return d ? `${month(d)} ${d.getDate()} ${d.getFullYear()}` : "—";
};
// "Nov 25th"
export const formatNextSplit = (v) => {
  const d = asDate(v);
  return d ? `${month(d)} ${ordinal(d.getDate())}` : "—";
};
// "Nov, 21 2025"
export const formatModified = (v) => {
  const d = asDate(v);
  return d ? `${month(d)}, ${d.getDate()} ${d.getFullYear()}` : "—";
};

export const maskAccountNumber = (n) => (n ? `*****${String(n).slice(-4)}` : "—");

export function normalizeRule(raw) {
  if (!raw || typeof raw !== "object") return null;
  const method = String(raw.method ?? "").toLowerCase();
  if (!method) return null;
  return {
    id: raw.id,
    name: raw.name ?? "",
    priority: num(raw.priority) || 10,
    method,
    value: num(raw.value),
    status: String(raw.status ?? "active").toLowerCase(),
    updatedAt: raw.updatedAt ?? raw.modifiedAt ?? raw.createdAt ?? null,
  };
}

// 20% or ₦30,000 (fixed values are kobo)
export const ruleValueLabel = (rule) =>
  rule.method === "percentage" ? `${rule.value}%` : formatNairaSmart(rule.value);

/* ---------- wallets ---------- */
export function normalizeWallet(w = {}) {
  const target = num(w.targetAmount ?? w.target) || null;
  const balance = num(w.balance ?? w.availableBalance);
  return {
    id: w.id,
    name: w.name ?? "Wallet",
    category: text(w.category) || text(w.categoryName),
    categoryId: w.categoryId ?? w.category?.id ?? "",
    accent: w.accentColor ?? "blue",
    balance,
    target,
    progress: target ? pct(balance, target) : null,
    createdAt: w.createdAt ?? null,
    allocated: num(w.totalAllocated ?? w.allocated),
    movedBack: num(w.totalMovedBack ?? w.movedBack),
    rule: normalizeRule(w.rule ?? w.linkedRule ?? w.splitRule),
  };
}

export const normalizeWalletList = (raw) => list(raw, ["wallets"]).map(normalizeWallet);

export function normalizeWalletDetail(raw) {
  const w = raw?.wallet ?? raw ?? {};
  const out = normalizeWallet(w);
  if (!out.rule) out.rule = normalizeRule(raw?.rule ?? raw?.linkedRule);
  return out;
}

/* ---------- beneficiaries ---------- */
export function normalizeBeneficiary(b = {}) {
  return {
    id: b.id,
    name: text(b.accountName ?? b.name) || "Beneficiary",
    bank: text(b.bankName ?? b.bank),
    accountNumber: String(b.accountNumber ?? ""),
    category: text(b.category) || text(b.categoryName),
    categoryId: b.categoryId ?? b.category?.id ?? "",
    narration: b.narration ?? "",
    status: String(b.status ?? "active").toLowerCase(),
    nextSplit: b.nextSplit ?? b.nextSplitDate ?? null,
    allocated: num(b.totalAllocated ?? b.allocated),
    rule: normalizeRule(b.rule ?? b.linkedRule ?? b.splitRule),
  };
}

export function normalizeBeneficiaryPage(raw) {
  const rows = list(raw, ["beneficiaries"]).map(normalizeBeneficiary);
  const total = raw?.total ?? raw?.meta?.total ?? raw?.pagination?.total ?? raw?.totalItems ?? rows.length;
  return { rows, total: num(total) };
}

export function normalizeBeneficiaryDetail(raw) {
  const b = raw?.beneficiary ?? raw ?? {};
  const out = normalizeBeneficiary(b);
  if (!out.rule) out.rule = normalizeRule(raw?.rule ?? raw?.linkedRule);
  if (!out.allocated) out.allocated = num(raw?.totalAllocated);
  return out;
}

export { find };