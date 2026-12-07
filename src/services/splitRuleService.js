import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;

export const splitRuleService = {
  summary: () =>
    withFallback(async () => unwrap(await api.get("/split-rules/summary")), () => localApi.ruleSummary()),

  // Paged and filtered list for the table.
  page: (params) =>
    withFallback(
      async () => unwrap(await api.get("/split-rules", { params })),
      () => localApi.listRules(params)
    ),

  list: () => withFallback(async () => unwrap(await api.get("/split-rules")), () => localApi.listRules()),

  // One rule, fresh from the server (used before editing).
  get: (id) => withFallback(async () => unwrap(await api.get(`/split-rules/${id}`)), () => localApi.getRule(id)),

  create: (payload) =>
    withFallback(async () => unwrap(await api.post("/split-rules", payload)), () => localApi.createRule(payload)),

  // Send method and value together when changing the allocation.
  update: (id, payload) =>
    withFallback(
      async () => unwrap(await api.patch(`/split-rules/${id}`, payload)),
      () => localApi.updateRule(id, payload)
    ),

  remove: (id) =>
    withFallback(async () => unwrap(await api.delete(`/split-rules/${id}`)), () => localApi.deleteRule(id)),
};