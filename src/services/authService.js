import api from "./api";

// Tolerate both { ...data } and { data: { ...data } } response shapes.
const unwrap = (res) => res.data?.data ?? res.data;

export const authService = {
  login: async (payload) => unwrap(await api.post("/auth/login", payload)),

  signup: async (payload) => unwrap(await api.post("/auth/signup", payload)),

  verifyEmail: async (payload) => unwrap(await api.post("/auth/email/verify", payload)),

  resendEmailCode: async (payload) => unwrap(await api.post("/auth/email/resend", payload)),

  // Current user and onboarding status.
  me: async () => unwrap(await api.get("/auth/me")),

  logout: async () => unwrap(await api.post("/auth/logout")),

  changePassword: async (payload) => unwrap(await api.post("/auth/password/change", payload)),

  // Step 3 uses the short-lived setupToken, not the normal session token.
  setPassword: async ({ setupToken, ...payload }) =>
    unwrap(
      await api.post("/auth/password/set", payload, {
        headers: { Authorization: `Bearer ${setupToken}` },
      })
    ),

  /* ---------- forgot password: send code -> verify code -> set new password ---------- */
  forgotPassword: async ({ email }) => unwrap(await api.post("/auth/password/forgot", { email })),

  verifyResetCode: async ({ email, code }) => unwrap(await api.post("/auth/password/verify-code", { email, code })),

  resetPassword: async ({ email, newPassword }) =>
    unwrap(await api.post("/auth/password/reset", { email, newPassword })),
};
