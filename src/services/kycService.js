import api from "./api";
import { unwrap } from "./unwrap";

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const kycService = {
  getCountries: async () => unwrap(await api.get("/kyc/countries")),

  getStatus: async () => unwrap(await api.get("/kyc/status")),

  // Step 1: { countryCode, phoneNumber }
  updateProfile: async (payload) => unwrap(await api.put("/kyc/profile", payload)),

  // Step 2 (Nigeria): { method: "bvn" | "nin", idNumber }. Checked with Dojah.
  verifyNigeria: async (payload) => unwrap(await api.post("/kyc/identity/nigeria", payload)),

  // Step 2 (other countries): passport or driver's licence images.
  verifyInternational: async ({ documentType, front, back }) => {
    const form = new FormData();
    form.append("documentType", documentType);
    form.append("front", front);
    if (back) form.append("back", back);
    return unwrap(await api.post("/kyc/identity/international", form, multipart));
  },

  // Step 3: selfie.
  verifyLiveness: async (selfie) => {
    const form = new FormData();
    form.append("selfie", selfie, "selfie.jpg");
    return unwrap(await api.post("/kyc/liveness", form, multipart));
  },
};
