import api from "./api";
import { localAdminLogin } from "./adminLocal";

// Tolerate both { ...data } and { data: { ...data } } response shapes.
const unwrap = (res) => res.data?.data ?? res.data;

export const adminService = {
  // The admin runs fully on local storage. Anything that isn't the local admin goes to the API.
  login: async (payload) => {
    const local = localAdminLogin(payload);
    if (local) return local;
    return unwrap(await api.post("/admin/auth/login", payload));
  },
};