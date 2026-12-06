import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;
const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const userService = {
  profile: () => withFallback(async () => unwrap(await api.get("/users/me/profile")), () => localApi.profile()),

  // Only send the fields that changed. Names are locked once KYC is approved.
  update: (payload) =>
    withFallback(async () => unwrap(await api.patch("/users/me", payload)), () => localApi.updateProfile(payload)),

  getPrefs: () =>
    withFallback(async () => unwrap(await api.get("/users/me/notification-preferences")), () => localApi.getPrefs()),

  // Partial update: { email: { salaryReceived: false } }
  savePrefs: (patch) =>
    withFallback(
      async () => unwrap(await api.put("/users/me/notification-preferences", patch)),
      () => localApi.savePrefs(patch)
    ),

  uploadImage: (file) =>
    withFallback(
      async () => {
        const form = new FormData();
        form.append("image", file);
        return unwrap(await api.put("/users/me/profile-image", form, multipart));
      },
      () => localApi.saveAvatar(file)
    ),

  removeImage: () =>
    withFallback(async () => unwrap(await api.delete("/users/me/profile-image")), () => localApi.removeAvatar()),
};