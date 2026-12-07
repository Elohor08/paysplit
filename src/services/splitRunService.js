import api from "./api";
import { unwrap, unwrapPage } from "./unwrap";

export const splitRunService = {
  // Run Now: split the salary account balance by the active rules.
  run: async () => unwrap(await api.post("/split-runs")),

  // Split history (automatic and Run Now), newest first. params: page, limit
  list: async (params) => unwrapPage(await api.get("/split-runs", { params })),

  // One run with its transactions and skipped rules.
  get: async (id) => unwrap(await api.get(`/split-runs/${id}`)),
};
