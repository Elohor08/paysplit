import { getUser } from "./authStorage";
import { DEV_SKIP, isKycApproved, isKycBlocked } from "./kycGate";

export const LOCAL_ONLY = import.meta.env.VITE_LOCAL_ONLY === "true";
export const LOCAL_ENABLED = DEV_SKIP || LOCAL_ONLY;

// One store per signed-in user, so two accounts on one browser don't mix.
let override = null;
// Runs a synchronous callback against another user's local store (used by the admin pages).
export function withUser(key, fn) {
  const prev = override;
  override = key;
  try {
    return fn();
  } finally {
    override = prev;
  }
}
const userId = () => {
  if (override) return override;
  const u = getUser("user");
  return u?.id ?? u?.email ?? "guest";
};
export const currentUserKey = () => userId();
const dataKey = () => `paysplit_local_${userId()}`;
const modeKey = () => `paysplit_demo_${userId()}`;

const empty = () => ({ income: null, wallets: [], beneficiaries: [], rules: [], kyc: {} });

export function localError(status, code, message) {
  const e = new Error(message);
  e.response = { status, data: { code, message } }; // same shape the components already read
  return e;
}

export function readStore() {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(dataKey())) };
  } catch {
    return empty();
  }
}

export function writeStore(data) {
  try {
    localStorage.setItem(dataKey(), JSON.stringify(data));
  } catch {
    throw localError(507, "LOCAL_STORAGE_FULL", "Couldn't save your changes. Free up browser storage and try again.");
  }
}

// Remember lists the API returned (categories, banks) so local records can use their ids.
export function remember(name, list) {
  try {
    localStorage.setItem(`paysplit_cache_${name}`, JSON.stringify(list));
  } catch {
    /* cache only, safe to ignore */
  }
}
export function recall(name) {
  try {
    return JSON.parse(localStorage.getItem(`paysplit_cache_${name}`)) ?? [];
  } catch {
    return [];
  }
}

/* ---------- local mode (internal only, never shown to the user) ---------- */
export const isDemo = () => LOCAL_ENABLED && (LOCAL_ONLY || localStorage.getItem(modeKey()) === "1");

function setDemo(on) {
  if (on) localStorage.setItem(modeKey(), "1");
  else localStorage.removeItem(modeKey());
}

// Call with the SERVER's /kyc/status response. Approved -> back to the real API.
export function syncDemoMode(serverKycStatus) {
  if (!LOCAL_ENABLED) return;
  const approved = isKycApproved(serverKycStatus);
  if (approved === true) setDemo(false);
  else if (approved === false) setDemo(true);
}

/* ---------- fallback rules ---------- */
const networkDown = (e) => e.isAxiosError && !e.response;

// Setup, wallets, beneficiaries, rules, dashboard.
const shouldFallback = (e) => networkDown(e) || e.response?.status >= 500 || isKycBlocked(e);

// KYC calls are wider: also provider refusals, step-order conflicts and attempt limits.
export const kycFallback = (e) =>
  networkDown(e) || e.response?.status >= 500 || [403, 409, 422, 429].includes(e.response?.status);

export async function withFallback(apiCall, localCall) {
  if (!LOCAL_ENABLED) return apiCall();
  if (isDemo()) return localCall();
  try {
    return await apiCall();
  } catch (e) {
    if (!shouldFallback(e)) throw e; // real errors (name taken, bad input, 401) still reach the UI
    if (isKycBlocked(e)) setDemo(true);
    return localCall();
  }
}

// KYC always tries the API first, so real verification works the moment it can.
export async function withKycFallback(apiCall, localCall) {
  if (!LOCAL_ENABLED) return apiCall();
  try {
    return await apiCall();
  } catch (e) {
    if (!kycFallback(e)) throw e;
    setDemo(true);
    return localCall();
  }
}