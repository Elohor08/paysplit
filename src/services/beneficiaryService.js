import api from "./api";
import { localApi } from "./localApi";
import { remember, withFallback } from "../utils/localStore";
import asList from "../utils/asList";

const unwrap = (res) => res.data?.data ?? res.data;

export const beneficiaryService = {
  getBanks: () =>
    withFallback(
      async () => {
        const data = unwrap(await api.get("/banks"));
        remember("banks", asList(data));
        return data;
      },
      () => localApi.banks()
    ),

  resolve: (payload) =>
    withFallback(
      async () => unwrap(await api.post("/beneficiaries/resolve", payload)),
      () => localApi.resolveAccount(payload)
    ),

  // Un-paged list used by dropdowns. No params on purpose (see walletService.list).
  list: () =>
    withFallback(
      async () => {
        const data = unwrap(await api.get("/beneficiaries"));
        remember("beneficiaries", asList(data));
        return data;
      },
      () => localApi.listBeneficiaries()
    ),

  // Paged and filtered list for the Destinations table.
  page: (params) =>
    withFallback(
      async () => unwrap(await api.get("/beneficiaries", { params })),
      () => localApi.listBeneficiaries(params)
    ),

  get: (id) =>
    withFallback(async () => unwrap(await api.get(`/beneficiaries/${id}`)), () => localApi.getBeneficiary(id)),

  create: (payload) =>
    withFallback(
      async () => unwrap(await api.post("/beneficiaries", payload)),
      () => localApi.createBeneficiary(payload)
    ),

  update: (id, payload) =>
    withFallback(
      async () => unwrap(await api.patch(`/beneficiaries/${id}`, payload)),
      () => localApi.updateBeneficiary(id, payload)
    ),

  remove: (id) =>
    withFallback(
      async () => unwrap(await api.delete(`/beneficiaries/${id}`)),
      () => localApi.deleteBeneficiary(id)
    ),

  transactions: (id, params) =>
    withFallback(
      async () => unwrap(await api.get(`/beneficiaries/${id}/transactions`, { params })),
      () => localApi.beneficiaryTransactions(id, params)
    ),
};