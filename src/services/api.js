import axios from "axios";
import { clearSession, getToken } from "../utils/authStorage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

const isAdminUrl = (url) => Boolean(url?.startsWith("/admin"));

// Attach the right token automatically: admin routes use the admin token.
api.interceptors.request.use((config) => {
  const role = isAdminUrl(config.url) ? "admin" : "user";
  const token = config.headers.Authorization ? null : getToken(role);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired or revoked admin token: sign the admin out and send them to the admin login.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url;
    if (error.response?.status === 401 && isAdminUrl(url) && url !== "/admin/auth/login") {
      clearSession("admin");
      if (window.location.pathname !== "/admin/login") window.location.assign("/admin/login");
    }
    return Promise.reject(error);
  }
);

export default api;
