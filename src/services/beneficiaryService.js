import api from "./api";
import { unwrap, unwrapPage } from "./unwrap";

export const beneficiaryService = {
  getBanks: async () => unwrap(await api.get("/banks")),

  // Look up the account name for a bank + account number.
  resolve: async (payload) => unwrap(await api.post("/beneficiaries/resolve", payload)),

  // Un-paged list used by dropdowns.
  list: async () => unwrap(await api.get("/beneficiaries")),

  // Paged and filtered list for the Destinations table.
  page: async (params) => unwrapPage(await api.get("/beneficiaries", { params })),

  get: async (id) => unwrap(await api.get(`/beneficiaries/${id}`)),

  create: async (payload) => unwrap(await api.post("/beneficiaries", payload)),

  update: async (id, payload) => unwrap(await api.patch(`/beneficiaries/${id}`, payload)),

  remove: async (id) => unwrap(await api.delete(`/beneficiaries/${id}`)),

  transactions: async (id, params) => unwrapPage(await api.get(`/beneficiaries/${id}/transactions`, { params })),
};
