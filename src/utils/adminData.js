// Mock data for the admin UI. Replace with API calls later.

export const ADMIN = { firstName: "Marcus", lastName: "Vance", role: "Super Admin" };

export const naira = (n) => `₦${Number(n).toLocaleString("en-NG")}`;

// kyc: "verified" | "pending" | "unverified"
export const USERS = [
  { id: "u1", name: "Samuel Osie", email: "samuelosie@company.com", country: "Nigeria", joined: "Nov 21, 2025", kyc: "verified", status: "Active" },
  { id: "u2", name: "Amaka Eze", email: "amaka.eze@company.com", country: "Nigeria", joined: "Nov 20, 2025", kyc: "verified", status: "Active" },
  { id: "u3", name: "Tunde Bakare", email: "tunde.bakare@company.com", country: "Nigeria", joined: "Nov 18, 2025", kyc: "verified", status: "Active" },
  { id: "u4", name: "Chiamaka Obi", email: "chiamaka.obi@company.com", country: "Ghana", joined: "Nov 15, 2025", kyc: "verified", status: "Active" },
  { id: "u5", name: "Ibrahim Musa", email: "ibrahim.musa@company.com", country: "Nigeria", joined: "Nov 12, 2025", kyc: "verified", status: "Active" },
  { id: "u6", name: "Funmi Alade", email: "funmi.alade@company.com", country: "Nigeria", joined: "Nov 10, 2025", kyc: "pending", status: "Active" },
  { id: "u7", name: "Kelechi Nwosu", email: "kelechi.nwosu@company.com", country: "Kenya", joined: "Nov 08, 2025", kyc: "unverified", status: "Active" },
  { id: "u8", name: "Zainab Lawal", email: "zainab.lawal@company.com", country: "Nigeria", joined: "Nov 05, 2025", kyc: "unverified", status: "Active" },
];

export const userById = (id) => USERS.find((u) => u.id === id);

export const PAYMENTS = [
  { id: "p1", userId: "u1", payId: "pay-sal-8374", status: "Completed", amount: 850000 },
  { id: "p2", userId: "u2", payId: "pay-sal-8375", status: "Completed", amount: 450000 },
  { id: "p3", userId: "u3", payId: "pay-sal-8376", status: "Completed", amount: 620000 },
  { id: "p4", userId: "u4", payId: "pay-sal-8377", status: "Completed", amount: 380000 },
  { id: "p5", userId: "u5", payId: "pay-sal-8378", status: "Completed", amount: 750000 },
  { id: "p6", userId: "u1", payId: "pay-sal-8379", status: "Completed", amount: 850000 },
  { id: "p7", userId: "u2", payId: "pay-sal-8380", status: "Completed", amount: 450000 },
];

export const SALARY_PAID = { total: 55612500, employees: 7 };

export function getUserStats() {
  const total = USERS.length;
  const verified = USERS.filter((u) => u.kyc === "verified").length;
  const pending = USERS.filter((u) => u.kyc === "pending").length;
  return { total, verified, pending, rate: total ? Math.round((verified / total) * 100) : 0 };
}

// Salary info per user id. Only verified users have a salary account.
export const EMPLOYEE_PAY = {
  u1: { bank: "Providus Bank / PaySplit", account: "******6373", currency: "NGN", totalPaid: 2850000, payDay: "28th", salary: 250000, paid: true },
  u2: { bank: "Providus Bank / PaySplit", account: "******6373", currency: "NGN", totalPaid: 2850000, payDay: "28th", salary: 450000, paid: false },
  u3: { bank: "Providus Bank / PaySplit", account: "******6373", currency: "NGN", totalPaid: 2850000, payDay: "28th", salary: 250000, paid: false },
  u4: { bank: "Providus Bank / PaySplit", account: "******6373", currency: "NGN", totalPaid: 2850000, payDay: "28th", salary: 250000, paid: false },
  u5: { bank: "Providus Bank / PaySplit", account: "******6373", currency: "NGN", totalPaid: 2850000, payDay: "28th", salary: 250000, paid: false },
  u6: { bank: null, account: null, currency: "NGN", totalPaid: 0, payDay: "28th", salary: 300000, paid: false },
  u7: { bank: null, account: null, currency: "NGN", totalPaid: 0, payDay: "28th", salary: 280000, paid: false },
  u8: { bank: null, account: null, currency: "NGN", totalPaid: 0, payDay: "28th", salary: 320000, paid: false },
};

// ---------- User detail (mock) ----------

const WALLETS = [
  { id: "w1", name: "Dec Trip Fund", category: "Vacation", balance: 450000, target: 1500000, accent: "green", createdAt: "Dec 23 2026" },
  { id: "w2", name: "Emergency Buffer", category: "Emergency", balance: 1125000, target: 1500000, accent: "orange", createdAt: "Dec 23 2026" },
  { id: "w3", name: "Wealth Pocket", category: "Investment", balance: 1350000, target: 1500000, accent: "purple", createdAt: "Dec 23 2026" },
];

// kind: "wallet" | "beneficiary" | "salary". Negative amount = money out.
const TX_BASE = [
  { kind: "wallet", title: "Dec Trip Fund Wallet", category: "Savings", amount: -850000 },
  { kind: "beneficiary", title: "Transfer to Funke Adebayo", category: "Food & Drinks", amount: -850000 },
  { kind: "beneficiary", title: "Transfer to Glory Adebayo", category: "Family Support", amount: -850000 },
  { kind: "wallet", title: "Emergency Buffer Wallet", category: "Emergency", amount: -850000 },
  { kind: "salary", title: "Transfer from Talent Nation", category: "Salary", amount: 850000 },
];
const TRANSACTIONS = Array.from({ length: 10 }, (_, i) => ({
  id: `t${i + 1}`,
  reference: `PAY-20261025-${9901 + i}`,
  date: "Nov 21, 2025 | 12:00PM",
  status: "success",
  ...TX_BASE[i % TX_BASE.length],
}));

const RULES = [
  { id: "r1", name: "Mother's Monthly Allowance", destination: "Mrs. Funke Adebayo (GTBank)", method: "₦50,000", created: "Nov 21, 2025 | 12:00PM", allocated: 50000, status: "active" },
  { id: "r2", name: "Freelance Tax Allocation", destination: "Tax & Compliance Reserve (wallet)", method: "15%", created: "Nov 21, 2025 | 12:00PM", allocated: 37500, status: "active" },
  { id: "r3", name: "Emergency Fund", destination: "Emergency Fund (wallet)", method: "10%", created: "Nov 21, 2025 | 12:00PM", allocated: 45000, status: "active" },
  { id: "r4", name: "School Fees Reserve", destination: "School Fees (wallet)", method: "5%", created: "Nov 21, 2025 | 12:00PM", allocated: 0, status: "paused" },
];

const BENEFICIARIES = [
  { id: "b1", name: "Funke Adebayo", bank: "Zenith Bank PLC", accountNumber: "0123454857", category: "Food & Drinks", nextSplit: "Nov 25th", status: "active" },
  { id: "b2", name: "Glory Adebayo", bank: "GTBank", accountNumber: "0234561122", category: "Family Support", nextSplit: "Nov 25th", status: "active" },
  { id: "b3", name: "Chinedu Okeke", bank: "Access Bank", accountNumber: "0345672233", category: "Utilities", nextSplit: "Nov 25th", status: "active" },
  { id: "b4", name: "Ngozi Eze", bank: "First Bank", accountNumber: "0456783344", category: "Family Support", nextSplit: "Nov 25th", status: "paused" },
];

export function getUserDetail(id) {
  const user = userById(id);
  if (!user) return null;

  const verified = user.kyc === "verified";
  const pay = EMPLOYEE_PAY[id];
  const wallets = verified ? WALLETS.map((w) => ({ ...w, progress: Math.round((w.balance / w.target) * 100) })) : [];
  const beneficiaries = verified ? BENEFICIARIES : [];
  const rules = verified ? RULES : [];

  const submitted = "2026-02-14";
  const kycItems = [
    {
      name: "Biometric Selfie",
      status: verified || user.kyc === "pending" ? "approved" : "not submitted",
      submitted: verified || user.kyc === "pending" ? submitted : null,
      by: verified || user.kyc === "pending" ? "Automated Liveness AI" : null,
    },
    {
      name: "BVN",
      status: verified ? "approved" : user.kyc === "pending" ? "pending" : "not submitted",
      submitted: user.kyc === "unverified" ? null : submitted,
      by: null,
    },
  ];

  return {
    user,
    wallets,
    beneficiaries,
    rules,
    transactions: verified ? TRANSACTIONS : [],
    stats: {
      wallets: wallets.length,
      balance: wallets.reduce((sum, w) => sum + w.balance, 0),
      beneficiaries: beneficiaries.length,
      categories: new Set(beneficiaries.map((b) => b.category)).size,
      activeRules: rules.filter((r) => r.status === "active").length,
      salaryDate: "25th of month",
    },
    profile: {
      accountNumber: verified ? "1029384756" : null,
      accountName: user.name,
      bank: verified ? "Providus Bank / PaySplit" : null,
      salary: pay.salary,
      phone: "+234 803 ••• 1928",
      govId: verified ? "******4821" : null,
    },
    kycItems,
  };
}
