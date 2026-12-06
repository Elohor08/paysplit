import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;

export const transactionService = {
  list: (params) =>
    withFallback(
      async () => unwrap(await api.get("/transactions", { params })),
      () => localApi.transactions(params)
    ),

  get: (id) =>
    withFallback(
      async () => unwrap(await api.get(`/transactions/${id}`)),
      () => localApi.transaction(id)
    ),

  exportCsv: (params) =>
    withFallback(
      async () => (await api.get("/transactions/export", { params, responseType: "blob" })).data,
      () => localApi.exportCsv()
    ),
};