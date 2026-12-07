import api from "./api";
import { unwrap, unwrapPage } from "./unwrap";

export const transactionService = {
  // params: page, limit, type, search, ...
  list: async (params) => unwrapPage(await api.get("/transactions", { params })),

  get: async (id) => unwrap(await api.get(`/transactions/${id}`)),

  exportCsv: async (params) => (await api.get("/transactions/export", { params, responseType: "blob" })).data,
};
