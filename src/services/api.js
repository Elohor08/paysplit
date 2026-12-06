import axios from "axios";
import { getToken } from "../utils/authStorage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// Attach the right token automatically: admin routes use the admin token.
api.interceptors.request.use((config) => {
  const role = config.url?.startsWith("/admin") ? "admin" : "user";
  const token = config.headers.Authorization ? null : getToken(role);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;