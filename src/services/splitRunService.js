import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;
const unwrapPage = (res) => (Array.isArray(res.data?.data) ? res.data : unwrap(res));

export const splitRunService = {
  run: () => withFallback(async () => unwrap(await api.post("/split-runs")), () => localApi.runNow()),

  // Split history (automatic and Run Now), newest first. params: page, limit
  list: (params) =>
    withFallback(
      async () => unwrapPage(await api.get("/split-runs", { params })),
      () => localApi.listSplitRuns(params)
    ),

  // One run with its transactions and skipped rules.
  get: (id) => withFallback(async () => unwrap(await api.get(`/split-runs/${id}`)), () => localApi.getSplitRun(id)),
};
