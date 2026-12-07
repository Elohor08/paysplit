import api from "./api";
import { unwrap, unwrapPage } from "./unwrap";

export const splitRuleService = {
  summary: async () => unwrap(await api.get("/split-rules/summary")),

  // Paged and filtered list for the table.
  page: async (params) => unwrapPage(await api.get("/split-rules", { params })),

  list: async () => unwrap(await api.get("/split-rules")),

  // One rule, fresh from the server (used before editing).
  get: async (id) => unwrap(await api.get(`/split-rules/${id}`)),

  create: async (payload) => unwrap(await api.post("/split-rules", payload)),

  // Send method and value together when changing the allocation.
  update: async (id, payload) => unwrap(await api.patch(`/split-rules/${id}`, payload)),

  remove: async (id) => unwrap(await api.delete(`/split-rules/${id}`)),
};
