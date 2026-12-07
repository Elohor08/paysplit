import api from "./api";
import { unwrap } from "./unwrap";

export const salaryAccountService = {
  // Status, balance and the funding account number(s).
  get: async () => unwrap(await api.get("/salary-account")),

  // Dev/QA: fake a salary credit. The backend team confirmed this is how salary payments
  // are simulated for now. payload: { amount (kobo), senderName?, narration? }
  simulateCredit: async (payload) => unwrap(await api.post("/salary-account/simulate-credit", payload)),

  // Only when actionRequired is "add_bvn_or_nin". payload: { method: "bvn" | "nin", idNumber }
  addIdentity: async (payload) => unwrap(await api.post("/salary-account/identity", payload)),
};
