import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;

export const setupService = {
  getProgress: () =>
    withFallback(async () => unwrap(await api.get("/setup/progress")), () => localApi.progress()),
  getIncome: () => withFallback(async () => unwrap(await api.get("/setup/income")), () => localApi.getIncome()),
  saveIncome: (payload) =>
    withFallback(async () => unwrap(await api.put("/setup/income", payload)), () => localApi.saveIncome(payload)),
  getCategories: () =>
    withFallback(async () => unwrap(await api.get("/categories")), () => localApi.categories()),
};
