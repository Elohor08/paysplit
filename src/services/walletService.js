import api from "./api";
import { localApi } from "./localApi";
import { remember, withFallback } from "../utils/localStore";
import asList from "../utils/asList";

const unwrap = (res) => res.data?.data ?? res.data;
// Paged lists: keep the pagination next to the rows so the tables can show totals.
const unwrapPage = (res) => (Array.isArray(res.data?.data) ? res.data : unwrap(res));

export const walletService = {
  list: () =>
    withFallback(
      async () => {
        const data = unwrap(await api.get("/wallets"));
        remember("wallets", asList(data));
        return data;
      },
      () => localApi.listWallets()
    ),

  create: (payload) =>
    withFallback(async () => unwrap(await api.post("/wallets", payload)), () => localApi.createWallet(payload)),

  // Available balance, total allocated, total moved back and the linked rule.
  get: (id) => withFallback(async () => unwrap(await api.get(`/wallets/${id}`)), () => localApi.getWallet(id)),

  update: (id, payload) =>
    withFallback(
      async () => unwrap(await api.patch(`/wallets/${id}`, payload)),
      () => localApi.updateWallet(id, payload)
    ),

  // Only an empty wallet can be deleted (409 WALLET_NOT_EMPTY); its split rule goes with it.
  remove: (id) =>
    withFallback(async () => unwrap(await api.delete(`/wallets/${id}`)), () => localApi.deleteWallet(id)),

  // Move money from the wallet back to the salary account. payload: { amount } in kobo.
  move: (id, payload) =>
    withFallback(
      async () => unwrap(await api.post(`/wallets/${id}/move`, payload)),
      () => localApi.moveFunds(id, payload)
    ),

  // params: page, limit, filter (all | allocated | moved), search
  transactions: (id, params) =>
    withFallback(
      async () => unwrapPage(await api.get(`/wallets/${id}/transactions`, { params })),
      () => localApi.walletTransactions(id, params)
    ),

  // "All Wallet Activity" across every wallet. params: page, limit, direction (all | in | out), search
  activity: (params) =>
    withFallback(
      async () => unwrapPage(await api.get("/wallets/activity", { params })),
      () => localApi.walletActivity(params)
    ),

  accentColors: () =>
    withFallback(async () => unwrap(await api.get("/wallets/accent-colors")), () => localApi.accentColors()),
};
