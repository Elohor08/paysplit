export const DEV_SKIP = import.meta.env.VITE_KYC_DEV_SKIP === "true";

// true / false when we can tell, null when the status shape is unrecognised.
export function isKycApproved(status) {
  if (!status) return null;
  const v = String(status.status ?? status.kycStatus ?? status.overallStatus ?? status.state ?? "").toLowerCase();
  if (v) return ["approved", "verified", "completed", "complete"].includes(v);
  if (typeof status.approved === "boolean") return status.approved;
  if (typeof status.isApproved === "boolean") return status.isApproved;
  return null;
}

// Errors that mention KYC but are NOT "you must finish KYC" refusals.
const NOT_KYC = new Set(["NAME_LOCKED", "INVALID_PHONE", "INVALID_CURRENT_PASSWORD", "PASSWORD_UNCHANGED"]);

// Did the server refuse because KYC isn't approved?
export function isKycBlocked(error) {
  const status = error.response?.status;
  const data = error.response?.data;
  if (NOT_KYC.has(String(data?.code ?? "").toUpperCase())) return false;
  const body = JSON.stringify(data ?? "").toLowerCase();
  return (
    status === 403 ||
    body.includes("kyc") ||
    body.includes("identity verification") ||
    body.includes("verification required")
  );
}

// Kept so existing imports keep working. Fallback now lives in the services.
export const tryKycSkip = () => false;