// Local data layer for the admin pages. Reads every user's local store and shapes it
// like the mock data the admin UI already expects (money in whole naira).
import {
  EMPLOYEE_PAY,
  PAYMENTS,
  USERS as SEED_USERS,
  getUserDetail as getSeedDetail,
  naira,
} from "../utils/adminData";
import { COUNTRIES } from "../utils/localData";
import { listRegistry } from "../utils/localRegistry";
import { localError, readStore, withUser } from "../utils/localStore";
import { localApi } from "./localApi";

// Keep the original mock users (u1..u8) next to real browser users so the admin is never empty.
const INCLUDE_SEED = true;

/* ---------- demo admin (DEMO ONLY: credentials live in the frontend) ---------- */
const DEFAULT_PASSWORD = "Admin@12345";
const DEMO_ADMIN = {
  id: "local-admin",
  firstName: "Marcus",
  lastName: "Vance",
  email: "admin@paysplit.demo",
  role: "Super Admin",
  accountId: "admin@paysplit.demo",
  createdAt: "2025-01-15",
  phoneNumber: "+2348031234567",
};
const PW_KEY = "paysplit_admin_demo_pw";
const PROFILE_KEY = "paysplit_admin_demo_profile";
const STATE_KEY = "paysplit_admin_state";

const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const writeJson = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const adminPassword = () => localStorage.getItem(PW_KEY) ?? DEFAULT_PASSWORD;

export function localAdminLogin({ email, password }) {
  if (String(email ?? "").trim().toLowerCase() !== DEMO_ADMIN.email || password !== adminPassword()) return null;
  return { accessToken: "local-admin-token", user: { ...DEMO_ADMIN, ...readJson(PROFILE_KEY, {}) } };
}

export function saveAdminProfile(patch) {
  writeJson(PROFILE_KEY, { ...readJson(PROFILE_KEY, {}), ...patch });
}

export function changeAdminPassword({ currentPassword, newPassword }) {
  if (currentPassword !== adminPassword()) {
    throw localError(401, "INVALID_CURRENT_PASSWORD", "That isn't your current password");
  }
  if (newPassword === currentPassword) {
    throw localError(409, "PASSWORD_UNCHANGED", "Choose a password different from your current one");
  }
  const at = new Date().toISOString();
  localStorage.setItem(PW_KEY, newPassword); // plaintext on purpose: demo only
  saveAdminProfile({ passwordUpdatedAt: at });
  return at;
}

/* ---------- helpers ---------- */
const kobo = (n) => (Number(n) || 0) / 100;
const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
const hash = (str) => {
  let h = 5381;
  for (const c of String(str)) h = (h * 33) ^ c.charCodeAt(0);
  return (h >>> 0).toString(36);
};
const publicId = (key) => `lu_${hash(key)}`; // URL-safe id for /admin/users/:id
// Same formula localApi.js uses, so the admin and the user always see the same account number.
const acctNo = (key) => {
  let h = 5381;
  for (const c of String(key)) h = (h * 33) ^ c.charCodeAt(0);
  return "10" + String(h >>> 0).padStart(8, "0").slice(-8);
};

const fmtDate = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};
const fmtDateTime = (v) => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "");
  return `${fmtDate(v)} | ${time}`;
};
const sameMonth = (iso) => {
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
};
function nextSplit(day) {
  if (!day) return "—";
  const t = new Date();
  const make = (y, m) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
  let d = make(t.getFullYear(), t.getMonth());
  if (d < new Date(t.getFullYear(), t.getMonth(), t.getDate())) d = make(t.getFullYear(), t.getMonth() + 1);
  return `${d.toLocaleDateString("en-US", { month: "short" })} ${ordinal(d.getDate())}`;
}
const maskPhone = (p) => {
  const v = String(p ?? "");
  return v.length > 8 ? `${v.slice(0, -7)}•••${v.slice(-4)}` : v;
};

const readState = () => ({ seedPaid: [], ...readJson(STATE_KEY, {}) });

/* ---------- users read from the shared registry ---------- */
function buildLocalUser(entry) {
  const s = withUser(entry.key, () => ({
    transactions: [],
    balances: {},
    salaryBalance: 0,
    profile: {},
    hidden: [],
    ...readStore(),
  }));
  const k = s.kyc ?? {};
  const kyc = k.approved ? "verified" : k.identityDone ? "pending" : "unverified";
  const name =
    [s.profile?.firstName ?? entry.firstName, s.profile?.lastName ?? entry.lastName].filter(Boolean).join(" ") ||
    entry.email ||
    "Unnamed user";
  return {
    key: entry.key,
    s,
    k,
    user: {
      id: publicId(entry.key),
      name,
      email: entry.email,
      country: COUNTRIES.find((c) => c.code === k.countryCode)?.name ?? "Not set",
      joined: fmtDate(entry.createdAt),
      kyc,
      status: "Active",
    },
  };
}

const locals = () => listRegistry().slice().reverse().map(buildLocalUser); // newest first
const findLocal = (id) => locals().find((l) => l.user.id === id);

export const getAllUsers = () => [...locals().map((l) => l.user), ...(INCLUDE_SEED ? SEED_USERS : [])];
export const userById = (id) => getAllUsers().find((u) => u.id === id);

export function getUserStats() {
  const users = getAllUsers();
  const total = users.length;
  const verified = users.filter((u) => u.kyc === "verified").length;
  const pending = users.filter((u) => u.kyc === "pending").length;
  return { total, verified, pending, rate: total ? Math.round((verified / total) * 100) : 0 };
}

/* ---------- salary ---------- */
function localPay({ s, k, key }) {
  const salary = Number(s.income?.monthlyAmount) || 0;
  const salaryTxs = (s.transactions ?? []).filter((t) => t.type === "salary");
  const issued = Boolean(k.approved);
  return {
    bank: issued ? "Providus Bank / PaySplit" : null,
    account: issued ? `******${acctNo(key).slice(-4)}` : null,
    currency: "NGN",
    totalPaid: kobo(salaryTxs.reduce((n, t) => n + t.signedAmount, 0)),
    payDay: s.income?.paydayDay ? ordinal(s.income.paydayDay) : "Not set",
    salary: kobo(salary),
    paid: salaryTxs.some((t) => sameMonth(t.createdAt)),
    canPay: salary > 0,
  };
}

function seedPay(id) {
  const base = EMPLOYEE_PAY[id] ?? { bank: null, account: null, currency: "NGN", totalPaid: 0, payDay: "—", salary: 0, paid: false };
  const extra = readState().seedPaid.filter((p) => p.userId === id);
  return {
    ...base,
    totalPaid: base.totalPaid + extra.reduce((n, p) => n + p.amount, 0),
    paid: base.paid || extra.length > 0,
    canPay: base.salary > 0,
  };
}

export function getEmployeePay(id) {
  const l = findLocal(id);
  return l ? localPay(l) : seedPay(id);
}

export function getPayments() {
  const real = locals()
    .flatMap((l) =>
      (l.s.transactions ?? [])
        .filter((t) => t.type === "salary")
        .map((t) => ({
          id: t.id,
          userId: l.user.id,
          payId: t.reference,
          status: "Completed",
          amount: kobo(t.signedAmount),
          at: t.createdAt,
        }))
    )
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  const seeded = INCLUDE_SEED ? [...readState().seedPaid, ...PAYMENTS] : [];
  return [...real, ...seeded];
}

export function getSalaryPaid() {
  const payments = getPayments();
  return {
    total: payments.reduce((n, p) => n + p.amount, 0),
    employees: new Set(payments.map((p) => p.userId)).size,
  };
}

// Credits the user's salary account and runs their split rules, like a real salary arriving.
export function payUser(id) {
  const l = findLocal(id);
  if (!l) {
    const base = EMPLOYEE_PAY[id];
    if (!base) throw localError(404, "USER_NOT_FOUND", "User not found.");
    const state = readState();
    state.seedPaid.unshift({
      id: `sp-${Date.now()}`,
      userId: id,
      payId: `pay-sal-${Math.floor(1000 + Math.random() * 9000)}`,
      status: "Completed",
      amount: base.salary,
    });
    writeJson(STATE_KEY, state);
    return;
  }
  if (l.user.kyc !== "verified") throw localError(403, "KYC_REQUIRED", "This user hasn't completed KYC.");
  const salary = Number(l.s.income?.monthlyAmount) || 0;
  if (!(salary > 0)) throw localError(422, "SALARY_NOT_SET", "This user hasn't set a monthly salary yet.");
  return withUser(l.key, () => localApi.simulateCredit({ amount: salary, senderName: l.s.income?.employerName }));
}

export function deleteBeneficiary(userId, beneficiaryId) {
  const l = findLocal(userId);
  if (l) withUser(l.key, () => localApi.deleteBeneficiary(beneficiaryId));
}

/* ---------- user detail ---------- */
export function getUserDetail(id) {
  const l = findLocal(id);
  if (!l) {
    const d = INCLUDE_SEED ? getSeedDetail(id) : null;
    return d && { ...d, transactions: d.transactions.map((t) => ({ ...t, direction: t.kind === "wallet" ? "in" : null })) };
  }

  const { s, k, user, key } = l;
  const hidden = s.hidden ?? [];
  const txs = s.transactions ?? [];
  const verified = user.kyc === "verified";
  const pay = localPay(l);

  const wallets = (s.wallets ?? []).map((w) => {
    const balance = kobo((Number(w.balance) || 0) + (s.balances?.[w.id] || 0));
    const target = w.targetAmount ? kobo(w.targetAmount) : null;
    return {
      id: w.id,
      name: w.name,
      category: w.category ?? "Other",
      balance,
      target,
      accent: w.accentColor ?? "blue",
      createdAt: fmtDate(w.createdAt),
      progress: target ? Math.min(100, Math.round((balance / target) * 100)) : 0,
    };
  });

  const beneficiaries = (s.beneficiaries ?? [])
    .filter((b) => !hidden.includes(b.id))
    .map((b) => ({
      id: b.id,
      name: b.accountName,
      bank: b.bankName,
      accountNumber: b.accountNumber,
      category: b.category ?? "Other",
      nextSplit: nextSplit(s.income?.paydayDay),
      status: b.status ?? "active",
    }));

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const rules = (s.rules ?? [])
    .slice()
    .sort((a, b) => a.priority - b.priority)
    .map((r) => {
      const dest =
        r.destinationType === "wallet"
          ? (s.wallets ?? []).find((w) => w.id === r.destinationId)
          : (s.beneficiaries ?? []).find((b) => b.id === r.destinationId);
      const name = dest ? dest.name ?? dest.accountName : r.destinationName;
      return {
        id: r.id,
        name: r.name,
        destination:
          r.destinationType === "wallet" ? `${name} (wallet)` : `${name}${dest?.bankName ? ` (${dest.bankName})` : ""}`,
        method: r.method === "fixed" ? naira(kobo(r.value)) : `${r.value}%`,
        created: fmtDateTime(r.createdAt),
        allocated: kobo(
          txs
            .filter((t) => t.ruleId === r.id && new Date(t.createdAt) >= monthStart)
            .reduce((n, t) => n + Math.abs(t.signedAmount), 0)
        ),
        status: r.status,
      };
    });

  const transactions = txs.map((t) => ({
    id: t.id,
    reference: t.reference,
    date: fmtDateTime(t.createdAt),
    status: t.status,
    kind: t.type,
    title:
      t.type === "salary"
        ? `Transfer from ${t.destinationName}`
        : t.type === "beneficiary"
          ? `Transfer to ${t.destinationName}`
          : t.destinationName,
    category: t.category ?? "Other",
    amount: kobo(t.signedAmount),
    direction: t.type === "wallet" ? (t.movement === "moved" ? "out" : "in") : null,
  }));

  return {
    user,
    wallets,
    beneficiaries,
    rules,
    transactions,
    stats: {
      wallets: wallets.length,
      balance: wallets.reduce((n, w) => n + w.balance, 0),
      beneficiaries: beneficiaries.length,
      categories: new Set(beneficiaries.map((b) => b.category)).size,
      activeRules: rules.filter((r) => r.status === "active").length,
      salaryDate: s.income?.paydayDay ? `${ordinal(s.income.paydayDay)} of month` : "Not set",
    },
    profile: {
      accountNumber: verified ? acctNo(key) : null,
      accountName: user.name,
      bank: verified ? "Providus Bank / PaySplit" : null,
      salary: pay.salary,
      phone: maskPhone(k.phoneNumber ?? s.profile?.phoneNumber),
      govId: verified ? `${k.idLabel ?? "ID"} verified` : null,
    },
       kycItems: [
      {
        name: "Biometric Selfie",
        status: k.approved ? "approved" : "not submitted",
        submitted: k.approved ? fmtDate(k.approvedAt) : null,
        by: k.approved ? "PaySplit verification" : null,
      },
      {
        name: k.idLabel ?? "BVN / NIN / ID",
        status: k.identityDone ? "approved" : "not submitted",
        submitted: k.identityDone ? fmtDate(k.identityAt) : null,
        by: null,
      },
    ],
  };
}
