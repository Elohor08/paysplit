// Turns admin API responses into the shapes the admin screens render.
// The API sends money in kobo; the screens show whole naira.

export const naira = (n) => `₦${(Number(n) || 0).toLocaleString("en-NG")}`;
export const fromKobo = (k) => (Number(k) || 0) / 100;

export const UNAVAILABLE = {
  paySalary: "Paying a salary from the admin isn't available yet.",
  deleteBeneficiary: "Deleting a beneficiary from the admin isn't available yet.",
  changePassword: "Changing the admin password isn't available yet.",
};

export const fmtDate = (v) => {
  const d = new Date(v);
  return !v || Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};

export const fmtDateTime = (v) => {
  const d = new Date(v);
  if (!v || Number.isNaN(d.getTime())) return "—";
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "");
  return `${fmtDate(v)} | ${time}`;
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code) => {
  try {
    return code ? regionNames.of(code) : "Not set";
  } catch {
    return code;
  }
};

const catName = (c) => (typeof c === "string" ? c : c?.name) ?? "Other";
const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

// approved -> verified; in_progress / action_required -> pending; not_started -> unverified
export const kycState = (kyc) =>
  kyc?.verified || kyc?.status === "approved"
    ? "verified"
    : !kyc?.status || kyc.status === "not_started"
      ? "unverified"
      : "pending";

const isThisMonth = (iso) => {
  if (!iso) return false;
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
};

/* ---------- users ---------- */
export function toUserRow(u) {
  const kyc = kycState(u.kyc);
  const account = u.salaryAccount ?? {};
  return {
    id: u.id,
    name: u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" ") || u.email,
    email: u.email,
    country: countryName(u.countryCode),
    joined: fmtDate(u.joinedAt),
    kyc,
    kycNote: kyc === "verified" ? u.kyc?.summary ?? "Verified" : kyc === "pending" ? "In progress" : "Not started",
    status: u.isActive === false ? "Inactive" : "Active",
    pay: {
      bank: account.status === "active" ? account.bankName : null,
      account: account.status === "active" ? account.maskedAccountNumber : null,
      currency: account.currency ?? "NGN",
      totalPaid: fromKobo(u.totalSalaryPaid),
      payDay: u.salary?.paydayLabel ?? "Not set",
      salary: fromKobo(u.salary?.monthlyAmount),
      paidThisMonth: isThisMonth(u.lastPaidAt),
      eligible: Boolean(u.payIn?.eligible),
      reason: u.payIn?.reason === "KYC_NOT_APPROVED" ? "Awaiting KYC" : u.payIn?.message ?? "Not eligible",
    },
  };
}

export function toUserDetail(u) {
  const row = toUserRow(u);
  const s = u.stats ?? {};
  return {
    user: row,
    stats: {
      wallets: s.wallets?.count ?? 0,
      balance: fromKobo(s.wallets?.totalBalance),
      beneficiaries: s.beneficiaries?.count ?? 0,
      categories: s.beneficiaries?.categoryCount ?? 0,
      activeRules: s.activeSplitRules ?? 0,
      salaryDate: u.salary?.paydayLabel ? `${u.salary.paydayLabel} of month` : "Not set",
    },
  };
}

/* ---------- salary payments ---------- */
export const toPaymentRow = (p) => ({
  id: p.id,
  reference: p.reference,
  status: capitalize(p.status === "success" ? "completed" : p.status),
  amount: fromKobo(p.amount),
  employee: { name: p.employee?.fullName ?? "Unknown", email: p.employee?.email ?? "" },
});

/* ---------- user detail tabs ---------- */
const KIND_BY_TYPE = {
  salary_credit: "salary",
  wallet_allocation: "wallet",
  wallet_withdrawal: "wallet",
  beneficiary_payout: "beneficiary",
};

export const toTransactionRow = (t) => ({
  id: t.id,
  reference: t.reference,
  date: fmtDateTime(t.createdAt),
  status: t.status,
  kind: KIND_BY_TYPE[t.type] ?? (t.destination?.type === "beneficiary" ? "beneficiary" : t.direction === "in" ? "salary" : "wallet"),
  title: t.title ?? t.destination?.name ?? "—",
  category: t.category ? catName(t.category) : t.type === "salary_credit" ? "Salary" : "Other",
  amount: fromKobo(t.signedAmount ?? (t.direction === "out" ? -t.amount : t.amount)),
});

// Full record from the single-transaction / single-payment endpoints, for the detail modals.
export const toTransactionDetail = (t) => ({
  reference: t.reference,
  title: t.title ?? "—",
  status: t.status,
  amount: fromKobo(t.amount),
  direction: t.direction,
  fee: fromKobo(t.fee),
  narration: t.narration || null,
  source: t.source || null,
  category: t.category ? catName(t.category) : null,
  recipient: t.recipient
    ? [t.recipient.name, t.recipient.bankName, t.recipient.maskedAccountNumber].filter(Boolean).join(" · ")
    : null,
  created: fmtDateTime(t.createdAt),
  completed: t.completedAt ? fmtDateTime(t.completedAt) : null,
  settlementReference: t.settlementReference ?? t.reference,
  providerReference: t.providerReference ?? null,
  employee: t.employee ? { name: t.employee.fullName, email: t.employee.email } : null,
});

export const toRuleRow = (r) => ({
  id: r.id,
  name: r.name,
  destination: r.destination?.label ?? r.destination?.name ?? "—",
  method: r.displayValue ?? (r.method === "fixed" ? naira(fromKobo(r.value)) : `${r.value}%`),
  created: fmtDateTime(r.createdAt),
  allocated: fromKobo(r.allocatedThisMonth),
  status: r.status,
});

export const toWalletCard = (w) => {
  const target = w.targetAmount ? fromKobo(w.targetAmount) : null;
  return {
    id: w.id,
    name: w.name,
    category: catName(w.category),
    balance: fromKobo(w.balance),
    target,
    accent: w.accentColor ?? "blue",
    createdAt: fmtDate(w.createdAt),
    progress: Math.min(100, Math.round(Number(w.progressPercent) || 0)),
  };
};

export const toBeneficiaryRow = (b) => ({
  id: b.id,
  name: b.accountName,
  bank: b.bankName,
  accountNumber: b.maskedAccountNumber ?? "",
  category: catName(b.category),
  nextSplit: b.nextSplitDate ? fmtDate(b.nextSplitDate) : "—",
  status: b.status ?? "active",
});

const CHECK_STATUS = { passed: "approved", approved: "approved", not_started: "not submitted", failed: "failed", rejected: "failed" };

export function toVerification(v, detail) {
  const acct = detail?.salaryAccountDetails ?? {};
  const gov = v.otherDetails?.governmentId;
  return {
    profile: {
      accountNumber: acct.status === "active" ? acct.accountNumber ?? v.accountDetails?.maskedAccountNumber : null,
      accountName: v.accountDetails?.accountName ?? acct.accountName,
      bank: v.accountDetails?.bankName,
      salary: fromKobo(v.otherDetails?.salaryAmount),
      phone: v.otherDetails?.phoneNumber,
      govId: gov?.type ? `${gov.type} ${gov.maskedNumber ?? ""}`.trim() : null,
    },
    kycItems: (v.kyc?.checklist ?? []).map((c) => ({
      name: c.label,
      status: CHECK_STATUS[c.status] ?? "pending",
      submitted: c.submittedAt ? fmtDate(c.submittedAt) : null,
      by: c.submittedAt ? c.reviewedBy : null,
    })),
  };
}
