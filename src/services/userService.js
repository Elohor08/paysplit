import api from "./api";
import { unwrap } from "./unwrap";

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const userService = {
  profile: async () => unwrap(await api.get("/users/me/profile")),

  // Only send the fields that changed. Names are locked once KYC is approved.
  update: async (payload) => unwrap(await api.patch("/users/me", payload)),

  getPrefs: async () => unwrap(await api.get("/users/me/notification-preferences")),

  // Partial update: { email: { salaryReceived: false } }
  savePrefs: async (patch) => unwrap(await api.put("/users/me/notification-preferences", patch)),

  uploadImage: async (file) => {
    const form = new FormData();
    form.append("image", file);
    return unwrap(await api.put("/users/me/profile-image", form, multipart));
  },

  removeImage: async () => unwrap(await api.delete("/users/me/profile-image")),
};
