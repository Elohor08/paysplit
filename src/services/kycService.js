import api from "./api";
import { localApi } from "./localApi";
import { isKycApproved } from "../utils/kycGate";
import { LOCAL_ENABLED, kycFallback, syncDemoMode, withKycFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;
const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const kycService = {
  getCountries: () =>
    withKycFallback(async () => unwrap(await api.get("/kyc/countries")), () => localApi.countries()),

  // The server decides whether we're in demo mode. This is the one place that syncs it.
  getStatus: async () => {
    if (!LOCAL_ENABLED) return unwrap(await api.get("/kyc/status"));

    let server = null;
    try {
      server = unwrap(await api.get("/kyc/status"));
    } catch (e) {
      if (!kycFallback(e)) throw e;
    }

    if (server) {
      syncDemoMode(server);
      if (isKycApproved(server) === true) return server;
      if (!localApi.hasKycProgress()) return server; // nothing local, so trust the server's progress
    }
    if (isKycApproved(server) === true) localApi.approveKycLiveness();
    return localApi.kycStatus();
  },


  updateProfile: (payload) =>
    withKycFallback(async () => unwrap(await api.put("/kyc/profile", payload)), () => localApi.saveKycProfile(payload)),

  verifyNigeria: (payload) =>
    withKycFallback(
      async () => unwrap(await api.post("/kyc/identity/nigeria", payload)),
      () => localApi.saveKycIdentity(payload.method.toUpperCase())
    ),

  verifyInternational: ({ documentType, front, back }) =>
    withKycFallback(
      async () => {
        const form = new FormData();
        form.append("documentType", documentType);
        form.append("front", front);
        if (back) form.append("back", back);
        return unwrap(await api.post("/kyc/identity/international", form, multipart));
      },
      () => localApi.saveKycIdentity(documentType === "passport" ? "passport" : "driver's license")
    ),

  verifyLiveness: (selfie) =>
    withKycFallback(
      async () => {
        const form = new FormData();
        form.append("selfie", selfie, "selfie.jpg");
        return unwrap(await api.post("/kyc/liveness", form, multipart));
      },
      () => localApi.approveKycLiveness()
    ),
};