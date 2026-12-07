import api from "./api";
import { unwrap } from "./unwrap";

export const dashboardService = {
  summary: async () => unwrap(await api.get("/dashboard/summary")),
  cashFlow: async (params) => unwrap(await api.get("/dashboard/cash-flow", { params })),
};
