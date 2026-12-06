import { find } from "./dashboardData";

const CHANNELS = ["push", "sms", "email"];
const PREF_KEYS = ["salaryReceived", "splitCompleted", "transferUpdates", "accountUpdates"];
const pick = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== "");
const pad = (n) => String(n).padStart(2, "0");

export function normalizeProfile(raw, fallbackUser = {}) {
  const d = raw?.profile ?? raw ?? {};
  const u = d.user && typeof d.user === "object" ? d.user : d;

  const tierRaw = pick(d.tier, u.tier, find(d, ["tier", "accountTier"]));
  let tier = null;
  if (tierRaw != null) {
    const s = String(tierRaw).replace(/[_-]/g, " ").trim();
    tier = /^\d+$/.test(s) ? `Tier ${s}` : s.charAt(0).toUpperCase() + s.slice(1);
  }

  return {
    firstName: pick(u.firstName, fallbackUser.firstName) ?? "",
    lastName: pick(u.lastName, fallbackUser.lastName) ?? "",
    email: pick(u.email, fallbackUser.email) ?? "",
    phone: pick(u.phoneNumber, u.phone, d.phoneNumber) ?? "",
    accountId: pick(d.accountId, u.accountId, find(d, ["accountId", "userCode", "customerId", "publicId"])) ?? null,
    memberSince: pick(d.memberSince, u.memberSince, u.createdAt, find(d, ["memberSince", "createdAt"])) ?? null,
    tier,
    image: pick(d.profileImageUrl, u.profileImageUrl, find(d, ["profileImageUrl", "avatarUrl", "profileImage", "photoUrl"])) ?? null,
    passwordUpdatedAt:
      pick(d.passwordUpdatedAt, u.passwordUpdatedAt, find(d, ["passwordUpdatedAt", "passwordChangedAt"])) ?? null,
  };
}

// Always returns every channel and key, so a missing value never breaks a toggle.
export function normalizePrefs(raw) {
  const src = raw?.preferences ?? raw ?? {};
  return Object.fromEntries(
    CHANNELS.map((c) => [
      c,
      Object.fromEntries(PREF_KEYS.map((k) => [k, src?.[c]?.[k] ?? k !== "accountUpdates"])),
    ])
  );
}

export const mergePrefs = (base, patch) =>
  Object.fromEntries(CHANNELS.map((c) => [c, { ...base?.[c], ...patch?.[c] }]));

// "January 2024"
export function formatMemberSince(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// "24.04.2024"
export function formatPasswordDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

// "+2348031234567" -> { dialCode: "+234", national: "8031234567" }
export function splitPhone(phone, countries) {
  const p = String(phone ?? "").replace(/[^\d+]/g, "");
  if (!p) return { dialCode: "", national: "" };
  const hit = [...countries].sort((a, b) => b.dialCode.length - a.dialCode.length).find((c) => p.startsWith(c.dialCode));
  return hit ? { dialCode: hit.dialCode, national: p.slice(hit.dialCode.length) } : { dialCode: "", national: p.replace(/^\+/, "") };
}

// Always one clean +<code><number>, never a doubled country code or a leading 0.
export function composePhone(dialCode, input) {
  const dial = String(dialCode ?? "").replace(/\D/g, "");
  let digits = String(input ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (dial && digits.startsWith(dial)) digits = digits.slice(dial.length);
  digits = digits.replace(/^0+/, "");
  return `+${dial}${digits}`;
}