import api from "./api";
import { unwrap } from "./unwrap";

export const setupService = {
  getProgress: async () => unwrap(await api.get("/setup/progress")),
  getIncome: async () => unwrap(await api.get("/setup/income")),
  saveIncome: async (payload) => unwrap(await api.put("/setup/income", payload)),
  getCategories: async () => unwrap(await api.get("/categories")),
};
