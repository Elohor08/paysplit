import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;

export const salaryAccountService = {
  get: () => withFallback(async () => unwrap(await api.get("/salary-account")), () => localApi.salaryAccount()),

  // Dev/QA endpoint on the real API; falls back to a local simulation.
  simulateCredit: (payload) =>
    withFallback(
      async () => unwrap(await api.post("/salary-account/simulate-credit", payload)),
      () => localApi.simulateCredit(payload)
    ),

  // Only for accounts whose actionRequired is "add_bvn_or_nin" (approved with a passport or
  // driver's licence, or the bank rejected the account). Real API only: there is nothing to
  // retry locally. payload: { method: "bvn" | "nin", idNumber }
  addIdentity: async (payload) => unwrap(await api.post("/salary-account/identity", payload)),
};
