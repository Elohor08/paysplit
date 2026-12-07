import api from "./api";

// Tolerate both { ...data } and { data: { ...data } } response shapes.
const unwrap = (res) => res.data?.data ?? res.data;
// List endpoints return { data: [...], pagination }; keep both.
const page = (res) => ({ items: res.data?.data ?? [], pagination: res.data?.pagination ?? null });
const all = (res) => (Array.isArray(res.data) ? res.data : res.data?.data ?? []);

// The API caps page size at 100. Lists inside a user's detail are fetched in one page.
const MAX = { limit: 100 };

export const adminService = {
  login: async (payload) => unwrap(await api.post("/admin/auth/login", payload)),

  me: async () => unwrap(await api.get("/admin/me")),
  updateMe: async (body) => unwrap(await api.patch("/admin/me", body)),

  overview: async () => unwrap(await api.get("/admin/overview")),

  // params: page, limit, search, verification (all | verified | unverified)
  users: async (params) => page(await api.get("/admin/users", { params })),
  // params: page, limit, search, status, userId, from, to
  salaryPayments: async (params) => page(await api.get("/admin/salary-payments", { params })),
  salaryPayment: async (reference) =>
    unwrap(await api.get(`/admin/salary-payments/${encodeURIComponent(reference)}`)),

  user: async (id) => unwrap(await api.get(`/admin/users/${id}`)),
  verification: async (id) => unwrap(await api.get(`/admin/users/${id}/verification`)),
  transactions: async (id) => all(await api.get(`/admin/users/${id}/transactions`, { params: MAX })),
  transaction: async (id, reference) =>
    unwrap(await api.get(`/admin/users/${id}/transactions/${encodeURIComponent(reference)}`)),
  splitRules: async (id) => all(await api.get(`/admin/users/${id}/split-rules`, { params: MAX })),
  wallets: async (id) => all(await api.get(`/admin/users/${id}/wallets`)),
  walletActivity: async (id) => all(await api.get(`/admin/users/${id}/wallets/activity`, { params: MAX })),
  beneficiaries: async (id) => all(await api.get(`/admin/users/${id}/beneficiaries`, { params: MAX })),
};
