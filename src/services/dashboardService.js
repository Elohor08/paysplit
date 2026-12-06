import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;

export const dashboardService = {
  summary: () =>
    withFallback(async () => unwrap(await api.get("/dashboard/summary")), () => localApi.summary()),
  cashFlow: (params) =>
    withFallback(
      async () => unwrap(await api.get("/dashboard/cash-flow", { params })),
      () => localApi.cashFlow(params)
    ),
};
