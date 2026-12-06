import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;

export const splitRunService = {
  run: () => withFallback(async () => unwrap(await api.post("/split-runs")), () => localApi.runNow()),

  list: (params) =>
    withFallback(
      async () => unwrap(await api.get("/split-runs", { params })),
      () => localApi.listSplitRuns(params)
    ),
};