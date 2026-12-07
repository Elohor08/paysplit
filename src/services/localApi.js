import { BANKS, CATEGORIES, COUNTRIES } from "../utils/localData";
import { getUser } from "../utils/authStorage";
import { currentUserKey, localError, readStore, recall, writeStore } from "../utils/localStore";
import { formatNairaSmart } from "../utils/money";

const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const pad = (n) => String(n).padStart(2, "0");
const makeReference = (iso) =>
  `PAY-${iso.slice(0, 10).replaceAll("-", "")}-${Math.floor(1000 + Math.random() * 9000)}`;

// readStore only knows the original keys, so default the newer ones here.
const read = () => ({
  transactions: [],
  notifications: [],
  balances: {},
  salaryBalance: 0,
  hidden: [],
  profile: {},
  prefs: {},
  credits: [],
  splitRuns: [],
  salaryAccount: null,
  joinedAt: null,
  ...readStore(),
});

const categoryName = (id) => [...recall("categories"), ...CATEGORIES].find((c) => c.id === id)?.name ?? "Other";
const findBank = (code) => [...recall("banks"), ...BANKS].find((b) => b.code === code);
const catOf = (d) => (typeof d.category === "string" ? d.category : d.category?.name ?? d.categoryName ?? "");

// Local records plus anything the server returned earlier (cached by the services), without duplicates.
const mergeById = (local, cached) => [...local, ...cached.filter((c) => !local.some((l) => l.id === c.id))];
const withBalances = (list, s) =>
  list.map((w) => ({
    ...w,
    balance: (Number(w.balance ?? w.availableBalance) || 0) + (s.balances?.[w.id] || 0),
  }));
const allWallets = (s) =>
  withBalances(mergeById(s.wallets, recall("wallets")).filter((w) => !s.hidden.includes(w.id)), s);
const allBeneficiaries = (s) =>
  mergeById(s.beneficiaries, recall("beneficiaries")).filter((b) => !s.hidden.includes(b.id));

// Money is kobo. Percentage rules are a plain percent of the credited salary.
const amountOf = (rule, salary) =>
  rule.method === "fixed" ? rule.value : Math.round((salary * rule.value) / 100);
const sumRules = (rules, salary) => rules.reduce((t, r) => t + amountOf(r, salary), 0);
const activeRules = (s) => s.rules.filter((r) => r.status === "active").sort((a, b) => a.priority - b.priority);

const sumAbs = (rows) => rows.reduce((n, t) => n + Math.abs(t.signedAmount), 0);
// Older local transactions don't store a destination id, so fall back to their rule.
const destOf = (t, s) => t.destinationId ?? s.rules.find((r) => r.id === t.ruleId)?.destinationId;

const searchRows = (rows, q) => {
  if (!q) return rows;
  const needle = String(q).toLowerCase();
  return rows.filter((t) => `${t.destinationName} ${t.category} ${t.reference ?? ""}`.toLowerCase().includes(needle));
};
const paginate = (rows, params = {}) => {
  const limit = Number(params.limit) || 10;
  const page = Math.max(Number(params.page) || 1, 1);
  return { items: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit };
};

function nextPayday(day) {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const make = (y, m) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
  let d = make(today.getFullYear(), today.getMonth());
  if (d < start) d = make(today.getFullYear(), today.getMonth() + 1);
  return d.toISOString();
}

function checklist(s) {
  return {
    setupChecklist: [
      { key: "income", completed: Boolean(s.income) },
      { key: "wallet", completed: allWallets(s).length > 0 },
      { key: "beneficiary", completed: allBeneficiaries(s).length > 0 },
      { key: "rule", completed: s.rules.length > 0 },
    ],
  };
}

function saveKyc(patch) {
  const s = read();
  s.kyc = { ...s.kyc, ...patch };
  writeStore(s);
  return s.kyc;
}

function validateRule(next, s, ignoreId) {
  if (!(next.value > 0) || (next.method === "percentage" && next.value > 100)) {
    throw localError(422, "INVALID_RULE_VALUE", "That value isn't valid for this method.");
  }
  const salary = s.income?.monthlyAmount ?? 0;
  const others = s.rules.filter((r) => r.status === "active" && r.id !== ignoreId);
  if (salary > 0 && next.status === "active" && sumRules(others, salary) + amountOf(next, salary) > salary) {
    throw localError(422, "ALLOCATION_EXCEEDS_SALARY", "Your rules would add up to more than your monthly salary.");
  }
}

const PREF_KEYS = ["salaryReceived", "splitCompleted", "transferUpdates", "accountUpdates"];
const CHANNELS = ["push", "sms", "email"];
const defaultPrefs = () =>
  Object.fromEntries(
    CHANNELS.map((c) => [c, Object.fromEntries(PREF_KEYS.map((k) => [k, k !== "accountUpdates"]))])
  );
const mergePrefs = (base, patch) => Object.fromEntries(CHANNELS.map((c) => [c, { ...base?.[c], ...patch?.[c] }]));

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(localError(422, "INVALID_IMAGE", "Couldn't read that image."));
    r.readAsDataURL(file);
  });

/* ---------- salary account ---------- */
// Stable demo account number derived from the user key.
const accountNumberFor = (key) => {
  let h = 5381;
  for (const c of String(key)) h = (h * 33) ^ c.charCodeAt(0);
  return "10" + String(h >>> 0).padStart(8, "0").slice(-8);
};

const ACCOUNT_BANK = "Providus Bank / PaySplit";

function issueAccount(s) {
  if (!s.salaryAccount) {
    s.salaryAccount = { number: accountNumberFor(currentUserKey()), bank: ACCOUNT_BANK, issuedAt: now() };
  }
}

// Plausible account holder names for the beneficiary lookup, picked from the account number.
const FIRST = ["Adaeze", "Tunde", "Funke", "Chinedu", "Amina", "Emeka", "Folasade", "Ibrahim", "Ngozi", "Seun", "Halima", "Kelechi"];
const LAST = ["Adebayo", "Okafor", "Bello", "Eze", "Balogun", "Nwosu", "Yusuf", "Ogunleye", "Okoye", "Abubakar", "Adeyemi", "Ibe"];
const nameFor = (account) => {
  // Use the name the person registered with (or edited in their profile).
  const u = getUser("user") ?? {};
  const p = read().profile ?? {};
  const full = [p.firstName ?? u.firstName, p.lastName ?? u.lastName].filter(Boolean).join(" ");
  if (full) return full;

  // No registered name found: fall back to a generated one.
  const n = Number(String(account).slice(-6)) || 0;
  return `${FIRST[n % FIRST.length]} ${LAST[Math.floor(n / 7) % LAST.length]}`;
};

/* ---------- split engine ---------- */
// Splits one confirmed credit. Percentages use the credited salary, lower priority
// numbers run first, and a fixed amount that can't be fully paid is skipped.
function splitCredit(s, credit, trigger) {
  const at = now();
  const salary = credit.amount;
  let available = salary;
  const wallets = allWallets(s);
  const people = allBeneficiaries(s);
  const items = [];

  for (const rule of activeRules(s)) {
    const amount = amountOf(rule, salary);
    const isWallet = rule.destinationType === "wallet";
    const dest = (isWallet ? wallets : people).find((d) => d.id === rule.destinationId);
    const label = dest ? (isWallet ? `${dest.name} Wallet` : dest.accountName ?? dest.name) : rule.destinationName;
    // Snapshot, so history stays correct after the rule is edited or deleted.
    const snap = {
      ruleId: rule.id,
      ruleName: rule.name,
      method: rule.method,
      value: rule.value,
      destinationType: rule.destinationType,
      destination: label,
      amount,
    };

    const reason = !dest
      ? "Destination no longer exists"
      : dest.status === "paused"
        ? "Destination is paused"
        : amount <= 0
          ? "Nothing to allocate"
          : amount > available
            ? "Not enough funds"
            : null;
    if (reason) {
      items.push({ ...snap, status: "skipped", reason });
      continue;
    }

    available -= amount;
    if (isWallet) s.balances[dest.id] = (s.balances[dest.id] || 0) + amount;

    s.transactions.unshift({
      id: newId(),
      reference: makeReference(at),
      type: rule.destinationType,
      movement: "allocated",
      ruleId: rule.id,
      destinationId: dest.id,
      destinationName: label,
      category: catOf(dest) || "Other",
      createdAt: at,
      status: "success",
      signedAmount: -amount, // negative = money leaving the salary account
    });
    s.notifications.unshift({
      id: newId(),
      message: `Split ${formatNairaSmart(amount)} to ${label}.`,
      createdAt: at,
    });
    items.push({ ...snap, status: "success" });
  }

  const allocated = salary - available;
  const run = {
    id: newId(),
    reference: makeReference(at),
    trigger,
    creditId: credit.id,
    createdAt: at,
    credited: salary,
    allocated,
    remaining: available,
    items,
  };
  s.splitRuns.unshift(run);
  credit.splitRunId = run.id; // a credit can only ever be split once
  s.salaryBalance = (s.salaryBalance || 0) - allocated;
  return run;
}

const trim = (s) => {
  s.transactions = s.transactions.slice(0, 300);
  s.notifications = s.notifications.slice(0, 10);
  s.splitRuns = s.splitRuns.slice(0, 100);
  s.credits = s.credits.slice(0, 100);
};

const runStats = (runs) => ({
  runs: runs.length,
  splits: runs.reduce((n, r) => n + r.items.filter((i) => i.status === "success").length, 0),
  skipped: runs.flatMap((r) => r.items.filter((i) => i.status === "skipped").map((i) => i.ruleName)),
  allocated: runs.reduce((n, r) => n + r.allocated, 0),
});

export const localApi = {
  /* ---------- KYC (only progress flags are stored, never IDs, photos or selfies) ---------- */
  countries: () => COUNTRIES,

  hasKycProgress: () => {
    const k = read().kyc ?? {};
    return Boolean(k.profileDone || k.identityDone || k.approved);
  },

  kycStatus: () => {
    const k = read().kyc ?? {};
    const approved = Boolean(k.approved);
    return {
      status: approved ? "approved" : "in_progress",
      currentStep: approved || k.identityDone ? 3 : k.profileDone ? 2 : 1, // 1-based
      local: true,
    };
  },

  saveKycProfile: ({ countryCode, phoneNumber }) => {
    saveKyc({ countryCode, phoneNumber, profileDone: true });
    return localApi.kycStatus();
  },

  saveKycIdentity: (label) => {
    saveKyc({ profileDone: true, identityDone: true, idLabel: label, identityAt: now() });
    return { verified: true, label };
  },

  // Approval issues the salary account.
  approveKycLiveness: () => {
    const s = read();
    s.kyc = {
      ...s.kyc,
      profileDone: true,
      identityDone: true,
      approved: true,
      approvedAt: s.kyc?.approvedAt ?? now(),
    };
    issueAccount(s);
    writeStore(s);
    return { approved: true, status: "approved" };
  },

  /* ---------- reference data ---------- */
  categories: () => CATEGORIES,
  banks: () => BANKS,

  /* ---------- setup ---------- */
  progress: () => checklist(read()),
  getIncome: () => read().income,
  saveIncome: (payload) => {
    const s = read();
    s.income = { ...payload, updatedAt: now() };
    writeStore(s);
    return { income: s.income, ...checklist(s) };
  },

  /* ---------- wallets ---------- */
  listWallets: () => ({ wallets: allWallets(read()) }),

  // Same eight colours the API's wallet form accepts.
  accentColors: () => ["green", "orange", "purple", "blue", "red", "yellow", "teal", "pink"],

  createWallet: (p) => {
    const s = read();
    if (allWallets(s).some((w) => String(w.name).toLowerCase() === p.name.toLowerCase())) {
      throw localError(409, "WALLET_NAME_TAKEN", "You already have a wallet with this name");
    }
    const wallet = {
      id: newId(),
      name: p.name,
      categoryId: p.categoryId,
      category: categoryName(p.categoryId),
      accentColor: p.accentColor,
      targetAmount: p.targetAmount ?? null,
      balance: 0,
      createdAt: now(),
    };
    s.wallets.push(wallet);
    writeStore(s);
    return wallet;
  },

  getWallet: (id) => {
    const s = read();
    const w = allWallets(s).find((x) => x.id === id);
    if (!w) throw localError(404, "WALLET_NOT_FOUND", "Wallet not found");
    const mine = s.transactions.filter((t) => t.type === "wallet" && destOf(t, s) === id);
    return {
      ...w,
      availableBalance: w.balance,
      totalAllocated: sumAbs(mine.filter((t) => t.movement !== "moved")),
      totalMovedBack: sumAbs(mine.filter((t) => t.movement === "moved")),
      rule: s.rules.find((r) => r.destinationId === id) ?? null,
    };
  },

  updateWallet: (id, p) => {
    const s = read();
    const current = allWallets(s).find((w) => w.id === id);
    if (!current) throw localError(404, "WALLET_NOT_FOUND", "Wallet not found");
    if (p.name && allWallets(s).some((w) => w.id !== id && String(w.name).toLowerCase() === p.name.toLowerCase())) {
      throw localError(409, "WALLET_NAME_TAKEN", "You already have a wallet with this name");
    }
    // Balances are added on top when reading, so store the base amount only.
    const base = (Number(current.balance) || 0) - (s.balances?.[id] || 0);
    const next = {
      ...current,
      balance: base,
      ...(p.name && { name: p.name }),
      ...(p.categoryId && { categoryId: p.categoryId, category: categoryName(p.categoryId) }),
      ...(p.accentColor && { accentColor: p.accentColor }),
      ...("targetAmount" in p && { targetAmount: p.targetAmount ?? null }),
      updatedAt: now(),
    };
    const i = s.wallets.findIndex((w) => w.id === id);
    if (i >= 0) s.wallets[i] = next;
    else s.wallets.push(next);
    writeStore(s);
    return next;
  },

  // Like the API: only an empty wallet can be deleted, and its split rule goes with it.
  deleteWallet: (id) => {
    const s = read();
    const w = allWallets(s).find((x) => x.id === id);
    if (!w) throw localError(404, "WALLET_NOT_FOUND", "Wallet not found");
    if ((Number(w.balance) || 0) > 0) {
      throw localError(409, "WALLET_NOT_EMPTY", "Move the money out of this wallet before deleting it.");
    }
    s.wallets = s.wallets.filter((x) => x.id !== id);
    s.rules = s.rules.filter((r) => r.destinationId !== id);
    s.hidden = [...s.hidden, id]; // hides a server-cached copy too
    delete s.balances[id];
    writeStore(s);
    return { deleted: true };
  },

  // Move money from a wallet back to the salary account.
  moveFunds: (id, { amount }) => {
    const s = read();
    const w = allWallets(s).find((x) => x.id === id);
    if (!w) throw localError(404, "WALLET_NOT_FOUND", "Wallet not found");
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) throw localError(422, "INVALID_AMOUNT", "Enter a valid amount.");
    if (amt > (Number(w.balance) || 0)) {
      throw localError(422, "INSUFFICIENT_BALANCE", "That's more than the wallet's available balance.");
    }
    const at = now();
    s.balances[id] = (s.balances[id] || 0) - amt;
    s.salaryBalance = (s.salaryBalance || 0) + amt;
    s.transactions.unshift({
      id: newId(),
      reference: makeReference(at),
      type: "wallet",
      movement: "moved",
      destinationId: id,
      destinationName: `${w.name} Wallet`,
      category: "Moved back",
      createdAt: at,
      status: "success",
      signedAmount: amt, // positive = money returning to the salary account
    });
    s.notifications.unshift({
      id: newId(),
      message: `Moved ${formatNairaSmart(amt)} from ${w.name} back to your salary account.`,
      createdAt: at,
    });
    trim(s);
    writeStore(s);
    return { moved: amt, balance: (Number(w.balance) || 0) - amt };
  },

  walletTransactions: (id, params = {}) => {
    const s = read();
    let rows = s.transactions.filter((t) => t.type === "wallet" && destOf(t, s) === id);
    if (params.filter === "allocated") rows = rows.filter((t) => t.movement !== "moved");
    if (params.filter === "moved") rows = rows.filter((t) => t.movement === "moved");
    return paginate(searchRows(rows, params.search), params);
  },

  // "Money in" = allocations into wallets, "Money out" = moved back to salary.
  walletActivity: (params = {}) => {
    let rows = read().transactions.filter((t) => t.type === "wallet");
    if (params.direction === "in") rows = rows.filter((t) => t.movement !== "moved");
    if (params.direction === "out") rows = rows.filter((t) => t.movement === "moved");
    return paginate(searchRows(rows, params.search), params);
  },

  /* ---------- beneficiaries ---------- */
  resolveAccount: ({ bankCode, accountNumber }) => {
    const bank = findBank(bankCode);
    if (!bank) throw localError(422, "UNKNOWN_BANK", "Unknown bank");
    return { bankCode, bankName: bank.name, accountNumber, accountName: nameFor(accountNumber) };
  },

  // Called with no params for the plain list, or with params for the paged table.
  listBeneficiaries: (params) => {
    const s = read();
    const next = s.income?.paydayDay ? nextPayday(s.income.paydayDay) : null;
    let rows = allBeneficiaries(s).map((b) => ({ ...b, nextSplit: next }));
    if (!params) return { beneficiaries: rows };

    if (params.status && params.status !== "all") rows = rows.filter((b) => (b.status ?? "active") === params.status);
    if (params.search) {
      const q = String(params.search).toLowerCase();
      rows = rows.filter((b) => `${b.accountName} ${b.bankName} ${b.accountNumber}`.toLowerCase().includes(q));
    }
    const p = paginate(rows, params);
    return { beneficiaries: p.items, total: p.total };
  },

  createBeneficiary: (p) => {
    const s = read();
    const bank = findBank(p.bankCode);
    if (!bank) throw localError(422, "UNKNOWN_BANK", "Unknown bank");
    if (allBeneficiaries(s).some((b) => b.bankCode === p.bankCode && b.accountNumber === p.accountNumber)) {
      throw localError(409, "BENEFICIARY_EXISTS", "You've already added this account");
    }
    const beneficiary = {
      id: newId(),
      bankCode: p.bankCode,
      bankName: bank.name,
      accountNumber: p.accountNumber,
      accountName: nameFor(p.accountNumber),
      categoryId: p.categoryId,
      category: categoryName(p.categoryId),
      narration: p.narration ?? null,
      status: "active",
      createdAt: now(),
    };
    s.beneficiaries.push(beneficiary);
    writeStore(s);
    return beneficiary;
  },

  getBeneficiary: (id) => {
    const s = read();
    const b = allBeneficiaries(s).find((x) => x.id === id);
    if (!b) throw localError(404, "BENEFICIARY_NOT_FOUND", "Beneficiary not found");
    const mine = s.transactions.filter((t) => t.type === "beneficiary" && destOf(t, s) === id);
    return { ...b, totalAllocated: sumAbs(mine), rule: s.rules.find((r) => r.destinationId === id) ?? null };
  },

  updateBeneficiary: (id, p) => {
    const s = read();
    const current = allBeneficiaries(s).find((b) => b.id === id);
    if (!current) throw localError(404, "BENEFICIARY_NOT_FOUND", "Beneficiary not found");
    const next = {
      ...current,
      ...(p.categoryId && { categoryId: p.categoryId, category: categoryName(p.categoryId) }),
      ...("narration" in p && { narration: p.narration ?? null }),
      ...(p.status && { status: p.status }),
    };
    const i = s.beneficiaries.findIndex((b) => b.id === id);
    if (i >= 0) s.beneficiaries[i] = next;
    else s.beneficiaries.push(next);
    writeStore(s);
    return next;
  },

  // Deleting a beneficiary deletes its rule too, as the API does.
  deleteBeneficiary: (id) => {
    const s = read();
    s.beneficiaries = s.beneficiaries.filter((b) => b.id !== id);
    s.rules = s.rules.filter((r) => r.destinationId !== id);
    if (!s.hidden.includes(id)) s.hidden.push(id);
    writeStore(s);
    return { deleted: true };
  },

  beneficiaryTransactions: (id, params = {}) => {
    const s = read();
    const rows = s.transactions.filter((t) => t.type === "beneficiary" && destOf(t, s) === id);
    return paginate(searchRows(rows, params.search), params);
  },

  /* ---------- split rules ---------- */
  listRules: (params) => {
    const s = read();
    const wallets = allWallets(s);
    const people = allBeneficiaries(s);
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    let rows = s.rules
      .map((r) => {
        const dest = (r.destinationType === "wallet" ? wallets : people).find((d) => d.id === r.destinationId);
        const name = dest ? dest.name ?? dest.accountName : r.destinationName;
        const label =
          r.destinationType === "wallet" ? `${name} (wallet)` : `${name}${dest?.bankName ? ` (${dest.bankName})` : ""}`;
        const allocatedThisMonth = s.transactions
          .filter((t) => t.ruleId === r.id && new Date(t.createdAt) >= monthStart)
          .reduce((n, t) => n + Math.abs(t.signedAmount), 0);
        return { ...r, destinationName: name, destinationLabel: label, allocatedThisMonth };
      })
      .sort((a, b) => a.priority - b.priority);

    if (!params) return { items: rows, total: rows.length };

    if (params.status && params.status !== "all") rows = rows.filter((r) => r.status === params.status);
    if (params.search) {
      const q = String(params.search).toLowerCase();
      rows = rows.filter((r) => `${r.name} ${r.destinationLabel}`.toLowerCase().includes(q));
    }
    return paginate(rows, params);
  },

  getRule: (id) => {
    const rule = read().rules.find((r) => r.id === id);
    if (!rule) throw localError(404, "RULE_NOT_FOUND", "Split rule not found");
    return rule;
  },

  createRule: (p) => {
    const s = read();
    const destinationId = p.walletId ?? p.beneficiaryId;
    const pool = p.destinationType === "wallet" ? allWallets(s) : allBeneficiaries(s);
    const dest = pool.find((d) => d.id === destinationId);

    if (!dest) throw localError(422, "DESTINATION_NOT_FOUND", "That destination no longer exists.");
    if (s.rules.some((r) => r.destinationId === destinationId)) {
      throw localError(409, "DESTINATION_HAS_RULE", "This destination already has a split rule.");
    }
    const draft = { method: p.method, value: p.value, status: p.status ?? "active" };
    validateRule(draft, s);

    const rule = {
      id: newId(),
      name: p.name,
      priority: p.priority,
      destinationType: p.destinationType,
      destinationId,
      destinationName: dest.name ?? dest.accountName,
      ...draft,
      createdAt: now(),
      updatedAt: now(),
    };
    s.rules.push(rule);
    writeStore(s);
    return { rule, ...checklist(s) };
  },

  updateRule: (id, p) => {
    const s = read();
    const rule = s.rules.find((r) => r.id === id);
    if (!rule) throw localError(404, "RULE_NOT_FOUND", "Rule not found");
    const next = {
      ...rule,
      ...(p.name && { name: p.name }),
      ...(p.priority && { priority: p.priority }),
      ...(p.method && { method: p.method }),
      ...(p.value !== undefined && { value: p.value }),
      ...(p.status && { status: p.status }),
    };
    validateRule(next, s, id);
    Object.assign(rule, next, { updatedAt: now() });
    writeStore(s);
    return { rule };
  },

  // Deleting a rule never touches past transactions or split runs, so history is preserved.
  deleteRule: (id) => {
    const s = read();
    s.rules = s.rules.filter((r) => r.id !== id);
    writeStore(s);
    return { deleted: true };
  },

  ruleSummary: () => {
    const s = read();
    const salary = s.income?.monthlyAmount ?? 0;
    const active = activeRules(s);
    const segments = active.map((r) => ({ id: r.id, name: r.destinationName, amount: amountOf(r, salary) }));
    const allocated = segments.reduce((n, x) => n + x.amount, 0);
    return {
      monthlySalary: salary,
      totalAllocated: allocated,
      remainder: Math.max(salary - allocated, 0),
      percentOfSalary: salary ? Math.round((allocated / salary) * 100) : 0,
      segments,
    };
  },

  /* ---------- salary credits and split runs ---------- */
  // A confirmed salary payment lands in the salary account. It splits automatically when it is
  // at least half the expected salary and there are active rules; otherwise it waits for Run Now.
  simulateCredit: ({ amount, senderName, narration }) => {
    const s = read();
    if (!s.kyc?.approved) {
      throw localError(403, "KYC_REQUIRED", "Complete identity verification to receive your salary.");
    }
    const salary = Math.round(Number(amount) || 0);
    if (salary <= 0) throw localError(422, "INVALID_AMOUNT", "Enter a valid salary amount.");
    issueAccount(s);

    const at = now();
    const employer = senderName || s.income?.employerName || "Employer";
    const credit = { id: newId(), reference: makeReference(at), amount: salary, senderName: employer, createdAt: at, splitRunId: null };
    s.credits.unshift(credit);
    s.salaryBalance = (s.salaryBalance || 0) + salary;

    s.transactions.unshift({
      id: newId(),
      reference: credit.reference,
      type: "salary",
      destinationName: employer,
      category: "Salary",
      narration: narration ?? "Salary",
      createdAt: at,
      status: "success",
      signedAmount: salary,
    });
    s.notifications.unshift({
      id: newId(),
      message: `Salary of ${formatNairaSmart(salary)} received from ${employer}.`,
      createdAt: at,
    });

    const half = (s.income?.monthlyAmount ?? 0) / 2;
    const run = salary >= half && activeRules(s).length ? splitCredit(s, credit, "automatic") : null;

    trim(s);
    writeStore(s);
    return { credited: salary, ...(run ? runStats([run]) : { runs: 0, splits: 0, skipped: [] }), balance: s.salaryBalance };
  },

  // Run Now: splits every confirmed credit that hasn't been split yet. Never splits a credit twice.
  runNow: () => {
    const s = read();
    if (!s.kyc?.approved) {
      throw localError(409, "SALARY_ACCOUNT_NOT_ACTIVE", "Your salary account isn't active yet.");
    }
    if (!activeRules(s).length) throw localError(422, "NO_ACTIVE_RULES", "Add an active split rule first.");

    const pending = s.credits.filter((c) => !c.splitRunId).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    if (!pending.length) throw localError(422, "NOTHING_TO_SPLIT", "There's no new salary to split.");

    const runs = pending.map((c) => splitCredit(s, c, "manual"));
    trim(s);
    writeStore(s);
    return { ...runStats(runs), balance: s.salaryBalance };
  },

  listSplitRuns: (params = {}) => paginate(read().splitRuns, params),

  getSplitRun: (id) => {
    const run = read().splitRuns.find((r) => r.id === id);
    if (!run) throw localError(404, "SPLIT_RUN_NOT_FOUND", "Split run not found");
    return run;
  },

  /* ---------- dashboard (computed from what's stored) ---------- */
  summary: () => {
    const s = read();
    const salary = s.income?.monthlyAmount ?? 0;
    const wallets = allWallets(s);
    const active = activeRules(s);
    const toWallets = sumRules(active.filter((r) => r.destinationType === "wallet"), salary);
    const toBeneficiaries = sumRules(active.filter((r) => r.destinationType === "beneficiary"), salary);
    const allocated = toWallets + toBeneficiaries;
    const remaining = Math.max(salary - allocated, 0);

    return {
      balance: s.salaryBalance,
      splitAllocation: {
        total: allocated,
        rules: active.length,
        percentOfSalary: salary ? Math.round((allocated / salary) * 100) : null,
      },
      totalInWallets: {
        total: wallets.reduce((t, w) => t + (Number(w.balance) || 0), 0),
        active: wallets.length,
        targets: wallets.filter((w) => w.targetAmount).length,
      },
      nextSplitRun: {
        date: s.income?.paydayDay ? nextPayday(s.income.paydayDay) : null,
        fundStatus: s.salaryBalance > 0 ? "available" : "unavailable",
      },
      partition: {
        salary,
        remaining,
        percentLeft: salary ? Math.round((remaining / salary) * 100) : null,
        wallets: toWallets,
        beneficiaries: toBeneficiaries,
      },
    };
  },

  // Monthly buckets for the last 9 months, or daily buckets when a from/to range is sent.
  cashFlow: (params) => {
    const txs = read().transactions.filter(
      (t) => (t.type === "wallet" || t.type === "beneficiary") && t.movement !== "moved"
    );
    const buckets = [];
    let keyOf;

    if (params?.from && params?.to) {
      const end = new Date(`${params.to}T00:00:00`);
      for (let d = new Date(`${params.from}T00:00:00`); d <= end; d.setDate(d.getDate() + 1)) {
        buckets.push(d.toLocaleDateString("en-CA"));
      }
      keyOf = (t) => new Date(t.createdAt).toLocaleDateString("en-CA");
    } else {
      for (let i = 8; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);
        buckets.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
      }
      keyOf = (t) => {
        const d = new Date(t.createdAt);
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      };
    }

    return {
      buckets: buckets.map((key) => {
        const mine = txs.filter((t) => keyOf(t) === key);
        const sum = (type) => sumAbs(mine.filter((t) => t.type === type));
        return { label: key, date: key, wallets: sum("wallet"), beneficiaries: sum("beneficiary") };
      }),
    };
  },

  /* ---------- profile & settings ---------- */
  profile: () => {
    const s = read();
    const u = getUser("user") ?? {};
    const p = s.profile ?? {};
    if (!s.joinedAt) {
      s.joinedAt = now();
      writeStore(s);
    }
    return {
      user: {
        id: u.id,
        firstName: p.firstName ?? u.firstName ?? "",
        lastName: p.lastName ?? u.lastName ?? "",
        email: u.email ?? "",
        phoneNumber: p.phoneNumber ?? s.kyc?.phoneNumber ?? "",
        createdAt: u.createdAt ?? s.joinedAt,
      },
      accountId: u.accountId ?? `USER${accountNumberFor(currentUserKey()).slice(2)}`,
      tier: s.kyc?.approved ? "Tier 2" : "Tier 1",
      profileImageUrl: p.avatar ?? null,
    };
  },

  updateProfile: (p) => {
    const s = read();
    s.profile = { ...s.profile };
    ["firstName", "lastName", "phoneNumber"].forEach((k) => {
      if (p[k] !== undefined) s.profile[k] = p[k];
    });
    writeStore(s);
    return localApi.profile();
  },

  getPrefs: () => mergePrefs(defaultPrefs(), read().prefs),

  savePrefs: (patch) => {
    const s = read();
    s.prefs = mergePrefs(mergePrefs(defaultPrefs(), s.prefs), patch);
    writeStore(s);
    return s.prefs;
  },

  saveAvatar: async (file) => {
    const url = await fileToDataUrl(file);
    const s = read();
    s.profile = { ...s.profile, avatar: url };
    writeStore(s);
    return { profileImageUrl: url };
  },

  removeAvatar: () => {
    const s = read();
    s.profile = { ...s.profile };
    delete s.profile.avatar;
    writeStore(s);
    return { profileImageUrl: null };
  },

  // Issued once local KYC is approved.
  salaryAccount: () => {
    const s = read();
    if (!s.kyc?.approved) return { status: "not_issued", balance: s.salaryBalance, accountNumbers: [] };
    if (!s.salaryAccount) {
      issueAccount(s);
      writeStore(s);
    }
    const u = getUser("user") ?? {};
    const p = s.profile ?? {};
    const name = [p.firstName ?? u.firstName, p.lastName ?? u.lastName].filter(Boolean).join(" ") || "Account holder";
    return {
      status: "active",
      balance: s.salaryBalance,
      accountNumbers: [{ accountNumber: s.salaryAccount.number, accountName: name, bankName: s.salaryAccount.bank }],
    };
  },

  transactions: (params = {}) => {
    let rows = read().transactions;
    if (params.type && params.type !== "all") rows = rows.filter((t) => t.type === params.type);
    return paginate(searchRows(rows, params.search), params);
  },

  transaction: (id) => {
    const t = read().transactions.find((x) => x.id === id);
    if (!t) throw localError(404, "TRANSACTION_NOT_FOUND", "Transaction not found");
    return t;
  },

  notifications: (params = {}) => {
    const all = read().notifications;
    const rows = params.unreadOnly ? all.filter((n) => !n.readAt) : all;
    return { notifications: rows.slice(0, params.limit ?? 5), unreadCount: all.filter((n) => !n.readAt).length };
  },

  markNotificationRead: (id) => {
    const s = read();
    const n = s.notifications.find((x) => x.id === id);
    if (n && !n.readAt) n.readAt = now();
    writeStore(s);
    return { read: true };
  },

  markAllNotificationsRead: () => {
    const s = read();
    const at = now();
    s.notifications.forEach((n) => (n.readAt ??= at));
    writeStore(s);
    return { read: true };
  },

  exportCsv: () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = read().transactions.map((t) =>
      [new Date(t.createdAt).toISOString(), t.destinationName, t.category, t.status, t.signedAmount / 100]
        .map(esc)
        .join(",")
    );
    return new Blob([["Date,Description,Category,Status,Amount (NGN)", ...lines].join("\n")], { type: "text/csv" });
  },
};