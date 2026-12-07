import api from "./api";
import { unwrap, unwrapPage } from "./unwrap";

export const walletService = {
  list: async () => unwrap(await api.get("/wallets")),

  create: async (payload) => unwrap(await api.post("/wallets", payload)),

  // Available balance, total allocated, total moved back and the linked rule.
  get: async (id) => unwrap(await api.get(`/wallets/${id}`)),

  update: async (id, payload) => unwrap(await api.patch(`/wallets/${id}`, payload)),

  // Only an empty wallet can be deleted (409 WALLET_NOT_EMPTY); its split rule goes with it.
  remove: async (id) => unwrap(await api.delete(`/wallets/${id}`)),

  // Move money from the wallet back to the salary account. payload: { amount } in kobo.
  move: async (id, payload) => unwrap(await api.post(`/wallets/${id}/move`, payload)),

  // params: page, limit, filter (all | allocated | moved), search
  transactions: async (id, params) => unwrapPage(await api.get(`/wallets/${id}/transactions`, { params })),

  // "All Wallet Activity" across every wallet. params: page, limit, direction (all | in | out), search
  activity: async (params) => unwrapPage(await api.get("/wallets/activity", { params })),

  accentColors: async () => unwrap(await api.get("/wallets/accent-colors")),
};
